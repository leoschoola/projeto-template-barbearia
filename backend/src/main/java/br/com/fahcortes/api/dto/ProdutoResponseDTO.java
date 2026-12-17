package br.com.fahcortes.api.dto;

import java.math.BigDecimal;

public record ProdutoResponseDTO(
        Long id,
        String nome,
        String descricao,
        BigDecimal preco,
        String imagemUrl,
        Integer estoque
) {
}
