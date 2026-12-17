package br.com.fahcortes.api.dto;

import br.com.fahcortes.api.model.Role;

public record LoginResponseDTO(
        String token,
        UsuarioResponseDTO usuario,
        Role role
) {
}
