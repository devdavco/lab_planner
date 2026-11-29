package dev.davidcorrales.task_manager.repository;

import dev.davidcorrales.task_manager.model.Task;
import org.springframework.data.jpa.repository.JpaRepository;

// JpaRepository ya incluye findAll, findById, save, deleteById, existsById, etc.
public interface TaskRepository extends JpaRepository<Task, Integer> {
}
