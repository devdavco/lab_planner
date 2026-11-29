package dev.davidcorrales.task_manager.exception;

import java.util.Map;

// Formato único de los errores que devuelve la API.
// fieldErrors solo se llena en errores de validación (campo -> mensaje); en los demás casos es null.
public record ErrorResponse(int status, String message, Map<String, String> fieldErrors) {
}
