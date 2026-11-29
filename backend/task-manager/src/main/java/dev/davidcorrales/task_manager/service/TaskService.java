package dev.davidcorrales.task_manager.service;

import dev.davidcorrales.task_manager.exception.TaskNotFoundException;
import dev.davidcorrales.task_manager.model.Task;
import dev.davidcorrales.task_manager.repository.TaskRepository;
import org.springframework.stereotype.Service;

import java.util.List;

// Capa de lógica de negocio: el controlador no habla directamente con el repositorio
@Service
public class TaskService {

    private final TaskRepository taskRepository;

    // Inyección de dependencias por constructor
    public TaskService(TaskRepository taskRepository) {
        this.taskRepository = taskRepository;
    }

    public List<Task> findAll() {
        return taskRepository.findAll();
    }
    public Task findById(Integer id) {
        return taskRepository.findById(id).orElseThrow(() -> new TaskNotFoundException(id));
    }

    public Task create(Task task) {
        task.setId(null); // el id lo genera la base de datos
        return taskRepository.save(task);
    }

    public Task update(Integer id, Task data) {
        Task task = findById(id);

        task.setName(data.getName());
        task.setDescription(data.getDescription());
        task.setAssignedTo(data.getAssignedTo());
        task.setDueDate(data.getDueDate());
        task.setStatus(data.getStatus());
        task.setPriority(data.getPriority());
        task.setPreviousStatus(data.getPreviousStatus());

        return taskRepository.save(task);
    }

    public void delete(Integer id) {
        if (!taskRepository.existsById(id)) {
            throw new TaskNotFoundException(id);
        }
        taskRepository.deleteById(id);
    }
}
