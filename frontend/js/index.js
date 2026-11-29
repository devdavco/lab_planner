// Punto de entrada: conecta los datos, la API, la validación y la interfaz.
import { TaskManager } from './TaskManager.js';
import { getTasks, createTask, updateTask, deleteTask } from './api.js';
import {
  validateTaskForm,
  clearFieldErrorIfValid,
  clearAllFieldErrors,
  showServerFieldErrors,
} from './validation.js';
import { renderTaskList, showToast, setLoadingVisible, setLoadErrorVisible } from './ui.js';
import { addDays, toInputDateValue, getDatePart } from './dateUtils.js';

const taskManager = new TaskManager();
const form = document.getElementById('taskForm');
const taskList = document.getElementById('taskList');
const dateInput = document.getElementById('targetDate');
const quickDateButtons = document.getElementById('quickDateButtons');
const modalElement = document.getElementById('taskModal');
const nameInput = document.getElementById('taskName');
const newTaskButton = document.getElementById('newTaskButton');
const modalTitle = document.getElementById('taskModalLabel');
const submitButton = document.getElementById('submitTaskButton');
const retryLoadButton = document.getElementById('retryLoadButton');

// Los textos del modal viven aquí para cambiarlos desde un solo lugar.
const MODAL_TEXTS = {
  create: { title: 'Nueva tarea', button: 'Agregar tarea' },
  edit: { title: 'Editar tarea', button: 'Guardar cambios' },
};

const SAVING_TEXT = 'Guardando…';

const SUCCESS_MESSAGES = {
  created: 'Tarea creada',
  edited: 'Cambios guardados',
  deleted: 'Tarea eliminada',
};

// null significa que el formulario está creando; con un id, está editando esa tarea.
let editingTaskId = null;

// true mientras hay una petición a la API en curso. Evita que un doble clic envíe dos peticiones
// (por ejemplo, crear la misma tarea dos veces en la base de datos).
let isSaving = false;

function readTaskFromForm() {
  return {
    nombre: document.getElementById('taskName').value.trim(),
    descripcion: document.getElementById('taskDescription').value.trim(),
    asignadoA: document.getElementById('assignedTo').value.trim(),
    fechaDeEntrega: document.getElementById('targetDate').value,
    estado: document.getElementById('taskStatus').value,
    prioridad: document.getElementById('taskPriority').value,
  };
}

function findTaskById(taskId) {
  return taskManager.getAllTasks().find(function (task) { return task.id === taskId; });
}

// El modo sale de editingTaskId para no guardarlo en dos sitios y que puedan desincronizarse.
function getCurrentMode() {
  return editingTaskId !== null ? 'edit' : 'create';
}

// Un solo lugar decide el texto y el estado del botón de enviar. Mientras se guarda queda
// desactivado para que no se envíe dos veces, y al terminar vuelve al texto del modo actual.
function refreshSubmitButton(mode) {
  submitButton.disabled = isSaving;
  submitButton.textContent = isSaving ? SAVING_TEXT : MODAL_TEXTS[mode].button;
}

function setSaving(value) {
  isSaving = value;
  refreshSubmitButton(getCurrentMode());
}

function isModalOpen() {
  return modalElement.classList.contains('show');
}

// Trae las tareas de la base de datos y repinta la lista. Los errores los maneja quien lo llame.
async function refreshTasksFromApi() {
  taskManager.setTasks(await getTasks());
  renderTaskList(taskManager.getAllTasks());
}

// 404: la tarea ya no existe (por ejemplo, la borraron en otra pestaña). La lista local está
// desactualizada, así que se vuelve a pedir a la base de datos.
async function handleTaskNotFound() {
  showToast('La tarea ya no existe. Se actualizó la lista.', 'danger');
  try {
    await refreshTasksFromApi();
  } catch (error) {
    console.error('No se pudo actualizar la lista:', error);
    showToast(error.message, 'danger');
  }
  // Editar una tarea que ya no existe no tiene sentido, así que se cierra el formulario.
  if (editingTaskId !== null) {
    closeTaskModal();
  }
}

