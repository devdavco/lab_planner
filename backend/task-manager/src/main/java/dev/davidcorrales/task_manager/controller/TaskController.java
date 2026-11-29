package dev.davidcorrales.task_manager.controller;

import dev.davidcorrales.task_manager.model.Task;
import dev.davidcorrales.task_manager.service.TaskService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    // GET /api/tasks -> 200
    @GetMapping
    public ResponseEntity<List<Task>> getAll() {
        return ResponseEntity.ok(taskService.findAll());
    }

    // POST /api/tasks -> 201
    @PostMapping
    public ResponseEntity<Task> create(@Valid @RequestBody Task task) {
        return ResponseEntity.status(HttpStatus.CREATED).body(taskService.create(task));
    }

    // PUT /api/tasks/{id} -> 200
    @PutMapping("/{id}")
    public ResponseEntity<Task> update(@PathVariable Integer id, @Valid @RequestBody Task task) {
        return ResponseEntity.ok(taskService.update(id, task));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Task> findById(@PathVariable Integer id) {
        return ResponseEntity.ok(taskService.findById(id));
    }

    // DELETE /api/tasks/{id} -> 204
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        taskService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
