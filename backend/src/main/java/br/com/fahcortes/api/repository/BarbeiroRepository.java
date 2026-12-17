package br.com.fahcortes.api.repository;

import br.com.fahcortes.api.model.Barbeiro;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BarbeiroRepository extends JpaRepository<Barbeiro, Long> {

    List<Barbeiro> findByAtivoTrueOrderByNomeAsc();

    Optional<Barbeiro> findByIdAndAtivoTrue(Long id);

    Optional<Barbeiro> findByUsuarioId(Long usuarioId);

    /**
     * Busca o barbeiro travando a linha (SELECT ... FOR UPDATE) até o fim da transação.
     * Usado ao criar agendamento: duas reservas simultâneas para o mesmo barbeiro passam
     * a acontecer uma depois da outra, então a checagem de "horário ocupado" não tem corrida.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Barbeiro b WHERE b.id = :id AND b.ativo = true")
    Optional<Barbeiro> buscarAtivoComTrava(@Param("id") Long id);
}
