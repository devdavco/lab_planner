package dev.davidcorrales.task_manager.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

@Entity
public class Task {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @NotBlank(message = "El nombre es obligatorio")
    @Size(max = 255, message = "El nombre no puede superar 255 caracteres")
    @Column(nullable = false)
    private String name;

    @NotBlank(message = "La descripción es obligatoria")
    @Size(max = 255, message = "La descripción no puede superar 255 caracteres")
    @Column(nullable = false)
    private String description;

    @NotBlank(message = "El responsable es obligatorio")
    @Size(max = 255, message = "El responsable no puede superar 255 caracteres")
    @Column(nullable = false)
    private String assignedTo;

    // LocalDate: solo fecha (sin hora), formato JSON "yyyy-MM-dd"
    @NotNull(message = "La fecha límite es obligatoria")
    private LocalDate dueDate;

    @NotNull(message = "El estado es obligatorio")
    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private Status status;

    @NotNull(message = "La prioridad es obligatoria")
    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private Priority priority;

    // Estado que tenía la tarea antes de marcarla como HECHO; permite restaurarlo al desmarcarla.
    // Es opcional: puede ser null.
    @Enumerated(EnumType.STRING)
    private Status previousStatus;

    // JPA necesita un constructor vacío
    public Task() {
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getAssignedTo() {
        return assignedTo;
    }

    public void setAssignedTo(String assignedTo) {
        this.assignedTo = assignedTo;
    }

    public LocalDate getDueDate() {
        return dueDate;
    }

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }

    public Status getStatus() {
        return status;
    }

    public void setStatus(Status status) {
        this.status = status;
    }

    public Priority getPriority() {
        return priority;
    }

    public void setPriority(Priority priority) {
        this.priority = priority;
    }

    public Status getPreviousStatus() {
        return previousStatus;
    }

    public void setPreviousStatus(Status previousStatus) {
        this.previousStatus = previousStatus;
    }
}
