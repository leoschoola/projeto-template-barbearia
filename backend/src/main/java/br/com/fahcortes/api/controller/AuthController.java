package br.com.fahcortes.api.controller;

import br.com.fahcortes.api.dto.LoginRequestDTO;
import br.com.fahcortes.api.dto.LoginResponseDTO;
import br.com.fahcortes.api.dto.RegisterRequestDTO;
import br.com.fahcortes.api.dto.UsuarioResponseDTO;
import br.com.fahcortes.api.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
@Tag(name = "Autenticação", description = "Cadastro e login de clientes")
public class AuthController {

    @Autowired
    private AuthService authService;

    @PostMapping("/register")
    @Operation(summary = "Cadastra um novo cliente (perfil USER)")
    public ResponseEntity<UsuarioResponseDTO> registrar(@Valid @RequestBody RegisterRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.registrar(dto));
    }

    @PostMapping("/login")
    @Operation(summary = "Autentica com email e senha e devolve um token JWT, os dados do usuário e o perfil. "
            + "Após 5 senhas erradas seguidas, responde 429 por 15 minutos")
    public LoginResponseDTO login(@Valid @RequestBody LoginRequestDTO dto, HttpServletRequest request) {
        // Atrás de proxy (produção), server.forward-headers-strategy faz getRemoteAddr devolver o IP real.
        return authService.login(dto, request.getRemoteAddr());
    }
}