// Punto único donde se decide qué ve el usuario cuando falla la API.
async function handleApiError(error) {
  console.error('No se pudo completar la operación con la API:', error);

  if (error.status === 404) {
    await handleTaskNotFound();
    return;
  }
  // Los errores por campo solo se pueden mostrar si el formulario está abierto.
  if (error.status === 400 && error.fieldErrors && isModalOpen()) {
    showServerFieldErrors(error.fieldErrors);
    return;
  }
  // Sin conexión (status 0), error del servidor u otros casos: se muestra el mensaje tal cual.
  showToast(error.message, 'danger');
}

// Ejecuta una acción que llama a la API. Si ya hay otra en curso se ignora, y el finally libera
// la guarda aunque la petición falle, para que un error no deje la app bloqueada.
// handleApiError va dentro del try/catch: así la guarda sigue activa mientras se sincroniza la lista.
async function runWithSaveGuard(action) {
  if (isSaving) {
    return;
  }
  setSaving(true);
  try {
    await action();
  } catch (error) {
    await handleApiError(error);
  } finally {
    setSaving(false);
  }
}

function setModalMode(mode) {
  modalTitle.textContent = MODAL_TEXTS[mode].title;
  refreshSubmitButton(mode);
}

function fillFormWithTask(task) {
  document.getElementById('taskName').value = task.nombre;
  document.getElementById('taskDescription').value = task.descripcion;
  document.getElementById('assignedTo').value = task.asignadoA;
  // Un input type="date" solo acepta AAAA-MM-DD; getDatePart descarta la hora si la hubiera.
  document.getElementById('targetDate').value = getDatePart(task.fechaDeEntrega);
  document.getElementById('taskStatus').value = task.estado;
  document.getElementById('taskPriority').value = task.prioridad;
}

// bootstrap es global: su script se carga antes que los módulos, que esperan a que termine el HTML.
function showTaskModal() {
  bootstrap.Modal.getOrCreateInstance(modalElement).show();
}

function closeTaskModal() {
  bootstrap.Modal.getOrCreateInstance(modalElement).hide();
}

function openEditModal(task) {
  fillFormWithTask(task);
  editingTaskId = task.id;
  setModalMode('edit');
  showTaskModal();
}

// Vuelve el modal a su estado normal para que el siguiente "Nueva tarea" empiece limpio.
function leaveEditMode() {
  form.reset();
  editingTaskId = null;
  setModalMode('create');
}

// La lista local solo cambia con la respuesta de la API: si la petición falla, lanza el error
// y la pantalla queda como estaba.
async function createTaskFromForm() {
  const createdTask = await createTask(readTaskFromForm());
  taskManager.addTask(createdTask);
}

async function updateTaskFromForm() {
  const editedCopy = taskManager.editTask(editingTaskId, readTaskFromForm());
  if (editedCopy === null) {
    throw new Error('La tarea ' + editingTaskId + ' ya no existe en la lista');
  }
  const savedTask = await updateTask(editingTaskId, editedCopy);
  taskManager.replaceTask(savedTask);
}

async function saveTaskFromForm() {
  if (editingTaskId !== null) {
    await updateTaskFromForm();
  } else {
    await createTaskFromForm();
  }
}

async function toggleTaskDone(taskId) {
  const task = findTaskById(taskId);
  if (task === undefined) {
    return;
  }
  // El TaskManager devuelve una copia ya cambiada; esa copia es la que se envía a la API.
  const changedCopy = task.estado === 'HECHO'
    ? taskManager.unmarkTaskAsDone(taskId)
    : taskManager.markTaskAsDone(taskId);
  const savedTask = await updateTask(taskId, changedCopy);
  taskManager.replaceTask(savedTask);
  renderTaskList(taskManager.getAllTasks());
}

async function removeTaskById(taskId) {
  await deleteTask(taskId);
  taskManager.removeTask(taskId);
  renderTaskList(taskManager.getAllTasks());
  showToast(SUCCESS_MESSAGES.deleted, 'success');
}

// preventDefault va antes de cualquier await: después de esperar, el navegador ya habría enviado el formulario.
async function handleFormSubmit(event) {
  event.preventDefault();
  if (validateTaskForm() === false) {
    return;
  }
  await runWithSaveGuard(async function () {
    // El mensaje se elige antes de guardar, mientras editingTaskId todavía indica el modo.
    const successMessage = editingTaskId !== null ? SUCCESS_MESSAGES.edited : SUCCESS_MESSAGES.created;
    await saveTaskFromForm();
    renderTaskList(taskManager.getAllTasks());
    form.reset();
    closeTaskModal();
    showToast(successMessage, 'success');
  });
}

