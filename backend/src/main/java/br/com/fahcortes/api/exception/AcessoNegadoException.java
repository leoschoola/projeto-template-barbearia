package br.com.fahcortes.api.exception;

/** Regra de posse: a pessoa está autenticada, mas o recurso não é dela. Respondida como 403. */
public class AcessoNegadoException extends RuntimeException {

    public AcessoNegadoException(String mensagem) {
        super(mensagem);
    }
}
