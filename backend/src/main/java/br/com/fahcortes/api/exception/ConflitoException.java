package br.com.fahcortes.api.exception;

/**
 * A operação conflita com o estado atual dos dados: horário já ocupado,
 * agendamento já cancelado, serviço em uso por agendamentos... Respondida como 409.
 */
public class ConflitoException extends RuntimeException {

    public ConflitoException(String mensagem) {
        super(mensagem);
    }
}
