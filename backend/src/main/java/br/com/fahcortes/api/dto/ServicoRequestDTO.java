package br.com.fahcortes.api.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ServicoRequestDTO(

        @NotBlank(message = "a descrição é obrigatória")
        @Size(max = 100, message = "a descrição deve ter no máximo 100 caracteres")
        String descricao,

        @Positive(message = "o tempo em minutos deve ser maior que zero")
        Integer tempo,

        @NotNull(message = "o valor é obrigatório")
        @DecimalMin(value = "0.0", message = "o valor não pode ser negativo")
        BigDecimal valor
) {
}
