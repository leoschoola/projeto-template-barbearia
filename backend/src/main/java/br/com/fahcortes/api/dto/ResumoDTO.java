package br.com.fahcortes.api.dto;

/** Referência curta (id + nome) a outro recurso, usada dentro de outras respostas. */
public record ResumoDTO(
        Long id,
        String nome
) {
}
