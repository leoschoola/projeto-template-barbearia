package br.com.fahcortes.api.exception;

import br.com.fahcortes.api.dto.ErrorResponse;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.TypeMismatchException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.LocalDateTime;
import java.util.stream.Collectors;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> tratarErroDeValidacao(MethodArgumentNotValidException exception,
                                                               HttpServletRequest request) {
        String mensagem = exception.getBindingResult().getFieldErrors().stream()
                .map(erro -> erro.getField() + ": " + erro.getDefaultMessage())
                .sorted()
                .collect(Collectors.joining("; "));

        return responder(HttpStatus.BAD_REQUEST, mensagem, request);
    }

    @ExceptionHandler(RecursoNaoEncontradoException.class)
    public ResponseEntity<ErrorResponse> tratarRecursoNaoEncontrado(RecursoNaoEncontradoException exception,
                                                                    HttpServletRequest request) {
        logarExcecaoDeNegocio(exception, request);
        return responder(HttpStatus.NOT_FOUND, exception.getMessage(), request);
    }

    @ExceptionHandler({UsuarioJaExisteException.class, ConflitoException.class})
    public ResponseEntity<ErrorResponse> tratarConflito(RuntimeException exception,
                                                        HttpServletRequest request) {
        logarExcecaoDeNegocio(exception, request);
        return responder(HttpStatus.CONFLICT, exception.getMessage(), request);
    }

    @ExceptionHandler(CredenciaisInvalidasException.class)
    public ResponseEntity<ErrorResponse> tratarCredenciaisInvalidas(CredenciaisInvalidasException exception,
                                                                    HttpServletRequest request) {
        // A mensagem é fixa e não inclui o email tentado.
        logarExcecaoDeNegocio(exception, request);
        return responder(HttpStatus.UNAUTHORIZED, exception.getMessage(), request);
    }

    @ExceptionHandler(RegraNegocioException.class)
    public ResponseEntity<ErrorResponse> tratarRegraNegocio(RegraNegocioException exception,
                                                            HttpServletRequest request) {
        logarExcecaoDeNegocio(exception, request);
        return responder(HttpStatus.BAD_REQUEST, exception.getMessage(), request);
    }

    @ExceptionHandler(MuitasTentativasException.class)
    public ResponseEntity<ErrorResponse> tratarMuitasTentativas(MuitasTentativasException exception,
                                                                HttpServletRequest request) {
        logarExcecaoDeNegocio(exception, request);
        ResponseEntity<ErrorResponse> resposta = responder(HttpStatus.TOO_MANY_REQUESTS, exception.getMessage(), request);
        return ResponseEntity.status(resposta.getStatusCode())
                .header(HttpHeaders.RETRY_AFTER, String.valueOf(exception.getSegundosRestantes()))
                .body(resposta.getBody());
    }

    // Violação de restrição do banco (ex.: dois cadastros simultâneos com o mesmo email).
    // Sem detalhes na resposta: a mensagem do banco pode expor nomes de tabelas e colunas.
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> tratarViolacaoDeIntegridade(DataIntegrityViolationException exception,
                                                                     HttpServletRequest request) {
        log.warn("Violação de integridade em {} {}", request.getMethod(), request.getRequestURI());
        return responder(HttpStatus.CONFLICT, "a operação conflita com dados já existentes", request);
    }

    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<ErrorResponse> tratarMediaTypeNaoSuportado(HttpMediaTypeNotSupportedException exception,
                                                                     HttpServletRequest request) {
        String contentType = exception.getContentType() != null ? exception.getContentType().toString() : "ausente";
        return responder(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Content-Type não suportado: " + contentType, request);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> tratarCorpoInvalido(HttpMessageNotReadableException exception,
                                                             HttpServletRequest request) {
        return responder(HttpStatus.BAD_REQUEST, "corpo da requisição inválido ou mal formatado", request);
    }

    @ExceptionHandler(TypeMismatchException.class)
    public ResponseEntity<ErrorResponse> tratarTipoInvalido(TypeMismatchException exception,
                                                            HttpServletRequest request) {
        return responder(HttpStatus.BAD_REQUEST, "valor inválido para o parâmetro " + exception.getPropertyName(), request);
    }

    // Regra de posse: a pessoa está autenticada, mas o recurso não é dela.
    @ExceptionHandler(AcessoNegadoException.class)
    public ResponseEntity<ErrorResponse> tratarAcessoNegadoPorPosse(AcessoNegadoException exception,
                                                                    HttpServletRequest request) {
        logarExcecaoDeNegocio(exception, request);
        return responder(HttpStatus.FORBIDDEN, exception.getMessage(), request);
    }

    // Lançada pelo UsuarioAutenticadoService quando não há pessoa autenticada
    // ou o usuário do token não existe mais.
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ErrorResponse> tratarNaoAutenticado(AuthenticationException exception,
                                                              HttpServletRequest request) {
        return responder(HttpStatus.UNAUTHORIZED, "autenticação necessária", request);
    }

    // Lançada pelo @PreAuthorize. Sem este handler, cairia no fallback abaixo e viraria 500.
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> tratarAcessoNegado(AccessDeniedException exception,
                                                            HttpServletRequest request) {
        Authentication autenticacao = SecurityContextHolder.getContext().getAuthentication();
        if (autenticacao == null || autenticacao instanceof AnonymousAuthenticationToken) {
            return responder(HttpStatus.UNAUTHORIZED, "autenticação necessária", request);
        }
        log.warn("Acesso negado em {} {}", request.getMethod(), request.getRequestURI());
        return responder(HttpStatus.FORBIDDEN, "acesso negado", request);
    }

    // Fallback: o Spring escolhe sempre o handler mais específico, então este só
    // é usado quando nenhum dos anteriores corresponde à exceção.
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> tratarErroInesperado(Exception exception, HttpServletRequest request) {
        // Exceções do próprio Spring MVC (parâmetro faltando, método não suportado,
        // rota inexistente etc.) já carregam o status correto: mantém esse status.
        if (exception instanceof org.springframework.web.ErrorResponse errorResponse) {
            String detalhe = errorResponse.getBody().getDetail();
            return responder(errorResponse.getStatusCode(), detalhe != null ? detalhe : "requisição inválida", request);
        }

        // Só método e URI (sem query string, que pode carregar dados da requisição).
        log.error("Erro inesperado em {} {}", request.getMethod(), request.getRequestURI(), exception);
        return responder(HttpStatus.INTERNAL_SERVER_ERROR, "erro interno no servidor", request);
    }

    // Exceções de negócio esperadas: WARN sem stack trace. As mensagens dessas
    // exceções contêm apenas ids e regras, nunca dados pessoais.
    private void logarExcecaoDeNegocio(RuntimeException exception, HttpServletRequest request) {
        log.warn("{} em {} {}: {}", exception.getClass().getSimpleName(),
                request.getMethod(), request.getRequestURI(), exception.getMessage());
    }

    private ResponseEntity<ErrorResponse> responder(HttpStatusCode status, String mensagem, HttpServletRequest request) {
        ErrorResponse corpo = new ErrorResponse(
                LocalDateTime.now(),
                status.value(),
                mensagem,
                request.getRequestURI()
        );
        return ResponseEntity.status(status).body(corpo);
    }
}
