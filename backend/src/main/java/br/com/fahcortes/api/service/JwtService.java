package br.com.fahcortes.api.service;

import br.com.fahcortes.api.model.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.util.Date;

@Service
public class JwtService {

    private final SecretKey chave;
    private final long expiracaoMs;
    private final long expiracaoLembrarMeMs;

    public JwtService(@Value("${jwt.secret}") String segredoBase64,
                      @Value("${jwt.expiracao-ms}") long expiracaoMs,
                      @Value("${jwt.expiracao-lembrar-me-ms}") long expiracaoLembrarMeMs) {
        // Keys.hmacShaKeyFor rejeita chaves com menos de 256 bits (32 bytes).
        this.chave = Keys.hmacShaKeyFor(Decoders.BASE64.decode(segredoBase64));
        this.expiracaoMs = expiracaoMs;
        this.expiracaoLembrarMeMs = expiracaoLembrarMeMs;
    }

    public String gerarToken(User usuario, boolean lembrarMe) {
        Date agora = new Date();
        Date expiracao = new Date(agora.getTime() + (lembrarMe ? expiracaoLembrarMeMs : expiracaoMs));

        return Jwts.builder()
                .subject(usuario.getEmail())
                .claim("id", usuario.getId())
                .claim("role", usuario.getRole().name())
                .issuedAt(agora)
                .expiration(expiracao)
                .signWith(chave)
                .compact();
    }

    /**
     * Valida assinatura e expiração e devolve todas as claims do token.
     *
     * @throws JwtException se o token for inválido, adulterado ou expirado
     */
    public Claims extrairClaims(String token) {
        return Jwts.parser()
                .verifyWith(chave)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
