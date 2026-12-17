package br.com.fahcortes.api.repository;

import br.com.fahcortes.api.model.Plano;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PlanoRepository extends JpaRepository<Plano, Long> {
}
