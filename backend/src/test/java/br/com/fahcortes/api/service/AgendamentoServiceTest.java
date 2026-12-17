package br.com.fahcortes.api.service;

import br.com.fahcortes.api.dto.AgendamentoRequestDTO;
import br.com.fahcortes.api.dto.AgendamentoResponseDTO;
import br.com.fahcortes.api.exception.AcessoNegadoException;
import br.com.fahcortes.api.exception.ConflitoException;
import br.com.fahcortes.api.exception.RecursoNaoEncontradoException;
import br.com.fahcortes.api.exception.RegraNegocioException;
import br.com.fahcortes.api.mapper.AgendamentoMapper;
import br.com.fahcortes.api.model.Agendamento;
import br.com.fahcortes.api.model.Barbeiro;
import br.com.fahcortes.api.model.Role;
import br.com.fahcortes.api.model.Servico;
import br.com.fahcortes.api.model.StatusAgendamento;
import br.com.fahcortes.api.model.User;
import br.com.fahcortes.api.repository.AgendamentoRepository;
import br.com.fahcortes.api.repository.BarbeiroRepository;
import br.com.fahcortes.api.repository.ServicoRepository;
import br.com.fahcortes.api.repository.UnidadeRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AgendamentoServiceTest {

    private static final LocalDateTime AMANHA_AS_10 = LocalDateTime.now().plusDays(1)
            .withHour(10).withMinute(0).withSecond(0).withNano(0);

    @Mock
    private AgendamentoRepository agendamentoRepository;

    @Mock
    private BarbeiroRepository barbeiroRepository;

    @Mock
    private ServicoRepository servicoRepository;

    @Mock
    private UnidadeRepository unidadeRepository;

    @Mock
    private AgendamentoMapper agendamentoMapper;

    @Mock
    private UsuarioAutenticadoService usuarioAutenticadoService;

    @InjectMocks
    private AgendamentoService agendamentoService;

    @Test
    void criar_quandoHorarioJaOcupado_lancaConflitoException() {
        // Arrange
        User cliente = criarUsuario(1L, Role.USER);
        Barbeiro barbeiro = criarBarbeiro(10L, null);
        AgendamentoRequestDTO dto = new AgendamentoRequestDTO(10L, 20L, null, AMANHA_AS_10, null);

        when(usuarioAutenticadoService.obterUsuarioAutenticado()).thenReturn(cliente);
        when(barbeiroRepository.buscarAtivoComTrava(10L)).thenReturn(Optional.of(barbeiro));
        when(servicoRepository.findById(20L)).thenReturn(Optional.of(criarServico(20L)));
        when(agendamentoRepository.existsByBarbeiroIdAndDataHoraAndStatusNot(10L, AMANHA_AS_10, StatusAgendamento.CANCELADO))
                .thenReturn(true);

        // Act + Assert
        assertThrows(ConflitoException.class, () -> agendamentoService.criar(dto));
        verify(agendamentoRepository, never()).save(any());
    }

    @Test
    void criar_quandoBarbeiroNaoExiste_lancaRecursoNaoEncontrado() {
        // Arrange
        AgendamentoRequestDTO dto = new AgendamentoRequestDTO(99L, 20L, null, AMANHA_AS_10, null);
        when(usuarioAutenticadoService.obterUsuarioAutenticado()).thenReturn(criarUsuario(1L, Role.USER));
        when(barbeiroRepository.buscarAtivoComTrava(99L)).thenReturn(Optional.empty());

        // Act + Assert
        assertThrows(RecursoNaoEncontradoException.class, () -> agendamentoService.criar(dto));
        verify(agendamentoRepository, never()).save(any());
    }

    @Test
    void criar_comDadosValidos_salvaParaOClienteAutenticado() {
        // Arrange
        User cliente = criarUsuario(1L, Role.USER);
        Barbeiro barbeiro = criarBarbeiro(10L, null);
        // Segundos são descartados: o horário salvo é sempre em minutos cheios.
        AgendamentoRequestDTO dto = new AgendamentoRequestDTO(10L, 20L, null, AMANHA_AS_10.plusSeconds(37), "sem pressa");
        AgendamentoResponseDTO esperado = criarResponse(StatusAgendamento.CONFIRMADO);

        when(usuarioAutenticadoService.obterUsuarioAutenticado()).thenReturn(cliente);
        when(barbeiroRepository.buscarAtivoComTrava(10L)).thenReturn(Optional.of(barbeiro));
        when(servicoRepository.findById(20L)).thenReturn(Optional.of(criarServico(20L)));
        when(agendamentoRepository.save(any(Agendamento.class))).thenAnswer(inv -> inv.getArgument(0));
        when(agendamentoMapper.toResponseDTO(any(Agendamento.class))).thenReturn(esperado);

        // Act
        AgendamentoResponseDTO resultado = agendamentoService.criar(dto);

        // Assert
        assertEquals(esperado, resultado);
        verify(agendamentoRepository).existsByBarbeiroIdAndDataHoraAndStatusNot(10L, AMANHA_AS_10, StatusAgendamento.CANCELADO);
        verify(agendamentoRepository).save(any(Agendamento.class));
    }

    @Test
    void criar_foraDoHorarioDeAtendimento_lancaRegraNegocioSemConsultarBanco() {
        // Arrange: 12h é horário de almoço; 03:17 nem existe na grade
        when(usuarioAutenticadoService.obterUsuarioAutenticado()).thenReturn(criarUsuario(1L, Role.USER));

        for (LocalDateTime invalido : new LocalDateTime[]{AMANHA_AS_10.withHour(12), AMANHA_AS_10.withHour(3).withMinute(17)}) {
            AgendamentoRequestDTO dto = new AgendamentoRequestDTO(10L, 20L, null, invalido, null);

            // Act + Assert
            assertThrows(RegraNegocioException.class, () -> agendamentoService.criar(dto));
        }
        verify(barbeiroRepository, never()).buscarAtivoComTrava(any());
        verify(agendamentoRepository, never()).save(any());
    }

    @Test
    void cancelar_quandoNaoEhClienteNemBarbeiroNemAdmin_lancaAcessoNegado() {
        // Arrange
        User dono = criarUsuario(1L, Role.USER);
        User outraPessoa = criarUsuario(2L, Role.USER);
        Agendamento agendamento = criarAgendamento(dono, criarBarbeiro(10L, null), StatusAgendamento.CONFIRMADO);

        when(usuarioAutenticadoService.obterUsuarioAutenticado()).thenReturn(outraPessoa);
        when(agendamentoRepository.findById(5L)).thenReturn(Optional.of(agendamento));

        // Act + Assert
        assertThrows(AcessoNegadoException.class, () -> agendamentoService.cancelar(5L));
        assertEquals(StatusAgendamento.CONFIRMADO, agendamento.getStatus());
    }

    @Test
    void cancelar_quandoJaCancelado_lancaConflitoException() {
        // Arrange
        User dono = criarUsuario(1L, Role.USER);
        Agendamento agendamento = criarAgendamento(dono, criarBarbeiro(10L, null), StatusAgendamento.CANCELADO);

        when(usuarioAutenticadoService.obterUsuarioAutenticado()).thenReturn(dono);
        when(agendamentoRepository.findById(5L)).thenReturn(Optional.of(agendamento));

        // Act + Assert
        assertThrows(ConflitoException.class, () -> agendamentoService.cancelar(5L));
    }

    @Test
    void cancelar_peloBarbeiroDoAgendamento_cancelaComSucesso() {
        // Arrange
        User dono = criarUsuario(1L, Role.USER);
        User contaBarbeiro = criarUsuario(3L, Role.BARBEIRO);
        Agendamento agendamento = criarAgendamento(dono, criarBarbeiro(10L, contaBarbeiro), StatusAgendamento.CONFIRMADO);

        when(usuarioAutenticadoService.obterUsuarioAutenticado()).thenReturn(contaBarbeiro);
        when(agendamentoRepository.findById(5L)).thenReturn(Optional.of(agendamento));

        // Act
        agendamentoService.cancelar(5L);

        // Assert
        assertEquals(StatusAgendamento.CANCELADO, agendamento.getStatus());
    }

    @Test
    void concluir_porBarbeiroDeOutroAgendamento_lancaAcessoNegado() {
        // Arrange
        User dono = criarUsuario(1L, Role.USER);
        User contaDoBarbeiroDoAgendamento = criarUsuario(3L, Role.BARBEIRO);
        User outroBarbeiro = criarUsuario(4L, Role.BARBEIRO);
        Agendamento agendamento = criarAgendamento(dono, criarBarbeiro(10L, contaDoBarbeiroDoAgendamento),
                StatusAgendamento.CONFIRMADO);

        when(usuarioAutenticadoService.obterUsuarioAutenticado()).thenReturn(outroBarbeiro);
        when(agendamentoRepository.findById(5L)).thenReturn(Optional.of(agendamento));

        // Act + Assert
        assertThrows(AcessoNegadoException.class, () -> agendamentoService.concluir(5L));
        assertEquals(StatusAgendamento.CONFIRMADO, agendamento.getStatus());
    }

    private User criarUsuario(Long id, Role role) {
        User user = new User("Pessoa " + id, "pessoa" + id + "@email.com", "hash");
        user.setId(id);
        user.setRole(role);
        return user;
    }

    private Barbeiro criarBarbeiro(Long id, User conta) {
        Barbeiro barbeiro = new Barbeiro("Barbeiro " + id, "Degradê", "5 anos", null);
        barbeiro.setId(id);
        barbeiro.setUsuario(conta);
        return barbeiro;
    }

    private Servico criarServico(Long id) {
        Servico servico = new Servico("Corte", 40, new BigDecimal("45.00"));
        servico.setId(id);
        return servico;
    }

    private Agendamento criarAgendamento(User cliente, Barbeiro barbeiro, StatusAgendamento status) {
        Agendamento agendamento = new Agendamento();
        agendamento.setId(5L);
        agendamento.setCliente(cliente);
        agendamento.setBarbeiro(barbeiro);
        agendamento.setServico(criarServico(20L));
        agendamento.setDataHora(AMANHA_AS_10);
        agendamento.setStatus(status);
        return agendamento;
    }

    private AgendamentoResponseDTO criarResponse(StatusAgendamento status) {
        return new AgendamentoResponseDTO(1L, null, null, null, null, AMANHA_AS_10, status, null, null);
    }
}
