package br.com.fahcortes.api.service;

import br.com.fahcortes.api.dto.BarbeiroRequestDTO;
import br.com.fahcortes.api.dto.BarbeiroResponseDTO;
import br.com.fahcortes.api.exception.RecursoNaoEncontradoException;
import br.com.fahcortes.api.mapper.BarbeiroMapper;
import br.com.fahcortes.api.model.Barbeiro;
import br.com.fahcortes.api.model.User;
import br.com.fahcortes.api.repository.BarbeiroRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class BarbeiroService {

    private static final Logger log = LoggerFactory.getLogger(BarbeiroService.class);

    @Autowired
    private BarbeiroRepository barbeiroRepository;

    @Autowired
    private BarbeiroMapper barbeiroMapper;

    @Autowired
    private UsuarioAutenticadoService usuarioAutenticadoService;

    @Transactional(readOnly = true)
    public List<BarbeiroResponseDTO> listar() {
        Long usuarioId = idDoUsuarioAutenticado();
        return barbeiroRepository.findByAtivoTrueOrderByNomeAsc().stream()
                .map(barbeiro -> barbeiroMapper.toResponseDTO(barbeiro, usuarioId))
                .toList();
    }

    @Transactional(readOnly = true)
    public BarbeiroResponseDTO buscarPorId(Long id) {
        return barbeiroMapper.toResponseDTO(buscarAtivo(id), idDoUsuarioAutenticado());
    }

    @Transactional
    public BarbeiroResponseDTO criar(BarbeiroRequestDTO dto) {
        Barbeiro barbeiro = barbeiroRepository.save(barbeiroMapper.toEntity(dto));
        log.info("Barbeiro criado: id={}", barbeiro.getId());
        return barbeiroMapper.toResponseDTO(barbeiro, null);
    }

    @Transactional
    public BarbeiroResponseDTO atualizar(Long id, BarbeiroRequestDTO dto) {
        Barbeiro barbeiro = buscarAtivo(id);
        barbeiroMapper.atualizarEntity(barbeiro, dto);
        return barbeiroMapper.toResponseDTO(barbeiro, idDoUsuarioAutenticado());
    }

    /**
     * Remoção lógica: o barbeiro some da vitrine e do agendamento, mas continua no
     * banco para não quebrar o histórico de agendamentos já feitos com ele.
     */
    @Transactional
    public void remover(Long id) {
        Barbeiro barbeiro = buscarAtivo(id);
        barbeiro.setAtivo(false);
        log.info("Barbeiro desativado: id={}", id);
    }

    @Transactional
    public BarbeiroResponseDTO curtir(Long id) {
        User usuario = usuarioAutenticadoService.obterUsuarioAutenticado();
        Barbeiro barbeiro = buscarAtivo(id);
        barbeiro.curtir(usuario);
        return barbeiroMapper.toResponseDTO(barbeiro, usuario.getId());
    }

    @Transactional
    public BarbeiroResponseDTO descurtir(Long id) {
        User usuario = usuarioAutenticadoService.obterUsuarioAutenticado();
        Barbeiro barbeiro = buscarAtivo(id);
        barbeiro.descurtir(usuario);
        return barbeiroMapper.toResponseDTO(barbeiro, usuario.getId());
    }

    private Barbeiro buscarAtivo(Long id) {
        return barbeiroRepository.findByIdAndAtivoTrue(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("barbeiro", id));
    }

    private Long idDoUsuarioAutenticado() {
        return usuarioAutenticadoService.buscarUsuarioAutenticado().map(User::getId).orElse(null);
    }
}
