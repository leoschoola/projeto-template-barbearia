package br.com.fahcortes.api.exception;

/** Recurso inexistente (barbeiro, serviço, agendamento...). Respondida como 404. */
public class RecursoNaoEncontradoException extends RuntimeException {

    public RecursoNaoEncontradoException(String recurso, Long id) {
        super(recurso + " " + id + " não encontrado");
    }
}
