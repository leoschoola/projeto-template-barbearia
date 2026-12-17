package br.com.fahcortes.api.service;

import br.com.fahcortes.api.model.User;
import br.com.fahcortes.api.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class UsuarioAutenticadoService {

    @Autowired
    private UserRepository userRepository;

    /**
     * Devolve o User dono do token da requisição atual. O principal registrado
     * pelo JwtAuthenticationFilter é o email (subject do token).
     *
     * @throws AuthenticationCredentialsNotFoundException se não houver pessoa
     *         autenticada ou se o usuário do token não existir mais (respondido como 401)
     */
    public User obterUsuarioAutenticado() {
        return buscarUsuarioAutenticado()
                .orElseThrow(() -> new AuthenticationCredentialsNotFoundException("autenticação necessária"));
    }

    /** Para rotas públicas que mudam a resposta quando há login (ex.: "curtido por mim"). */
    public Optional<User> buscarUsuarioAutenticado() {
        Authentication autenticacao = SecurityContextHolder.getContext().getAuthentication();
        if (autenticacao == null || !autenticacao.isAuthenticated()
                || autenticacao instanceof AnonymousAuthenticationToken) {
            return Optional.empty();
        }
        return userRepository.findByEmailIgnoreCase(autenticacao.getName());
    }
}
