// Lista blanca de campos que se pueden editar: así nunca se cambia el id ni estadoAnterior por error.
const EDITABLE_FIELDS = ['nombre', 'descripcion', 'asignadoA', 'fechaDeEntrega', 'estado', 'prioridad'];

// Guarda en memoria las tareas que vienen de la API. El id lo asigna siempre el backend.
// Marcar, desmarcar y editar devuelven una copia: la lista solo cambia cuando la API confirma el cambio.
export class TaskManager {
  constructor() {
    this.tasks = [];
  }

  getAllTasks() {
    return this.tasks;
  }

  setTasks(tasks) {
    this.tasks = tasks;
  }

  // Recibe la tarea tal como la devolvió el servidor, ya con su id.
  addTask(task) {
    this.tasks.push(task);
    return task;
  }

  replaceTask(task) {
    const index = this.findIndexById(task.id);
    if (index === -1) {
      return null;
    }
    this.tasks[index] = task;
    return task;
  }

  removeTask(taskId) {
    const index = this.findIndexById(taskId);
    if (index !== -1) {
      this.tasks.splice(index, 1);
    }
  }

  findIndexById(taskId) {
    return this.tasks.findIndex(function (task) { return task.id === taskId; });
  }

  // La copia permite calcular el cambio sin tocar la lista hasta que la API responda bien.
  copyTask(taskId) {
    const index = this.findIndexById(taskId);
    if (index === -1) {
      return null;
    }
    return { ...this.tasks[index] };
  }

  editTask(taskId, changes) {
    const task = this.copyTask(taskId);
    if (task === null) {
      return null;
    }
    // Se compara antes de asignar. Si el estado cambia, el estado anterior ya no tiene sentido.
    if (changes.estado !== undefined && changes.estado !== task.estado) {
      task.estadoAnterior = null;
    }
    EDITABLE_FIELDS.forEach(function (field) {
      if (changes[field] !== undefined) {
        task[field] = changes[field];
      }
    });
    return task;
  }

  markTaskAsDone(taskId) {
    const task = this.copyTask(taskId);
    if (task === null) {
      return null;
    }
    if (task.estado !== 'HECHO') {
      task.estadoAnterior = task.estado;
      task.estado = 'HECHO';
    }
    return task;
  }

  unmarkTaskAsDone(taskId) {
    const task = this.copyTask(taskId);
    if (task === null) {
      return null;
    }
    if (task.estado === 'HECHO') {
      task.estado = task.estadoAnterior || 'POR HACER';
    }
    return task;
  }
}
