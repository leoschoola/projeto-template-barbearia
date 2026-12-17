package br.com.fahcortes.api.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

/**
 * O cliente não vem no corpo: é sempre a pessoa autenticada (token JWT),
 * para ninguém conseguir agendar em nome de outra pessoa.
 */
public record AgendamentoRequestDTO(

        @NotNull(message = "o barbeiro é obrigatório")
        Long barbeiroId,

        @NotNull(message = "o serviço é obrigatório")
        Long servicoId,

        // Opcional.
        Long unidadeId,

        // Formato ISO, ex.: 2026-03-15T09:00:00
        @NotNull(message = "a data e o horário são obrigatórios")
        @Future(message = "a data e o horário devem estar no futuro")
        LocalDateTime dataHora,

        @Size(max = 500, message = "as observações devem ter no máximo 500 caracteres")
        String observacoes
) {
}
