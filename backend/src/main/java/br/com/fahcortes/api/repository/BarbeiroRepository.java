package br.com.fahcortes.api.repository;

import br.com.fahcortes.api.model.Barbeiro;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BarbeiroRepository extends JpaRepository<Barbeiro, Long> {

    List<Barbeiro> findByAtivoTrueOrderByNomeAsc();

    Optional<Barbeiro> findByIdAndAtivoTrue(Long id);

    Optional<Barbeiro> findByUsuarioId(Long usuarioId);
}
