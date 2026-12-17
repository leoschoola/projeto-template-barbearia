package br.com.fahcortes.api.exception;

/** Login bloqueado temporariamente por excesso de tentativas. Respondida como 429. */
public class MuitasTentativasException extends RuntimeException {

    private final long segundosRestantes;

    public MuitasTentativasException(long segundosRestantes) {
        super("muitas tentativas de login. Tente novamente em " + Math.max(1, (segundosRestantes + 59) / 60) + " minuto(s)");
        this.segundosRestantes = segundosRestantes;
    }

    public long getSegundosRestantes() {
        return segundosRestantes;
    }
}
