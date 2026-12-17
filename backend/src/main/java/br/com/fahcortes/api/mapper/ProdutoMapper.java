package br.com.fahcortes.api.mapper;

import br.com.fahcortes.api.dto.ProdutoRequestDTO;
import br.com.fahcortes.api.dto.ProdutoResponseDTO;
import br.com.fahcortes.api.model.Produto;
import org.springframework.stereotype.Component;

@Component
public class ProdutoMapper {

    public Produto toEntity(ProdutoRequestDTO dto) {
        Produto produto = new Produto();
        atualizarEntity(produto, dto);
        return produto;
    }

    public ProdutoResponseDTO toResponseDTO(Produto produto) {
        return new ProdutoResponseDTO(
                produto.getId(),
                produto.getNome(),
                produto.getDescricao(),
                produto.getPreco(),
                produto.getImagemUrl(),
                produto.getEstoque()
        );
    }

    public void atualizarEntity(Produto produto, ProdutoRequestDTO dto) {
        produto.setNome(dto.nome());
        produto.setDescricao(dto.descricao());
        produto.setPreco(dto.preco());
        produto.setImagemUrl(dto.imagemUrl());
        produto.setEstoque(dto.estoque());
    }
}
