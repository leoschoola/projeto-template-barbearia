package br.com.fahcortes.api.repository;

import br.com.fahcortes.api.model.Produto;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProdutoRepository extends JpaRepository<Produto, Long> {
}
