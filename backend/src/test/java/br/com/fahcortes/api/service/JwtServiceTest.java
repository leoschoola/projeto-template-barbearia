package br.com.fahcortes.api.service;

import br.com.fahcortes.api.model.Role;
import br.com.fahcortes.api.model.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.security.WeakKeyException;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtServiceTest {

    // Base64 de 32 bytes (mínimo aceito para HMAC-SHA256).
    private static final String SEGREDO = "dGVzdGUtdGVzdGUtdGVzdGUtdGVzdGUtdGVzdGUtMTI=";
    private static final String OUTRO_SEGREDO = "b3V0cm8tc2VncmVkby1vdXRyby1zZWdyZWRvLTEyMzQ=";
    private static final long UMA_HORA = 3_600_000L;
    private static final long SETE_DIAS = 604_800_000L;

    private final JwtService jwtService = new JwtService(SEGREDO, UMA_HORA, SETE_DIAS);

    @Test
    void gerarToken_incluiEmailIdERoleNasClaims() {
        Claims claims = jwtService.extrairClaims(jwtService.gerarToken(criarUsuario(), false));

        assertEquals("ana@email.com", claims.getSubject());
        assertEquals(42L, claims.get("id", Long.class));
        assertEquals("ADMIN", claims.get("role", String.class));
    }

    @Test
    void gerarToken_lembrarMe_expiraEmSeteDias() {
        Claims curto = jwtService.extrairClaims(jwtService.gerarToken(criarUsuario(), false));
        Claims longo = jwtService.extrairClaims(jwtService.gerarToken(criarUsuario(), true));

        long duracaoCurta = curto.getExpiration().getTime() - curto.getIssuedAt().getTime();
        long duracaoLonga = longo.getExpiration().getTime() - longo.getIssuedAt().getTime();
        assertEquals(UMA_HORA, duracaoCurta);
        assertEquals(SETE_DIAS, duracaoLonga);
    }

    @Test
    void extrairClaims_tokenAssinadoComOutraChave_lancaJwtException() {
        String tokenDeOutroServidor = new JwtService(OUTRO_SEGREDO, UMA_HORA, SETE_DIAS)
                .gerarToken(criarUsuario(), false);

        assertThrows(JwtException.class, () -> jwtService.extrairClaims(tokenDeOutroServidor));
    }

    @Test
    void extrairClaims_tokenAdulterado_lancaJwtException() {
        String token = jwtService.gerarToken(criarUsuario(), false);
        String[] partes = token.split("\\.");
        // Troca o payload mantendo a assinatura original.
        String adulterado = partes[0] + "." + partes[1].substring(0, partes[1].length() - 2) + "xx." + partes[2];

        assertThrows(JwtException.class, () -> jwtService.extrairClaims(adulterado));
    }

    @Test
    void extrairClaims_tokenExpirado_lancaJwtException() {
        JwtService expiraNaHora = new JwtService(SEGREDO, -1_000L, -1_000L);
        String expirado = expiraNaHora.gerarToken(criarUsuario(), false);

        assertThrows(JwtException.class, () -> jwtService.extrairClaims(expirado));
    }

    @Test
    void construtor_comChaveCurta_recusa() {
        // "curta" em Base64: bem menos que 32 bytes.
        WeakKeyException erro = assertThrows(WeakKeyException.class,
                () -> new JwtService("Y3VydGE=", UMA_HORA, SETE_DIAS));
        assertTrue(erro.getMessage().contains("bits"));
    }

    private User criarUsuario() {
        User usuario = new User("Ana", "ana@email.com", "hash");
        usuario.setId(42L);
        usuario.setRole(Role.ADMIN);
        return usuario;
    }
}
