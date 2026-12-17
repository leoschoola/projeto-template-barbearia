package br.com.fahcortes.api.service;

import br.com.fahcortes.api.exception.MuitasTentativasException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Proteção contra força bruta no login: depois de N senhas erradas para o mesmo
 * email vindo do mesmo IP, novas tentativas são recusadas (429) por um tempo.
 *
 * A chave é IP + email: um atacante não consegue bloquear a conta de outra pessoa
 * para todo mundo, só para o próprio IP. Os contadores ficam em memória, o que basta
 * para uma instância; com várias instâncias, o lugar certo seria um Redis.
 */
@Service
public class LoginTentativasService {

    private record Registro(int falhas, Instant inicioJanela, Instant bloqueadoAte) {
    }

    private final Map<String, Registro> registros = new ConcurrentHashMap<>();
    private final int maxTentativas;
    private final Duration janela;
    private final Duration bloqueio;
    private final Clock clock;

    @Autowired
    public LoginTentativasService(@Value("${app.login.max-tentativas:5}") int maxTentativas,
                                  @Value("${app.login.janela-minutos:15}") long janelaMinutos,
                                  @Value("${app.login.bloqueio-minutos:15}") long bloqueioMinutos) {
        this(maxTentativas, Duration.ofMinutes(janelaMinutos), Duration.ofMinutes(bloqueioMinutos), Clock.systemUTC());
    }

    /** Construtor para testes, com relógio controlável. */
    LoginTentativasService(int maxTentativas, Duration janela, Duration bloqueio, Clock clock) {
        this.maxTentativas = maxTentativas;
        this.janela = janela;
        this.bloqueio = bloqueio;
        this.clock = clock;
    }

    /** @throws MuitasTentativasException se a chave estiver bloqueada */
    public void verificar(String chave) {
        Registro registro = registros.get(chave);
        Instant agora = clock.instant();
        if (registro != null && registro.bloqueadoAte() != null && agora.isBefore(registro.bloqueadoAte())) {
            // Arredonda para cima: o cliente nunca é orientado a tentar antes do desbloqueio.
            long millisRestantes = Duration.between(agora, registro.bloqueadoAte()).toMillis();
            throw new MuitasTentativasException((millisRestantes + 999) / 1000);
        }
    }

    public void registrarFalha(String chave) {
        Instant agora = clock.instant();
        registros.compute(chave, (k, atual) -> {
            boolean janelaExpirada = atual == null || agora.isAfter(atual.inicioJanela().plus(janela))
                    || (atual.bloqueadoAte() != null && !agora.isBefore(atual.bloqueadoAte()));
            int falhas = janelaExpirada ? 1 : atual.falhas() + 1;
            Instant inicio = janelaExpirada ? agora : atual.inicioJanela();
            Instant bloqueadoAte = falhas >= maxTentativas ? agora.plus(bloqueio) : null;
            return new Registro(falhas, inicio, bloqueadoAte);
        });
        limparExpirados(agora);
    }

    public void registrarSucesso(String chave) {
        registros.remove(chave);
    }

    // Evita crescimento indefinido do mapa com chaves antigas.
    private void limparExpirados(Instant agora) {
        if (registros.size() < 10_000) {
            return;
        }
        registros.entrySet().removeIf(e -> {
            Registro r = e.getValue();
            Instant fim = r.bloqueadoAte() != null ? r.bloqueadoAte() : r.inicioJanela().plus(janela);
            return agora.isAfter(fim);
        });
    }
}
