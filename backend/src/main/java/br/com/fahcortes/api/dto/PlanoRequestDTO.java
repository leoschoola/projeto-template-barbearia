package br.com.fahcortes.api.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record PlanoRequestDTO(

        @NotBlank(message = "o nome é obrigatório")
        @Size(max = 100, message = "o nome deve ter no máximo 100 caracteres")
        String nome,

        @Size(max = 150, message = "o subtítulo deve ter no máximo 150 caracteres")
        String subtitulo,

        @NotNull(message = "o preço é obrigatório")
        @DecimalMin(value = "0.0", message = "o preço não pode ser negativo")
        BigDecimal preco,

        @Size(max = 30, message = "o ícone deve ter no máximo 30 caracteres")
        String icone,

        @Size(max = 20, message = "o plano pode ter no máximo 20 benefícios")
        List<@NotBlank(message = "o benefício não pode ser vazio")
             @Size(max = 150, message = "cada benefício deve ter no máximo 150 caracteres") String> beneficios
) {
}
