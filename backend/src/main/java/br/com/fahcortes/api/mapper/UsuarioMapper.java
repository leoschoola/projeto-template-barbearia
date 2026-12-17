package br.com.fahcortes.api.mapper;

import br.com.fahcortes.api.dto.UsuarioResponseDTO;
import br.com.fahcortes.api.model.User;
import org.springframework.stereotype.Component;

@Component
public class UsuarioMapper {

    // Nunca expõe a senha (nem o hash).
    public UsuarioResponseDTO toResponseDTO(User usuario) {
        return new UsuarioResponseDTO(
                usuario.getId(),
                usuario.getNome(),
                usuario.getEmail(),
                usuario.getTelefone(),
                usuario.getRole()
        );
    }
}
