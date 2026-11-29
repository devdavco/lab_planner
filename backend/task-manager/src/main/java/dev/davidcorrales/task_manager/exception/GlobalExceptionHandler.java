package dev.davidcorrales.task_manager.exception;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.LinkedHashMap;
import java.util.Map;

// Convierte las excepciones en respuestas JSON con el mismo formato (ErrorResponse),
// para que el frontend siempre sepa cómo leer un error.
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger logger = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    // Falla alguna validación de @Valid (@NotBlank, @NotNull, @Size...)
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException exception) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        for (FieldError fieldError : exception.getBindingResult().getFieldErrors()) {
            // Si un campo tiene varios errores, se queda con el primero
            fieldErrors.putIfAbsent(fieldError.getField(), fieldError.getDefaultMessage());
        }
        return buildResponse(HttpStatus.BAD_REQUEST, "Hay campos con errores", fieldErrors);
    }

    // JSON mal formado, enum inválido o fecha inválida
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleUnreadableBody(HttpMessageNotReadableException exception) {
        return buildResponse(HttpStatus.BAD_REQUEST, "El cuerpo de la petición no es válido", null);
    }

    // Por ejemplo GET /api/tasks/abc: el id no se puede convertir a número
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleTypeMismatch(MethodArgumentTypeMismatchException exception) {
        return buildResponse(HttpStatus.BAD_REQUEST, "El id debe ser un número", null);
    }

    @ExceptionHandler(TaskNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleTaskNotFound(TaskNotFoundException exception) {
        return buildResponse(HttpStatus.NOT_FOUND, exception.getMessage(), null);
    }

    // Último recurso: cualquier error que no esperábamos
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleUnexpected(Exception exception) {
        // Spring ya sabe qué estado corresponde a sus propios errores (404 de URL inexistente,
        // 405 de método no permitido, 415...). Se respeta ese estado para no convertirlos en 500.
        // Se escribe el nombre completo porque nuestro record también se llama ErrorResponse.
        if (exception instanceof org.springframework.web.ErrorResponse springError) {
            HttpStatusCode status = springError.getStatusCode();
            return buildResponse(status, "No se pudo procesar la petición", null);
        }
        // El detalle queda en el log del servidor; al cliente no se le envía el stack trace
        logger.error("Error inesperado en la API", exception);
        return buildResponse(HttpStatus.INTERNAL_SERVER_ERROR, "Error interno del servidor", null);
    }

    private ResponseEntity<ErrorResponse> buildResponse(HttpStatusCode status, String message,
                                                        Map<String, String> fieldErrors) {
        ErrorResponse body = new ErrorResponse(status.value(), message, fieldErrors);
        return ResponseEntity.status(status).body(body);
    }
}
