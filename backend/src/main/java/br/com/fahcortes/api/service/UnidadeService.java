package br.com.fahcortes.api.service;

import br.com.fahcortes.api.dto.UnidadeRequestDTO;
import br.com.fahcortes.api.dto.UnidadeResponseDTO;
import br.com.fahcortes.api.exception.ConflitoException;
import br.com.fahcortes.api.exception.RecursoNaoEncontradoException;
import br.com.fahcortes.api.mapper.UnidadeMapper;
import br.com.fahcortes.api.model.Unidade;
import br.com.fahcortes.api.repository.AgendamentoRepository;
import br.com.fahcortes.api.repository.UnidadeRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UnidadeService {

    @Autowired
    private UnidadeRepository unidadeRepository;

    @Autowired
    private AgendamentoRepository agendamentoRepository;

    @Autowired
    private UnidadeMapper unidadeMapper;

    public List<UnidadeResponseDTO> listar() {
        return unidadeRepository.findAll(Sort.by("nome")).stream()
                .map(unidadeMapper::toResponseDTO)
                .toList();
    }

    public UnidadeResponseDTO buscarPorId(Long id) {
        return unidadeMapper.toResponseDTO(buscar(id));
    }

    public UnidadeResponseDTO criar(UnidadeRequestDTO dto) {
        return unidadeMapper.toResponseDTO(unidadeRepository.save(unidadeMapper.toEntity(dto)));
    }

    @Transactional
    public UnidadeResponseDTO atualizar(Long id, UnidadeRequestDTO dto) {
        Unidade unidade = buscar(id);
        unidadeMapper.atualizarEntity(unidade, dto);
        return unidadeMapper.toResponseDTO(unidade);
    }

    @Transactional
    public void remover(Long id) {
        Unidade unidade = buscar(id);
        if (agendamentoRepository.existsByUnidadeId(id)) {
            throw new ConflitoException("a unidade possui agendamentos e não pode ser removida");
        }
        unidadeRepository.delete(unidade);
    }

    private Unidade buscar(Long id) {
        return unidadeRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("unidade", id));
    }
}
