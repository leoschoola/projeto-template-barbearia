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
import br.com.fahcortes.api.model.Unidade;
import br.com.fahcortes.api.model.User;
import br.com.fahcortes.api.repository.AgendamentoRepository;
import br.com.fahcortes.api.repository.BarbeiroRepository;
import br.com.fahcortes.api.repository.ServicoRepository;
import br.com.fahcortes.api.repository.UnidadeRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;

@Service
public class AgendamentoService {

    private static final Logger log = LoggerFactory.getLogger(AgendamentoService.class);

    private static final DateTimeFormatter FORMATO_HORARIO = DateTimeFormatter.ofPattern("HH:mm");

    /** Horários oferecidos (pausa para almoço das 12h às 14h). Os mesmos do formulário do front. */
    static final Set<LocalTime> HORARIOS_ATENDIMENTO = Set.of(
            LocalTime.of(9, 0), LocalTime.of(10, 0), LocalTime.of(11, 0),
            LocalTime.of(14, 0), LocalTime.of(15, 0), LocalTime.of(16, 0),
            LocalTime.of(17, 0), LocalTime.of(18, 0), LocalTime.of(19, 0)
    );

    // Limites usados quando a listagem não filtra por data.
    private static final LocalDateTime INICIO_SEM_FILTRO = LocalDateTime.of(2000, 1, 1, 0, 0);
    private static final LocalDateTime FIM_SEM_FILTRO = LocalDateTime.of(2100, 1, 1, 0, 0);

    @Autowired
    private AgendamentoRepository agendamentoRepository;

    @Autowired
    private BarbeiroRepository barbeiroRepository;

    @Autowired
    private ServicoRepository servicoRepository;

    @Autowired
    private UnidadeRepository unidadeRepository;

    @Autowired
    private AgendamentoMapper agendamentoMapper;

    @Autowired
    private UsuarioAutenticadoService usuarioAutenticadoService;

    @Transactional
    public AgendamentoResponseDTO criar(AgendamentoRequestDTO dto) {
        User cliente = usuarioAutenticadoService.obterUsuarioAutenticado();

        // Horários são sempre em minutos cheios: 09:00:37 vira 09:00.
        LocalDateTime dataHora = dto.dataHora().truncatedTo(ChronoUnit.MINUTES);
        if (!HORARIOS_ATENDIMENTO.contains(dataHora.toLocalTime())) {
            throw new RegraNegocioException("horário fora do atendimento. Horários disponíveis: "
                    + HORARIOS_ATENDIMENTO.stream().sorted().map(FORMATO_HORARIO::format).toList());
        }

        // Trava o barbeiro até o fim da transação: reservas simultâneas com ele ficam em fila.
        Barbeiro barbeiro = barbeiroRepository.buscarAtivoComTrava(dto.barbeiroId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("barbeiro", dto.barbeiroId()));
        Servico servico = servicoRepository.findById(dto.servicoId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("serviço", dto.servicoId()));
        Unidade unidade = dto.unidadeId() == null ? null : unidadeRepository.findById(dto.unidadeId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("unidade", dto.unidadeId()));

        if (agendamentoRepository.existsByBarbeiroIdAndDataHoraAndStatusNot(
                barbeiro.getId(), dataHora, StatusAgendamento.CANCELADO)) {
            throw new ConflitoException("o barbeiro já tem um agendamento neste horário");
        }

        Agendamento agendamento = new Agendamento();
        agendamento.setCliente(cliente);
        agendamento.setBarbeiro(barbeiro);
        agendamento.setServico(servico);
        agendamento.setUnidade(unidade);
        agendamento.setDataHora(dataHora);
        agendamento.setObservacoes(dto.observacoes());
        agendamento.setStatus(StatusAgendamento.CONFIRMADO);
        agendamento = agendamentoRepository.save(agendamento);

        log.info("Agendamento criado: id={}, clienteId={}, barbeiroId={}, dataHora={}",
                agendamento.getId(), cliente.getId(), barbeiro.getId(), dataHora);
        return agendamentoMapper.toResponseDTO(agendamento);
    }

