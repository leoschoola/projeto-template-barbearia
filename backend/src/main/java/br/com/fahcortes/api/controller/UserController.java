package br.com.fahcortes.api.controller;

import br.com.fahcortes.api.dto.UsuarioResponseDTO;
import br.com.fahcortes.api.mapper.UsuarioMapper;
import br.com.fahcortes.api.service.UsuarioAutenticadoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/users")
@Tag(name = "Usuários", description = "Dados da pessoa autenticada")
public class UserController {

    @Autowired
    private UsuarioAutenticadoService usuarioAutenticadoService;

    @Autowired
    private UsuarioMapper usuarioMapper;

    @GetMapping("/me")
    @Operation(summary = "Devolve os dados do usuário dono do token")
    public UsuarioResponseDTO me() {
        return usuarioMapper.toResponseDTO(usuarioAutenticadoService.obterUsuarioAutenticado());
    }
}
