package br.com.fahcortes.api.dto;

import br.com.fahcortes.api.model.Role;

public record UsuarioResponseDTO(
        Long id,
        String nome,
        String email,
        String telefone,
        Role role
) {
}