    /** Agendamentos da pessoa autenticada (aba "Meus agendamentos"). */
    @Transactional(readOnly = true)
    public List<AgendamentoResponseDTO> listarMeus() {
        User cliente = usuarioAutenticadoService.obterUsuarioAutenticado();
        return agendamentoRepository.findByClienteIdOrderByDataHoraDesc(cliente.getId()).stream()
                .map(agendamentoMapper::toResponseDTO)
                .toList();
    }

    /**
     * Agenda da barbearia: ADMIN vê todos os agendamentos; BARBEIRO vê só os dele.
     * O acesso de USER é barrado antes, no @PreAuthorize do controller.
     */
    @Transactional(readOnly = true)
    public List<AgendamentoResponseDTO> listarAgenda(StatusAgendamento status, LocalDate data) {
        User usuario = usuarioAutenticadoService.obterUsuarioAutenticado();

        Long barbeiroId = null;
        if (usuario.getRole() == Role.BARBEIRO) {
            Barbeiro barbeiro = barbeiroRepository.findByUsuarioId(usuario.getId()).orElse(null);
            if (barbeiro == null) {
                return List.of();
            }
            barbeiroId = barbeiro.getId();
        }

        LocalDateTime inicio = data != null ? data.atStartOfDay() : INICIO_SEM_FILTRO;
        LocalDateTime fim = data != null ? data.plusDays(1).atStartOfDay() : FIM_SEM_FILTRO;

        return agendamentoRepository.buscar(barbeiroId, status, inicio, fim).stream()
                .map(agendamentoMapper::toResponseDTO)
                .toList();
    }

    /**
     * Horários já reservados de um barbeiro em um dia, no formato HH:mm.
     * Público e sem dados pessoais: o front usa só para bloquear horários no formulário.
     */
    @Transactional(readOnly = true)
    public List<String> horariosOcupados(Long barbeiroId, LocalDate data) {
        return agendamentoRepository
                .horariosOcupados(barbeiroId, data.atStartOfDay(), data.plusDays(1).atStartOfDay())
                .stream()
                .map(FORMATO_HORARIO::format)
                .toList();
    }

    /** Pode cancelar: o próprio cliente, o barbeiro do agendamento ou um ADMIN. */
    @Transactional
    public AgendamentoResponseDTO cancelar(Long id) {
        User usuario = usuarioAutenticadoService.obterUsuarioAutenticado();
        Agendamento agendamento = buscar(id);

        boolean ehCliente = agendamento.getCliente().getId().equals(usuario.getId());
        if (!ehCliente && !ehAdminOuBarbeiroDoAgendamento(usuario, agendamento)) {
            throw new AcessoNegadoException("somente o cliente, o barbeiro ou um administrador pode cancelar este agendamento");
        }
        if (agendamento.getStatus() != StatusAgendamento.CONFIRMADO) {
            throw new ConflitoException("somente agendamentos confirmados podem ser cancelados");
        }

        agendamento.setStatus(StatusAgendamento.CANCELADO);
        log.info("Agendamento cancelado: id={}, porUsuarioId={}", id, usuario.getId());
        return agendamentoMapper.toResponseDTO(agendamento);
    }

    /** Marca o atendimento como realizado. Só o barbeiro do agendamento ou um ADMIN. */
    @Transactional
    public AgendamentoResponseDTO concluir(Long id) {
        User usuario = usuarioAutenticadoService.obterUsuarioAutenticado();
        Agendamento agendamento = buscar(id);

        if (!ehAdminOuBarbeiroDoAgendamento(usuario, agendamento)) {
            throw new AcessoNegadoException("somente o barbeiro ou um administrador pode concluir este agendamento");
        }
        if (agendamento.getStatus() != StatusAgendamento.CONFIRMADO) {
            throw new ConflitoException("somente agendamentos confirmados podem ser concluídos");
        }

        agendamento.setStatus(StatusAgendamento.CONCLUIDO);
        return agendamentoMapper.toResponseDTO(agendamento);
    }

    private boolean ehAdminOuBarbeiroDoAgendamento(User usuario, Agendamento agendamento) {
        if (usuario.getRole() == Role.ADMIN) {
            return true;
        }
        User contaDoBarbeiro = agendamento.getBarbeiro().getUsuario();
        return usuario.getRole() == Role.BARBEIRO
                && contaDoBarbeiro != null
                && contaDoBarbeiro.getId().equals(usuario.getId());
    }

    private Agendamento buscar(Long id) {
        return agendamentoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("agendamento", id));
    }
}
