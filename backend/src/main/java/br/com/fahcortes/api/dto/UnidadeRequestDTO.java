package br.com.fahcortes.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UnidadeRequestDTO(

        @NotBlank(message = "o nome é obrigatório")
        @Size(max = 100, message = "o nome deve ter no máximo 100 caracteres")
        String nome,

        @NotBlank(message = "o endereço é obrigatório")
        @Size(max = 255, message = "o endereço deve ter no máximo 255 caracteres")
        String endereco,

        @Size(max = 20, message = "o telefone deve ter no máximo 20 caracteres")
        String telefone,

        @Size(max = 100, message = "o horário de funcionamento deve ter no máximo 100 caracteres")
        String horarioFuncionamento
) {
}