async function handleTaskListClick(event) {
  const actionElement = event.target.closest('[data-action]');
  const cardElement = event.target.closest('[data-id]');
  // Un clic fuera de un botón no debe hacer nada.
  if (actionElement === null || cardElement === null) {
    return;
  }

  // dataset siempre devuelve texto; hay que pasarlo a número para comparar con task.id.
  const taskId = Number(cardElement.dataset.id);
  const action = actionElement.dataset.action;

  // Editar solo abre el formulario: no llama a la API, así que no necesita la guarda.
  if (action === 'edit') {
    const taskToEdit = findTaskById(taskId);
    if (taskToEdit === undefined) {
      return;
    }
    openEditModal(taskToEdit);
    return;
  }

  if (action === 'delete') {
    await runWithSaveGuard(function () { return removeTaskById(taskId); });
  } else if (action === 'toggle-done') {
    await runWithSaveGuard(function () { return toggleTaskDone(taskId); });
  }
}

// Escuchar en el formulario cubre todos los campos con un solo listener por evento.
// 'change' hace falta para los select y la fecha, que no siempre disparan 'input'.
function handleFieldEdit(event) {
  clearFieldErrorIfValid(event.target);
}

function handleQuickDateClick(event) {
  const button = event.target.closest('[data-days]');
  if (button === null) {
    return;
  }
  const days = Number(button.dataset.days);
  dateInput.value = toInputDateValue(addDays(new Date(), days));
  // Cambiar value desde código no dispara 'input' ni 'change', así que el error se limpia aquí.
  clearFieldErrorIfValid(dateInput);
}

// Bootstrap enfoca el modal, no su primer campo; se enfoca Nombre para poder escribir de inmediato.
function handleModalShown() {
  nameInput.focus();
}

// El render reemplaza todas las tarjetas, así que el botón Editar se busca de nuevo por data-id.
function findEditButton(taskId) {
  if (taskId === null) {
    return null;
  }
  return taskList.querySelector('[data-id="' + taskId + '"] [data-action="edit"]');
}

function focusAfterModalClosed(editedTaskId) {
  const editButton = findEditButton(editedTaskId);
  if (editButton !== null) {
    editButton.focus();
    return;
  }
  // Respaldo: si el foco se perdió en body, va al botón del encabezado.
  if (document.activeElement === document.body) {
    newTaskButton.focus();
  }
}

// Se quitan los errores. En modo crear se conserva lo escrito; en modo edición se descarta,
// porque ese texto pertenece a otra tarea y no debe aparecer en "Nueva tarea".
// Bootstrap devuelve el foco al botón que abrió el modal, pero esa devolución ocurre después de
// este evento; con setTimeout 0 se espera a que termine para no pelear con él por el foco.
function handleModalHidden() {
  clearAllFieldErrors();
  const editedTaskId = editingTaskId;
  if (editedTaskId !== null) {
    leaveEditMode();
  }
  setTimeout(function () {
    focusAfterModalClosed(editedTaskId);
  }, 0);
}

// Las tareas viven en la base de datos: se piden al abrir la página y recién entonces se pinta la lista.
// "Nueva tarea" queda desactivado hasta que la carga funcione: si se creara una tarea con la lista
// sin cargar, se vería una lista parcial con solo esa tarea.
async function loadInitialTasks() {
  setLoadErrorVisible(false);
  setLoadingVisible(true);
  newTaskButton.disabled = true;
  try {
    await refreshTasksFromApi();
    newTaskButton.disabled = false;
  } catch (error) {
    console.error('No se pudieron cargar las tareas desde la API:', error);
    setLoadErrorVisible(true);
  } finally {
    // Con éxito o con error, el indicador de carga ya no corresponde.
    setLoadingVisible(false);
  }
}

form.addEventListener('submit', handleFormSubmit);
modalElement.addEventListener('shown.bs.modal', handleModalShown);
modalElement.addEventListener('hidden.bs.modal', handleModalHidden);
form.addEventListener('input', handleFieldEdit);
form.addEventListener('change', handleFieldEdit);
quickDateButtons.addEventListener('click', handleQuickDateClick);
taskList.addEventListener('click', handleTaskListClick);
retryLoadButton.addEventListener('click', loadInitialTasks);
document.addEventListener('DOMContentLoaded', loadInitialTasks);
