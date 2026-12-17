package br.com.fahcortes.api.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    private static final String ESQUEMA_BEARER = "bearerAuth";

    @Bean
    public OpenAPI openAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("API Fah Cortes")
                        .description("API REST da Barbearia Fah Cortes: catálogo, agendamentos e autenticação JWT")
                        .version("1.0.0"))
                .components(new Components().addSecuritySchemes(ESQUEMA_BEARER,
                        new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")))
                // Envia o token em todas as chamadas do Swagger UI depois do "Authorize";
                // as rotas públicas simplesmente o ignoram.
                .addSecurityItem(new SecurityRequirement().addList(ESQUEMA_BEARER));
    }
}
