package br.com.fahcortes.api.security;

import br.com.fahcortes.api.service.JwtService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Lê o token Bearer e, se válido, registra o usuário como autenticado.
 *
 * Não é @Component de propósito: o Spring Boot registraria qualquer Filter
 * declarado como bean também como filtro do servlet, fora da cadeia do
 * Spring Security. Ele é instanciado no SecurityConfig.
 *
 * Token ausente ou inválido não interrompe a requisição: ela segue como
 * anônima, e o AuthenticationEntryPoint responde 401 se a rota exigir login.
 */
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    static final String ATRIBUTO_ERRO_TOKEN = "jwt.erro";

    private static final String PREFIXO_BEARER = "Bearer ";

    private final JwtService jwtService;

    public JwtAuthenticationFilter(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);

        if (header != null && header.startsWith(PREFIXO_BEARER)) {
            String token = header.substring(PREFIXO_BEARER.length()).trim();
            try {
                Claims claims = jwtService.extrairClaims(token);
                String email = claims.getSubject();

                // hasRole('ADMIN') procura a authority "ROLE_ADMIN".
                String role = claims.get("role", String.class);
                List<SimpleGrantedAuthority> authorities = role != null
                        ? List.of(new SimpleGrantedAuthority("ROLE_" + role))
                        : List.of();

                UsernamePasswordAuthenticationToken autenticacao =
                        new UsernamePasswordAuthenticationToken(email, null, authorities);
                autenticacao.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                SecurityContext contexto = SecurityContextHolder.createEmptyContext();
                contexto.setAuthentication(autenticacao);
                SecurityContextHolder.setContext(contexto);
            } catch (JwtException | IllegalArgumentException e) {
                // Sem detalhes da exceção: o entry point usa só esta marcação
                // para escolher a mensagem de erro.
                request.setAttribute(ATRIBUTO_ERRO_TOKEN, true);
            }
        }

        filterChain.doFilter(request, response);
    }
}
