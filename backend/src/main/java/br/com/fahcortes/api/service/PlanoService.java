package br.com.fahcortes.api.service;

import br.com.fahcortes.api.dto.PlanoRequestDTO;
import br.com.fahcortes.api.dto.PlanoResponseDTO;
import br.com.fahcortes.api.exception.RecursoNaoEncontradoException;
import br.com.fahcortes.api.mapper.PlanoMapper;
import br.com.fahcortes.api.model.Plano;
import br.com.fahcortes.api.repository.PlanoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class PlanoService {

    @Autowired
    private PlanoRepository planoRepository;

    @Autowired
    private PlanoMapper planoMapper;

    // Transação de leitura: os benefícios são carregados sob demanda (LAZY).
    @Transactional(readOnly = true)
    public List<PlanoResponseDTO> listar() {
        return planoRepository.findAll(Sort.by("preco")).stream()
                .map(planoMapper::toResponseDTO)
                .toList();
    }

    @Transactional(readOnly = true)
    public PlanoResponseDTO buscarPorId(Long id) {
        return planoMapper.toResponseDTO(buscar(id));
    }

    @Transactional
    public PlanoResponseDTO criar(PlanoRequestDTO dto) {
        return planoMapper.toResponseDTO(planoRepository.save(planoMapper.toEntity(dto)));
    }

    @Transactional
    public PlanoResponseDTO atualizar(Long id, PlanoRequestDTO dto) {
        Plano plano = buscar(id);
        planoMapper.atualizarEntity(plano, dto);
        return planoMapper.toResponseDTO(plano);
    }

    @Transactional
    public void remover(Long id) {
        planoRepository.delete(buscar(id));
    }

    private Plano buscar(Long id) {
        return planoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("plano", id));
    }
}
