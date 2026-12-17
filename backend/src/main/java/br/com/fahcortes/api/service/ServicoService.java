package br.com.fahcortes.api.service;

import br.com.fahcortes.api.dto.ServicoRequestDTO;
import br.com.fahcortes.api.dto.ServicoResponseDTO;
import br.com.fahcortes.api.exception.ConflitoException;
import br.com.fahcortes.api.exception.RecursoNaoEncontradoException;
import br.com.fahcortes.api.mapper.ServicoMapper;
import br.com.fahcortes.api.model.Servico;
import br.com.fahcortes.api.repository.AgendamentoRepository;
import br.com.fahcortes.api.repository.ServicoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ServicoService {

    @Autowired
    private ServicoRepository servicoRepository;

    @Autowired
    private AgendamentoRepository agendamentoRepository;

    @Autowired
    private ServicoMapper servicoMapper;

    public List<ServicoResponseDTO> listar() {
        return servicoRepository.findAll(Sort.by("valor")).stream()
                .map(servicoMapper::toResponseDTO)
                .toList();
    }

    public ServicoResponseDTO buscarPorId(Long id) {
        return servicoMapper.toResponseDTO(buscar(id));
    }

    public ServicoResponseDTO criar(ServicoRequestDTO dto) {
        return servicoMapper.toResponseDTO(servicoRepository.save(servicoMapper.toEntity(dto)));
    }

    @Transactional
    public ServicoResponseDTO atualizar(Long id, ServicoRequestDTO dto) {
        Servico servico = buscar(id);
        servicoMapper.atualizarEntity(servico, dto);
        return servicoMapper.toResponseDTO(servico);
    }

    @Transactional
    public void remover(Long id) {
        Servico servico = buscar(id);
        if (agendamentoRepository.existsByServicoId(id)) {
            throw new ConflitoException("o serviço possui agendamentos e não pode ser removido");
        }
        servicoRepository.delete(servico);
    }

    private Servico buscar(Long id) {
        return servicoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("serviço", id));
    }
}
