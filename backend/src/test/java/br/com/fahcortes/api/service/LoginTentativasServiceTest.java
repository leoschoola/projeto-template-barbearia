package br.com.fahcortes.api.service;

import br.com.fahcortes.api.exception.MuitasTentativasException;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class LoginTentativasServiceTest {

    private static final String CHAVE = "203.0.113.10|ana@email.com";

    /** Relógio que o teste avança manualmente. */
    private static class RelogioManual extends Clock {
        private Instant agora = Instant.parse("2026-01-01T10:00:00Z");

        void avancar(Duration duracao) {
            agora = agora.plus(duracao);
        }

        @Override
        public Instant instant() {
            return agora;
        }

        @Override
        public ZoneId getZone() {
            return ZoneId.of("UTC");
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }
    }

    private final RelogioManual relogio = new RelogioManual();
    private final LoginTentativasService service =
            new LoginTentativasService(5, Duration.ofMinutes(15), Duration.ofMinutes(15), relogio);

    private void errarSenha(int vezes) {
        for (int i = 0; i < vezes; i++) {
            service.registrarFalha(CHAVE);
        }
    }

    @Test
    void ateQuatroFalhas_naoBloqueia() {
        errarSenha(4);
        assertDoesNotThrow(() -> service.verificar(CHAVE));
    }

    @Test
    void quintaFalha_bloqueiaPorQuinzeMinutos() {
        errarSenha(5);

        MuitasTentativasException erro = assertThrows(MuitasTentativasException.class, () -> service.verificar(CHAVE));
        assertEquals(900, erro.getSegundosRestantes());

        relogio.avancar(Duration.ofMinutes(14));
        assertThrows(MuitasTentativasException.class, () -> service.verificar(CHAVE));

        relogio.avancar(Duration.ofMinutes(1));
        assertDoesNotThrow(() -> service.verificar(CHAVE));
    }

    @Test
    void depoisDoBloqueio_contagemRecomeca() {
        errarSenha(5);
        relogio.avancar(Duration.ofMinutes(16));

        service.registrarFalha(CHAVE);
        assertDoesNotThrow(() -> service.verificar(CHAVE));
    }

    @Test
    void falhasForaDaJanela_naoAcumulam() {
        errarSenha(4);
        relogio.avancar(Duration.ofMinutes(16));
        service.registrarFalha(CHAVE);

        assertDoesNotThrow(() -> service.verificar(CHAVE));
    }

    @Test
    void loginComSucesso_zeraAsFalhas() {
        errarSenha(4);
        service.registrarSucesso(CHAVE);
        service.registrarFalha(CHAVE);

        assertDoesNotThrow(() -> service.verificar(CHAVE));
    }

    @Test
    void bloqueioDeUmIp_naoAfetaOutroIp() {
        errarSenha(5);
        assertDoesNotThrow(() -> service.verificar("198.51.100.7|ana@email.com"));
    }
}
