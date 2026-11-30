// Comunicación con la API REST. Es el único archivo que conoce los nombres en inglés del backend:
// el resto de la app trabaja siempre con el modelo en español.
import { getDatePart } from './dateUtils.js';

// En local (Live Server) se usa el backend de la máquina; desplegado, el de Northflank.
// TODO: reemplazar por la URL pública (https) que asigne Northflank al servicio del backend.
const PRODUCTION_API_BASE = 'https://p01--taskmanager--hdlxpkfybyqg.code.run';

const IS_LOCAL = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const API_BASE = IS_LOCAL ? 'http://localhost:8080' : PRODUCTION_API_BASE;
const API_URL = API_BASE + '/api/tasks';

// Cada par se escribe una sola vez: nombre de la app -> valor de la API.
const STATUS_TO_API = {
  'POR HACER': 'POR_HACER',
  'EN PROCESO': 'EN_PROCESO',
  'REVISIÓN': 'REVISION',
  'HECHO': 'HECHO',
};

const PRIORITY_TO_API = {
  Urgente: 'URGENTE',
  Importante: 'IMPORTANTE',
  Media: 'MEDIA',
  Baja: 'BAJA',
};

// Invierte un objeto (clave <-> valor) para no repetir los pares a mano en el sentido contrario.
function invertMapping(mapping) {
  const inverted = {};
  Object.keys(mapping).forEach(function (key) {
    inverted[mapping[key]] = key;
  });
  return inverted;
}

const STATUS_FROM_API = invertMapping(STATUS_TO_API);
const PRIORITY_FROM_API = invertMapping(PRIORITY_TO_API);

// Tarea de la app (español) -> objeto que espera la API (inglés).
function toApi(task) {
  return {
    id: task.id,
    name: task.nombre,
    description: task.descripcion,
    assignedTo: task.asignadoA,
    // La API guarda solo la fecha (AAAA-MM-DD), sin hora.
    dueDate: getDatePart(task.fechaDeEntrega),
    status: STATUS_TO_API[task.estado],
    priority: PRIORITY_TO_API[task.prioridad],
    // Vacío o undefined se envía como null, que la API acepta porque el campo es opcional.
    previousStatus: STATUS_TO_API[task.estadoAnterior] || null,
  };
}

// Objeto de la API (inglés) -> tarea de la app (español).
function fromApi(dto) {
  return {
    id: dto.id,
    nombre: dto.name,
    descripcion: dto.description,
    asignadoA: dto.assignedTo,
    fechaDeEntrega: dto.dueDate,
    estado: STATUS_FROM_API[dto.status],
    prioridad: PRIORITY_FROM_API[dto.priority],
    estadoAnterior: STATUS_FROM_API[dto.previousStatus] || null,
  };
}

// Error de la API. El resto de la app solo mira status (0 = sin conexión), message y fieldErrors.
export class ApiError extends Error {
  constructor(status, message, fieldErrors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const NETWORK_ERROR_MESSAGE = 'No se pudo conectar con el servidor. Verifica que el backend esté encendido.';

// Nombres de campo de la API (inglés) -> nombres de la app (español).
const FIELD_FROM_API = {
  name: 'nombre',
  description: 'descripcion',
  assignedTo: 'asignadoA',
  dueDate: 'fechaDeEntrega',
  status: 'estado',
  priority: 'prioridad',
};

// Así el resto de la app nunca ve nombres en inglés, tampoco en los errores.
// Un campo desconocido se deja con su nombre original para no perder el mensaje.
function translateFieldErrors(fieldErrors) {
  if (!fieldErrors) {
    return null;
  }
  const translated = {};
  Object.keys(fieldErrors).forEach(function (apiField) {
    translated[FIELD_FROM_API[apiField] || apiField] = fieldErrors[apiField];
  });
  return translated;
}

// Un error puede llegar sin cuerpo JSON (por ejemplo, desde un proxy); en ese caso se devuelve null.
async function readErrorBody(response) {
  try {
    return await response.json();
  } catch (error) {
    return null;
  }
}

// fetch solo lanza error por fallos de red (backend apagado); un 404 o un 400 no lanzan,
// por eso también se revisa response.ok.
async function request(url, options) {
  let response;
  try {
    response = await fetch(url, options);
  } catch (error) {
    throw new ApiError(0, NETWORK_ERROR_MESSAGE, null);
  }
  if (!response.ok) {
    const body = await readErrorBody(response);
    const message = (body && body.message) || 'La API respondió con estado ' + response.status;
    throw new ApiError(response.status, message, translateFieldErrors(body && body.fieldErrors));
  }
  return response;
}

// El header Content-Type solo hace falta cuando se envía un cuerpo (POST y PUT).
function jsonOptions(method, task) {
  return {
    method: method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(toApi(task)),
  };
}

export async function getTasks() {
  const response = await request(API_URL);
  const data = await response.json();
  return data.map(fromApi);
}

export async function createTask(task) {
  const response = await request(API_URL, jsonOptions('POST', task));
  return fromApi(await response.json());
}

export async function updateTask(id, task) {
  const response = await request(API_URL + '/' + id, jsonOptions('PUT', task));
  return fromApi(await response.json());
}

// DELETE responde 204 sin cuerpo: no se llama a response.json().
export async function deleteTask(id) {
  await request(API_URL + '/' + id, { method: 'DELETE' });
}
