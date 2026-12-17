package br.com.fahcortes.api.repository;

import br.com.fahcortes.api.model.Servico;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ServicoRepository extends JpaRepository<Servico, Long> {
}
