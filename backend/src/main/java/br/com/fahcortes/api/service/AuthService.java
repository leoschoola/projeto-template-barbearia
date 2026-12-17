package br.com.fahcortes.api.service;

import br.com.fahcortes.api.dto.LoginRequestDTO;
import br.com.fahcortes.api.dto.LoginResponseDTO;
import br.com.fahcortes.api.dto.RegisterRequestDTO;
import br.com.fahcortes.api.dto.UsuarioResponseDTO;
import br.com.fahcortes.api.exception.CredenciaisInvalidasException;
import br.com.fahcortes.api.exception.MuitasTentativasException;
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

    @Autowired
    private LoginTentativasService loginTentativasService;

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

    /**
     * @param ip endereço de quem está tentando entrar, usado no limite de tentativas
     * @throws MuitasTentativasException se o limite de senhas erradas foi atingido
     */
    public LoginResponseDTO login(LoginRequestDTO dto, String ip) {
        String email = normalizarEmail(dto.email());
        String chaveTentativas = ip + "|" + email;
        loginTentativasService.verificar(chaveTentativas);

        User usuario = userRepository.findByEmailIgnoreCase(email).orElse(null);
        // Email inexistente e senha errada contam igual: o limite não revela quais emails existem.
        if (usuario == null || !passwordEncoder.matches(dto.senha(), usuario.getSenha())) {
            loginTentativasService.registrarFalha(chaveTentativas);
            throw new CredenciaisInvalidasException();
        }

        loginTentativasService.registrarSucesso(chaveTentativas);
        String token = jwtService.gerarToken(usuario, Boolean.TRUE.equals(dto.lembrarMe()));
        return new LoginResponseDTO(token, usuarioMapper.toResponseDTO(usuario), usuario.getRole());
    }

    private String normalizarEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
