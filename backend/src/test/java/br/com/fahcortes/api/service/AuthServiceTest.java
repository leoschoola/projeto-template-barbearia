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
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    private static final String IP = "203.0.113.10";

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    // Mapper real: não tem dependências e assim o teste confere a resposta de verdade.
    @Mock
    private LoginTentativasService loginTentativasService;

    @Spy
    private UsuarioMapper usuarioMapper = new UsuarioMapper();

    @InjectMocks
    private AuthService authService;

    @Test
    void registrar_normalizaEmailCriptografaSenhaESalvaComoUser() {
        // Arrange
        RegisterRequestDTO dto = new RegisterRequestDTO("  Ana Lima ", "  Ana@Email.COM ", "senha123", "(11) 91234-5678");
        when(userRepository.existsByEmailIgnoreCase("ana@email.com")).thenReturn(false);
        when(passwordEncoder.encode("senha123")).thenReturn("hash-bcrypt");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User salvo = inv.getArgument(0);
            salvo.setId(7L);
            return salvo;
        });

        // Act
        UsuarioResponseDTO resposta = authService.registrar(dto);

        // Assert
        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User salvo = captor.getValue();
        assertEquals("Ana Lima", salvo.getNome());
        assertEquals("ana@email.com", salvo.getEmail());
        assertEquals("hash-bcrypt", salvo.getSenha());
        assertEquals(Role.USER, salvo.getRole());
        assertEquals(7L, resposta.id());
        assertEquals(Role.USER, resposta.role());
    }

    @Test
    void registrar_comEmailExistente_lancaUsuarioJaExiste() {
        // Arrange
        RegisterRequestDTO dto = new RegisterRequestDTO("Ana", "ana@email.com", "senha123", null);
        when(userRepository.existsByEmailIgnoreCase("ana@email.com")).thenReturn(true);

        // Act + Assert
        assertThrows(UsuarioJaExisteException.class, () -> authService.registrar(dto));
        verify(userRepository, never()).save(any());
        verify(passwordEncoder, never()).encode(any());
    }

    @Test
    void login_comCredenciaisValidas_devolveTokenUsuarioERole() {
        // Arrange
        User usuario = criarUsuario(Role.BARBEIRO);
        when(userRepository.findByEmailIgnoreCase("rafa@email.com")).thenReturn(Optional.of(usuario));
        when(passwordEncoder.matches("senha123", "hash")).thenReturn(true);
        when(jwtService.gerarToken(usuario, true)).thenReturn("jwt-token");

        // Act
        LoginResponseDTO resposta = authService.login(new LoginRequestDTO(" Rafa@Email.com ", "senha123", true), IP);

        // Assert
        assertEquals("jwt-token", resposta.token());
        verify(loginTentativasService).registrarSucesso(IP + "|rafa@email.com");
        assertEquals(Role.BARBEIRO, resposta.role());
        assertEquals("Rafael", resposta.usuario().nome());
    }

    @Test
    void login_semLembrarMe_geraTokenCurto() {
        // Arrange
        User usuario = criarUsuario(Role.USER);
        when(userRepository.findByEmailIgnoreCase("rafa@email.com")).thenReturn(Optional.of(usuario));
        when(passwordEncoder.matches("senha123", "hash")).thenReturn(true);
        when(jwtService.gerarToken(usuario, false)).thenReturn("jwt-curto");

        // Act
        LoginResponseDTO resposta = authService.login(new LoginRequestDTO("rafa@email.com", "senha123", null), IP);

        // Assert
        assertEquals("jwt-curto", resposta.token());
    }

    @Test
    void login_comSenhaErrada_lancaCredenciaisInvalidas() {
        // Arrange
        when(userRepository.findByEmailIgnoreCase("rafa@email.com")).thenReturn(Optional.of(criarUsuario(Role.USER)));
        when(passwordEncoder.matches("errada", "hash")).thenReturn(false);

        // Act + Assert
        assertThrows(CredenciaisInvalidasException.class,
                () -> authService.login(new LoginRequestDTO("rafa@email.com", "errada", false), IP));
        verify(loginTentativasService).registrarFalha(IP + "|rafa@email.com");
        verify(jwtService, never()).gerarToken(any(), anyBoolean());
    }

    @Test
    void login_comEmailInexistente_lancaCredenciaisInvalidas() {
        // Arrange
        when(userRepository.findByEmailIgnoreCase("nao@existe.com")).thenReturn(Optional.empty());

        // Act + Assert
        assertThrows(CredenciaisInvalidasException.class,
                () -> authService.login(new LoginRequestDTO("nao@existe.com", "senha123", false), IP));
        verify(passwordEncoder, never()).matches(any(), any());
        // Email inexistente também conta tentativa: o limite não revela quais emails existem
        verify(loginTentativasService).registrarFalha(IP + "|nao@existe.com");
    }

    @Test
    void login_quandoBloqueadoPorTentativas_naoConsultaSenha() {
        // Arrange
        doThrow(new MuitasTentativasException(600)).when(loginTentativasService).verificar(IP + "|rafa@email.com");

        // Act + Assert
        assertThrows(MuitasTentativasException.class,
                () -> authService.login(new LoginRequestDTO("rafa@email.com", "senha123", false), IP));
        verify(userRepository, never()).findByEmailIgnoreCase(any());
        verify(passwordEncoder, never()).matches(any(), any());
    }

    private User criarUsuario(Role role) {
        User usuario = new User("Rafael", "rafa@email.com", "hash");
        usuario.setId(3L);
        usuario.setRole(role);
        return usuario;
    }
}
