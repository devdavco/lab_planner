package dev.davidcorrales.task_manager.exception;

// Se lanza cuando se busca, actualiza o elimina una tarea con un id inexistente
public class TaskNotFoundException extends RuntimeException {

    public TaskNotFoundException(Integer id) {
        super("No existe una tarea con id " + id);
    }
}
