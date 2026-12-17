package br.com.fahcortes.api.config;

import br.com.fahcortes.api.security.JwtAuthenticationEntryPoint;
import br.com.fahcortes.api.security.JwtAuthenticationFilter;
import br.com.fahcortes.api.service.JwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http,
                                                   JwtService jwtService,
                                                   JwtAuthenticationEntryPoint authenticationEntryPoint) throws Exception {
        return http
                // API REST sem sessão de navegador: CSRF bloquearia POST/PUT/DELETE
                .csrf(AbstractHttpConfigurer::disable)
                // O front roda em outro domínio (Vercel / localhost:3000): usa o corsConfigurationSource abaixo.
                .cors(Customizer.withDefaults())
                // Cada requisição se autentica pelo token; nada é guardado em sessão.
                .sessionManagement(sessao -> sessao.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/auth/**").permitAll()
                        // Catálogo da barbearia é público para leitura. Escrita exige ADMIN
                        // (checado pelo @PreAuthorize nos controllers: 403 para quem não for ADMIN).
                        .requestMatchers(HttpMethod.GET,
                                "/barbeiros", "/barbeiros/*",
                                "/servicos", "/servicos/*",
                                "/planos", "/planos/*",
                                "/produtos", "/produtos/*",
                                "/unidades", "/unidades/*",
                                "/agendamentos/horarios-ocupados").permitAll()
                        .requestMatchers("/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**",
                                "/actuator/health", "/error").permitAll()
                        // Todo o resto (agendamentos, curtidas, /users/me, escrita do catálogo) exige login.
                        .anyRequest().authenticated())
                .exceptionHandling(erros -> erros.authenticationEntryPoint(authenticationEntryPoint))
                .addFilterBefore(new JwtAuthenticationFilter(jwtService), UsernamePasswordAuthenticationFilter.class)
                .build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(@Value("${app.cors.origens}") String origens) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(Arrays.stream(origens.split(","))
                .map(String::trim)
                .filter(origem -> !origem.isEmpty())
                .toList());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
