package br.com.fahcortes.api.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Cadastro público. Não há campo de perfil de propósito: toda conta criada
 * aqui é USER. Contas ADMIN e BARBEIRO só são criadas pelo administrador.
 */
public record RegisterRequestDTO(

        @NotBlank(message = "o nome é obrigatório")
        @Size(max = 100, message = "o nome deve ter no máximo 100 caracteres")
        String nome,

        @NotBlank(message = "o email é obrigatório")
        @Email(message = "o email deve ser válido")
        @Size(max = 150, message = "o email deve ter no máximo 150 caracteres")
        String email,

        // BCrypt considera no máximo 72 bytes da senha.
        @NotBlank(message = "a senha é obrigatória")
        @Size(min = 8, max = 72, message = "a senha deve ter entre 8 e 72 caracteres")
        @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).*$", message = "a senha deve conter pelo menos uma letra e um número")
        String senha,

        // Opcional, no formato (11) 91234-5678.
        @Pattern(regexp = "^\\(\\d{2}\\) \\d{4,5}-\\d{4}$", message = "o telefone deve estar no formato (11) 91234-5678")
        String telefone
) {
}
