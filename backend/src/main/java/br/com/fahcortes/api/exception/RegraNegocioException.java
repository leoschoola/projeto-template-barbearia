package br.com.fahcortes.api.exception;

/** Dado válido no formato, mas que viola uma regra do negócio (ex.: horário fora do expediente). Respondida como 400. */
public class RegraNegocioException extends RuntimeException {

    public RegraNegocioException(String mensagem) {
        super(mensagem);
    }
}
