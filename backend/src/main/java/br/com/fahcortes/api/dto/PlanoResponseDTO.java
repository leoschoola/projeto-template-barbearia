package br.com.fahcortes.api.dto;

import java.math.BigDecimal;
import java.util.List;

public record PlanoResponseDTO(
        Long id,
        String nome,
        String subtitulo,
        BigDecimal preco,
        String icone,
        List<String> beneficios
) {
}
