package br.com.fahcortes.api.service;

import br.com.fahcortes.api.dto.ProdutoRequestDTO;
import br.com.fahcortes.api.dto.ProdutoResponseDTO;
import br.com.fahcortes.api.exception.RecursoNaoEncontradoException;
import br.com.fahcortes.api.mapper.ProdutoMapper;
import br.com.fahcortes.api.model.Produto;
import br.com.fahcortes.api.repository.ProdutoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProdutoService {

    @Autowired
    private ProdutoRepository produtoRepository;

    @Autowired
    private ProdutoMapper produtoMapper;

    public List<ProdutoResponseDTO> listar() {
        return produtoRepository.findAll(Sort.by("nome")).stream()
                .map(produtoMapper::toResponseDTO)
                .toList();
    }

    public ProdutoResponseDTO buscarPorId(Long id) {
        return produtoMapper.toResponseDTO(buscar(id));
    }

    public ProdutoResponseDTO criar(ProdutoRequestDTO dto) {
        return produtoMapper.toResponseDTO(produtoRepository.save(produtoMapper.toEntity(dto)));
    }

    @Transactional
    public ProdutoResponseDTO atualizar(Long id, ProdutoRequestDTO dto) {
        Produto produto = buscar(id);
        produtoMapper.atualizarEntity(produto, dto);
        return produtoMapper.toResponseDTO(produto);
    }

    public void remover(Long id) {
        produtoRepository.delete(buscar(id));
    }

    private Produto buscar(Long id) {
        return produtoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("produto", id));
    }
}
