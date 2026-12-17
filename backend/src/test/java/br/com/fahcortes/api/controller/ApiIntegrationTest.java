package br.com.fahcortes.api.controller;

import br.com.fahcortes.api.dto.AgendamentoRequestDTO;
import br.com.fahcortes.api.dto.BarbeiroRequestDTO;
import br.com.fahcortes.api.dto.LoginRequestDTO;
import br.com.fahcortes.api.dto.LoginResponseDTO;
import br.com.fahcortes.api.dto.RegisterRequestDTO;
import br.com.fahcortes.api.dto.ServicoRequestDTO;
import br.com.fahcortes.api.model.Barbeiro;
import br.com.fahcortes.api.model.Role;
import br.com.fahcortes.api.model.Servico;
import br.com.fahcortes.api.model.User;
import br.com.fahcortes.api.repository.AgendamentoRepository;
import br.com.fahcortes.api.repository.BarbeiroRepository;
import br.com.fahcortes.api.repository.ServicoRepository;
import br.com.fahcortes.api.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiIntegrationTest {

    private static final String SENHA = "senha123";

    private static final LocalDateTime AMANHA_AS_10 = LocalDateTime.now().plusDays(1)
            .withHour(10).withMinute(0).withSecond(0).withNano(0);

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private BarbeiroRepository barbeiroRepository;

    @Autowired
    private ServicoRepository servicoRepository;

    @Autowired
    private AgendamentoRepository agendamentoRepository;

    @AfterEach
    void limparBanco() {
        agendamentoRepository.deleteAll();
        barbeiroRepository.deleteAll();
        servicoRepository.deleteAll();
        userRepository.deleteAll();
    }

    // ---------- Autenticação ----------

    @Test
    void login_devolveTokenUsuarioERole() throws Exception {
        String email = registrar();

        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequestDTO(email, SENHA, false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.usuario.email").value(email))
                .andExpect(jsonPath("$.usuario.id").isNumber())
                .andExpect(jsonPath("$.role").value("USER"));
    }

    @Test
    void login_comSenhaErrada_retorna401() throws Exception {
        String email = registrar();

        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequestDTO(email, "senhaErrada", false))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.mensagem").value("email ou senha inválidos"));
    }

    @Test
    void registrar_tentandoEnviarRoleAdmin_criaComoUser() throws Exception {
        // O campo "role" não existe no DTO de cadastro e é ignorado.
        String corpo = """
                {"nome":"Esperto","email":"esperto@teste.com","senha":"senha123","role":"ADMIN"}
                """;

        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(corpo))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("USER"));
    }

    @Test
    void registrar_emailDuplicado_retorna409() throws Exception {
        String email = registrar();
        RegisterRequestDTO dto = new RegisterRequestDTO("Outra", email.toUpperCase(), SENHA, null);

        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dto)))
                .andExpect(status().isConflict());
    }

    @Test
    void usersMe_semToken_retorna401() throws Exception {
        mockMvc.perform(get("/users/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.mensagem").value("autenticação necessária"));
    }

    // ---------- Catálogo / permissões ----------

    @Test
    void listarBarbeiros_semLogin_retorna200() throws Exception {
        barbeiroRepository.save(new Barbeiro("Rafael", "Degradê", "8 anos", null));

        mockMvc.perform(get("/barbeiros"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].nome").value("Rafael"))
                .andExpect(jsonPath("$[0].curtidoPorMim").value(false));
    }

    @Test
    void criarServico_comTokenDeUsuarioComum_retorna403() throws Exception {
        String token = login(registrar());

        mockMvc.perform(post("/servicos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(servicoValido())))
                .andExpect(status().isForbidden());
    }

    @Test
    void criarServico_comTokenDeAdmin_retorna201() throws Exception {
        String token = loginComoAdmin();

        mockMvc.perform(post("/servicos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(servicoValido())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.valor").value(45.0));
    }

    @Test
    void removerBarbeiro_comAdmin_tiraDaListagem() throws Exception {
        String token = loginComoAdmin();
        Barbeiro barbeiro = barbeiroRepository.save(new Barbeiro("Lucas", "Barba", "5 anos", null));

        mockMvc.perform(delete("/barbeiros/{id}", barbeiro.getId())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/barbeiros/{id}", barbeiro.getId()))
                .andExpect(status().isNotFound());
    }

    @Test
    void curtirBarbeiro_duasVezes_contaUmaCurtida() throws Exception {
        String token = login(registrar());
        Barbeiro barbeiro = barbeiroRepository.save(new Barbeiro("Mateus", "Clássico", "10 anos", null));

        for (int i = 0; i < 2; i++) {
            mockMvc.perform(post("/barbeiros/{id}/curtir", barbeiro.getId())
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.curtidas").value(1))
                    .andExpect(jsonPath("$.curtidoPorMim").value(true));
        }
    }

    // ---------- Agendamentos ----------

    @Test
    void fluxoDeAgendamento_criaBloqueiaHorarioListaECancela() throws Exception {
        String token = login(registrar());
        Barbeiro barbeiro = barbeiroRepository.save(new Barbeiro("Rafael", "Degradê", "8 anos", null));
        Servico servico = servicoRepository.save(new Servico("Corte", 40, new BigDecimal("45.00")));
        AgendamentoRequestDTO dto = new AgendamentoRequestDTO(barbeiro.getId(), servico.getId(), null, AMANHA_AS_10, null);

        // 1. Cria
        String resposta = mockMvc.perform(post("/agendamentos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dto)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("CONFIRMADO"))
                .andExpect(jsonPath("$.barbeiro.nome").value("Rafael"))
                .andExpect(jsonPath("$.servico.descricao").value("Corte"))
                .andReturn().getResponse().getContentAsString();
        long agendamentoId = objectMapper.readTree(resposta).get("id").asLong();

        // 2. Mesmo barbeiro e horário de novo: 409
        String outroToken = login(registrar());
        mockMvc.perform(post("/agendamentos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + outroToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dto)))
                .andExpect(status().isConflict());

        // 3. O horário aparece como ocupado (rota pública, sem dados pessoais)
        mockMvc.perform(get("/agendamentos/horarios-ocupados")
                        .param("barbeiroId", barbeiro.getId().toString())
                        .param("data", AMANHA_AS_10.toLocalDate().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0]").value("10:00"));

        // 4. Aparece em "meus agendamentos" do dono, e não no de outra pessoa
        mockMvc.perform(get("/agendamentos/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
        mockMvc.perform(get("/agendamentos/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + outroToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        // 5. Outra pessoa não cancela; o dono cancela
        mockMvc.perform(patch("/agendamentos/{id}/cancelar", agendamentoId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + outroToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/agendamentos/{id}/cancelar", agendamentoId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELADO"));

        // 6. Cancelado libera o horário
        mockMvc.perform(get("/agendamentos/horarios-ocupados")
                        .param("barbeiroId", barbeiro.getId().toString())
                        .param("data", AMANHA_AS_10.toLocalDate().toString()))
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void criarAgendamento_semToken_retorna401() throws Exception {
        AgendamentoRequestDTO dto = new AgendamentoRequestDTO(1L, 1L, null, AMANHA_AS_10, null);

        mockMvc.perform(post("/agendamentos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dto)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void criarAgendamento_noPassado_retorna400() throws Exception {
        String token = login(registrar());
        AgendamentoRequestDTO dto = new AgendamentoRequestDTO(1L, 1L, null, LocalDateTime.now().minusDays(1), null);

        mockMvc.perform(post("/agendamentos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dto)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensagem").value("dataHora: a data e o horário devem estar no futuro"));
    }

    @Test
    void agendaDaBarbearia_comUsuarioComum_retorna403() throws Exception {
        String token = login(registrar());

        mockMvc.perform(get("/agendamentos").header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    // ---------- CORS ----------

    @Test
    void preflightDoFrontLocal_eAceito() throws Exception {
        mockMvc.perform(options("/barbeiros")
                        .header(HttpHeaders.ORIGIN, "http://localhost:3000")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:3000"));
    }

    @Test
    void preflightDeOrigemDesconhecida_eRecusado() throws Exception {
        mockMvc.perform(options("/barbeiros")
                        .header(HttpHeaders.ORIGIN, "https://site-malicioso.com")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST"))
                .andExpect(status().isForbidden());
    }

    // ---------- Segurança ----------

    @Test
    void login_aposCincoSenhasErradas_retorna429ComRetryAfter() throws Exception {
        String email = registrar();
        String senhaErrada = objectMapper.writeValueAsString(new LoginRequestDTO(email, "errada123", false));

        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON).content(senhaErrada))
                    .andExpect(status().isUnauthorized());
        }

        // Bloqueado mesmo com a senha certa: o atacante não descobre se acertou
        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequestDTO(email, SENHA, false))))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string(HttpHeaders.RETRY_AFTER, "900"))
                .andExpect(jsonPath("$.mensagem").value("muitas tentativas de login. Tente novamente em 15 minuto(s)"));

        // Outro IP continua podendo entrar
        mockMvc.perform(post("/auth/login")
                        .with(requisicao -> { requisicao.setRemoteAddr("198.51.100.7"); return requisicao; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequestDTO(email, SENHA, false))))
                .andExpect(status().isOk());
    }

    @Test
    void registrar_senhaSemNumero_retorna400() throws Exception {
        RegisterRequestDTO dto = new RegisterRequestDTO("Fraca", "fraca@teste.com", "somenteletras", null);

        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dto)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensagem").value("senha: a senha deve conter pelo menos uma letra e um número"));
    }

    @Test
    void criarBarbeiro_comImagemSvgOuLinkHttp_retorna400() throws Exception {
        String token = loginComoAdmin();
        String svg = "data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+";

        for (String foto : new String[]{svg, "http://inseguro.com/foto.png", "javascript:alert(1)"}) {
            mockMvc.perform(post("/barbeiros")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new BarbeiroRequestDTO("Teste", null, null, foto))))
                    .andExpect(status().isBadRequest());
        }

        mockMvc.perform(post("/barbeiros")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new BarbeiroRequestDTO("Teste", null, null, "data:image/png;base64,iVBORw0KGgo="))))
                .andExpect(status().isCreated());
    }

    @Test
    void criarAgendamento_foraDoHorarioDeAtendimento_retorna400() throws Exception {
        String token = login(registrar());
        Barbeiro barbeiro = barbeiroRepository.save(new Barbeiro("Rafael", "Degradê", "8 anos", null));
        Servico servico = servicoRepository.save(new Servico("Corte", 40, new BigDecimal("45.00")));
        AgendamentoRequestDTO dto = new AgendamentoRequestDTO(
                barbeiro.getId(), servico.getId(), null, AMANHA_AS_10.withHour(3).withMinute(17), null);

        mockMvc.perform(post("/agendamentos")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dto)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensagem").value(org.hamcrest.Matchers.startsWith("horário fora do atendimento")));
    }

    @Test
    void respostas_trazemCabecalhosDeSeguranca() throws Exception {
        mockMvc.perform(get("/barbeiros"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, org.hamcrest.Matchers.containsString("no-store")));
    }

    @Test
    void erroInterno_naoExpoeDetalhes() throws Exception {
        // Rota inexistente passa pelo handler padrão sem stack trace nem nome de classe
        mockMvc.perform(get("/rota-que-nao-existe").header(HttpHeaders.AUTHORIZATION, "Bearer " + login(registrar())))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.trace").doesNotExist())
                .andExpect(jsonPath("$.exception").doesNotExist());
    }

    // ---------- Helpers ----------

    /** Cadastra um cliente via POST /auth/register e devolve o email usado. */
    private String registrar() throws Exception {
        String email = "user" + UUID.randomUUID().toString().substring(0, 8) + "@teste.com";
        RegisterRequestDTO dto = new RegisterRequestDTO("Pessoa Teste", email, SENHA, "(11) 91234-5678");

        mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dto)))
                .andExpect(status().isCreated());
        return email;
    }

    private String login(String email) throws Exception {
        String resposta = mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequestDTO(email, SENHA, false))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readValue(resposta, LoginResponseDTO.class).token();
    }

    /** Não há rota para virar admin: promove direto no banco, antes do login (a role vai no JWT). */
    private String loginComoAdmin() throws Exception {
        String email = registrar();
        User usuario = userRepository.findByEmailIgnoreCase(email).orElseThrow();
        usuario.setRole(Role.ADMIN);
        userRepository.save(usuario);
        return login(email);
    }

    private ServicoRequestDTO servicoValido() {
        return new ServicoRequestDTO("Corte de cabelo", 40, new BigDecimal("45.00"));
    }
}
