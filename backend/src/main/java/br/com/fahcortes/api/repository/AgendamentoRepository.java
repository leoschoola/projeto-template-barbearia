package br.com.fahcortes.api.repository;

import br.com.fahcortes.api.model.Agendamento;
import br.com.fahcortes.api.model.StatusAgendamento;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface AgendamentoRepository extends JpaRepository<Agendamento, Long> {

    @Override
    @EntityGraph(attributePaths = {"cliente", "barbeiro", "barbeiro.usuario", "servico", "unidade"})
    Optional<Agendamento> findById(Long id);

    @EntityGraph(attributePaths = {"cliente", "barbeiro", "servico", "unidade"})
    List<Agendamento> findByClienteIdOrderByDataHoraDesc(Long clienteId);

    /**
     * Filtros opcionais: barbeiro (agenda de um barbeiro), status e intervalo de datas.
     * Os parâmetros nulos são ignorados.
     */
    @EntityGraph(attributePaths = {"cliente", "barbeiro", "servico", "unidade"})
    @Query("""
            SELECT a FROM Agendamento a
            WHERE (:barbeiroId IS NULL OR a.barbeiro.id = :barbeiroId)
              AND (:status IS NULL OR a.status = :status)
              AND a.dataHora >= :inicio AND a.dataHora < :fim
            ORDER BY a.dataHora DESC
            """)
    List<Agendamento> buscar(@Param("barbeiroId") Long barbeiroId,
                             @Param("status") StatusAgendamento status,
                             @Param("inicio") LocalDateTime inicio,
                             @Param("fim") LocalDateTime fim);

    boolean existsByBarbeiroIdAndDataHoraAndStatusNot(Long barbeiroId, LocalDateTime dataHora,
                                                     StatusAgendamento status);

    @Query("""
            SELECT a.dataHora FROM Agendamento a
            WHERE a.barbeiro.id = :barbeiroId
              AND a.status <> br.com.fahcortes.api.model.StatusAgendamento.CANCELADO
              AND a.dataHora >= :inicio AND a.dataHora < :fim
            ORDER BY a.dataHora
            """)
    List<LocalDateTime> horariosOcupados(@Param("barbeiroId") Long barbeiroId,
                                         @Param("inicio") LocalDateTime inicio,
                                         @Param("fim") LocalDateTime fim);

    boolean existsByServicoId(Long servicoId);

    boolean existsByUnidadeId(Long unidadeId);
}
