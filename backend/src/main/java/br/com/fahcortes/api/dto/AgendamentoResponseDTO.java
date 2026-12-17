package br.com.fahcortes.api.dto;

import br.com.fahcortes.api.model.StatusAgendamento;

import java.time.LocalDateTime;

public record AgendamentoResponseDTO(
        Long id,
        ResumoDTO cliente,
        ResumoDTO barbeiro,
        ServicoResponseDTO servico,
        ResumoDTO unidade,
        LocalDateTime dataHora,
        StatusAgendamento status,
        String observacoes,
        LocalDateTime criadoEm
) {
}
