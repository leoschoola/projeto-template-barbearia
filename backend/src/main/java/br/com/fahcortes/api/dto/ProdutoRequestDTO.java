package br.com.fahcortes.api.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ProdutoRequestDTO(

        @NotBlank(message = "o nome é obrigatório")
        @Size(max = 100, message = "o nome deve ter no máximo 100 caracteres")
        String nome,

        @Size(max = 500, message = "a descrição deve ter no máximo 500 caracteres")
        String descricao,

        @NotNull(message = "o preço é obrigatório")
        @DecimalMin(value = "0.0", message = "o preço não pode ser negativo")
        BigDecimal preco,

        @Size(max = 2_000_000, message = "a imagem excede o tamanho máximo permitido")
        @Pattern(regexp = ImagemValida.REGEX, message = ImagemValida.MENSAGEM)
        String imagemUrl,

        @PositiveOrZero(message = "o estoque não pode ser negativo")
        Integer estoque
) {
}
