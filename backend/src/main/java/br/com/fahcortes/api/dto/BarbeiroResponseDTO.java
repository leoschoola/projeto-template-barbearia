package br.com.fahcortes.api.dto;

public record BarbeiroResponseDTO(
        Long id,
        String nome,
        String especialidade,
        String experiencia,
        String fotoUrl,
        int curtidas,
        // true quando a pessoa autenticada já curtiu este barbeiro (false para anônimos).
        boolean curtidoPorMim
) {
}
