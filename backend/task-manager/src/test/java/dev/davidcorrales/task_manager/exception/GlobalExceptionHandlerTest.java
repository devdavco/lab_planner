package dev.davidcorrales.task_manager.exception;

import dev.davidcorrales.task_manager.controller.TaskController;
import dev.davidcorrales.task_manager.service.TaskService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Prueba solo la capa web: el servicio es un mock, así que no necesita MySQL.
@WebMvcTest(TaskController.class)
class GlobalExceptionHandlerTest {

    private static final String VALID_BODY = """
            {"name":"Preparar informe","description":"Resumir los resultados del sprint",
             "assignedTo":"María","dueDate":"2025-10-14","status":"POR_HACER","priority":"MEDIA"}
            """;

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private TaskService taskService;

    @Test
    void postConCuerpoVacioDevuelve400ConErroresPorCampo() throws Exception {
        mockMvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Hay campos con errores"))
                .andExpect(jsonPath("$.fieldErrors.name").value("El nombre es obligatorio"))
                .andExpect(jsonPath("$.fieldErrors.description").value("La descripción es obligatoria"))
                .andExpect(jsonPath("$.fieldErrors.assignedTo").value("El responsable es obligatorio"))
                .andExpect(jsonPath("$.fieldErrors.dueDate").value("La fecha límite es obligatoria"))
                .andExpect(jsonPath("$.fieldErrors.status").value("El estado es obligatorio"))
                .andExpect(jsonPath("$.fieldErrors.priority").value("La prioridad es obligatoria"));
    }

    @Test
    void postConNombreMuyLargoDevuelveElMensajeDeSize() throws Exception {
        String longName = "a".repeat(256);
        String body = VALID_BODY.replace("Preparar informe", longName);
        mockMvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.name").value("El nombre no puede superar 255 caracteres"));
    }

    @Test
    void postConEstadoInvalidoDevuelve400() throws Exception {
        String body = VALID_BODY.replace("POR_HACER", "XYZ");
        mockMvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El cuerpo de la petición no es válido"));
    }

    @Test
    void postConJsonMalFormadoDevuelve400() throws Exception {
        mockMvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON).content("{\"name\":"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El cuerpo de la petición no es válido"));
    }

    // Un id no numérico en cualquier ruta /{id} (GET, PUT o DELETE) devuelve 400
    @Test
    void deleteConIdNoNumericoDevuelve400() throws Exception {
        mockMvc.perform(delete("/api/tasks/abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El id debe ser un número"));
    }

    @Test
    void putConIdNoNumericoDevuelve400() throws Exception {
        mockMvc.perform(put("/api/tasks/abc").contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El id debe ser un número"));
    }

    @Test
    void getConIdNoNumericoDevuelve400() throws Exception {
        mockMvc.perform(get("/api/tasks/abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El id debe ser un número"));
    }

    @Test
    void getDeIdInexistenteDevuelve404() throws Exception {
        when(taskService.findById(99)).thenThrow(new TaskNotFoundException(99));
        mockMvc.perform(get("/api/tasks/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("No existe una tarea con id 99"));
    }

    @Test
    void putDeIdInexistenteDevuelve404() throws Exception {
        when(taskService.update(org.mockito.ArgumentMatchers.eq(99), org.mockito.ArgumentMatchers.any()))
                .thenThrow(new TaskNotFoundException(99));
        mockMvc.perform(put("/api/tasks/99").contentType(MediaType.APPLICATION_JSON).content(VALID_BODY))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("No existe una tarea con id 99"));
    }

    @Test
    void deleteDeIdInexistenteDevuelve404() throws Exception {
        doThrow(new TaskNotFoundException(99)).when(taskService).delete(99);
        mockMvc.perform(delete("/api/tasks/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("No existe una tarea con id 99"));
    }

    // Si la respuesta de error no llevara las cabeceras CORS, el navegador la vería como un fallo de red
    @Test
    void laRespuestaDeErrorIncluyeCabecerasCors() throws Exception {
        doThrow(new TaskNotFoundException(99)).when(taskService).delete(99);
        mockMvc.perform(delete("/api/tasks/99").header("Origin", "http://localhost:5500"))
                .andExpect(status().isNotFound())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5500"));
    }

    @Test
    void errorInesperadoDevuelve500SinDetallesInternos() throws Exception {
        when(taskService.findAll()).thenThrow(new RuntimeException("detalle secreto de la base de datos"));
        mockMvc.perform(get("/api/tasks"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.message").value("Error interno del servidor"))
                .andExpect(content().string(not(containsString("secreto"))));
    }

    // Una URL que no existe debe seguir siendo 404, no convertirse en 500
    @Test
    void urlInexistenteConservaElEstado404() throws Exception {
        mockMvc.perform(get("/api/tasksx"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void metodoNoPermitidoConservaElEstado405() throws Exception {
        mockMvc.perform(delete("/api/tasks"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.status").value(405));
    }
}
