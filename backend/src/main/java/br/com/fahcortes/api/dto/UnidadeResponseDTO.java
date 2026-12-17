package br.com.fahcortes.api.dto;

public record UnidadeResponseDTO(
        Long id,
        String nome,
        String endereco,
        String telefone,
        String horarioFuncionamento
) {
}
