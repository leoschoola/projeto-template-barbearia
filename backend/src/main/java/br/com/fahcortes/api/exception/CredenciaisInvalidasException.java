package br.com.fahcortes.api.exception;

/** Email ou senha incorretos. A mensagem é fixa para não revelar qual dos dois falhou. */
public class CredenciaisInvalidasException extends RuntimeException {

    public CredenciaisInvalidasException() {
        super("email ou senha inválidos");
    }
}
