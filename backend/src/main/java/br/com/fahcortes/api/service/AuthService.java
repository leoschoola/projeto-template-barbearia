package br.com.fahcortes.api.service;

import br.com.fahcortes.api.dto.LoginRequestDTO;
import br.com.fahcortes.api.dto.LoginResponseDTO;
import br.com.fahcortes.api.dto.RegisterRequestDTO;
import br.com.fahcortes.api.dto.UsuarioResponseDTO;
import br.com.fahcortes.api.exception.CredenciaisInvalidasException;
import br.com.fahcortes.api.exception.UsuarioJaExisteException;
import br.com.fahcortes.api.mapper.UsuarioMapper;
import br.com.fahcortes.api.model.Role;
import br.com.fahcortes.api.model.User;
import br.com.fahcortes.api.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private UsuarioMapper usuarioMapper;

    public UsuarioResponseDTO registrar(RegisterRequestDTO dto) {
        String email = normalizarEmail(dto.email());
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new UsuarioJaExisteException("email já está em uso");
        }

        User novoUsuario = new User(dto.nome().trim(), email, passwordEncoder.encode(dto.senha()));
        novoUsuario.setTelefone(dto.telefone());
        // Cadastro público sempre cria USER, mesmo que o corpo tente mandar outro perfil.
        novoUsuario.setRole(Role.USER);
        User usuario = userRepository.save(novoUsuario);

        log.info("Usuário cadastrado: id={}", usuario.getId());
        return usuarioMapper.toResponseDTO(usuario);
    }

    public LoginResponseDTO login(LoginRequestDTO dto) {
        User usuario = userRepository.findByEmailIgnoreCase(normalizarEmail(dto.email()))
                .orElseThrow(CredenciaisInvalidasException::new);

        if (!passwordEncoder.matches(dto.senha(), usuario.getSenha())) {
            throw new CredenciaisInvalidasException();
        }

        String token = jwtService.gerarToken(usuario, Boolean.TRUE.equals(dto.lembrarMe()));
        return new LoginResponseDTO(token, usuarioMapper.toResponseDTO(usuario), usuario.getRole());
    }

    private String normalizarEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
