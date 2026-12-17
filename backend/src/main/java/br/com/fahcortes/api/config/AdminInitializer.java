package br.com.fahcortes.api.config;

import br.com.fahcortes.api.model.Role;
import br.com.fahcortes.api.model.User;
import br.com.fahcortes.api.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Cria a conta ADMIN na inicialização a partir de ADMIN_EMAIL e ADMIN_PASSWORD.
 * Assim nenhuma senha de administrador fica no código, no repositório ou nas migrações.
 * Se as variáveis não existirem, nada é criado; se o email já existir, nada é alterado.
 */
@Component
public class AdminInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminInitializer.class);

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Value("${app.admin.email:}")
    private String email;

    @Value("${app.admin.senha:}")
    private String senha;

    @Value("${app.admin.nome:Administrador}")
    private String nome;

    @Override
    public void run(ApplicationArguments args) {
        if (email.isBlank() || senha.isBlank()) {
            log.info("ADMIN_EMAIL/ADMIN_PASSWORD não definidos: nenhuma conta admin criada na inicialização");
            return;
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            return;
        }

        User admin = new User(nome, email.trim().toLowerCase(), passwordEncoder.encode(senha));
        admin.setRole(Role.ADMIN);
        userRepository.save(admin);
        log.info("Conta admin criada a partir das variáveis de ambiente");
    }
}
