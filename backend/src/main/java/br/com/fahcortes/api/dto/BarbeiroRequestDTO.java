package br.com.fahcortes.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record BarbeiroRequestDTO(

        @NotBlank(message = "o nome é obrigatório")
        @Size(max = 100, message = "o nome deve ter no máximo 100 caracteres")
        String nome,

        @Size(max = 100, message = "a especialidade deve ter no máximo 100 caracteres")
        String especialidade,

        @Size(max = 100, message = "a experiência deve ter no máximo 100 caracteres")
        String experiencia,

        // URL ou data URL (base64) de até ~1,5 MB.
        @Size(max = 2_000_000, message = "a foto excede o tamanho máximo permitido")
        @Pattern(regexp = ImagemValida.REGEX, message = ImagemValida.MENSAGEM)
        String fotoUrl
) {
}
