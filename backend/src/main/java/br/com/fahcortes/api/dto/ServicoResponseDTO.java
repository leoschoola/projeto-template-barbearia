package br.com.fahcortes.api.dto;

import java.math.BigDecimal;

public record ServicoResponseDTO(
        Long id,
        String descricao,
        Integer tempo,
        BigDecimal valor
) {
}
