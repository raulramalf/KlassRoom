package com.klassroom;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "klassroom.seed.enabled=false")
@AutoConfigureMockMvc
class ApiFlowTest {
    @Autowired MockMvc mvc;

    private String json(MockHttpServletRequestBuilder b, String token, String body) throws Exception {
        return call(b, token, body).andReturn().getResponse().getContentAsString();
    }

    private ResultActions call(MockHttpServletRequestBuilder b, String token, String body) throws Exception {
        if (token != null) b.header("Authorization", "Bearer " + token);
        if (body != null) b.contentType(MediaType.APPLICATION_JSON).content(body);
        return mvc.perform(b);
    }

    private String register(String name, String email, String role) throws Exception {
        String res = json(post("/api/auth/register"), null,
            "{\"name\":\"%s\",\"email\":\"%s\",\"password\":\"password123\",\"role\":\"%s\"}".formatted(name, email, role));
        return JsonPath.read(res, "$.token");
    }

    @Test
    void fullTeachingFlow() throws Exception {
        String teacher = register("Profe", "t@test.dev", "TEACHER");
        String student = register("Alumno", "s@test.dev", "STUDENT");
        String outsider = register("Otro", "o@test.dev", "STUDENT");

        // Sin token → 401
        call(get("/api/courses"), null, null).andExpect(status().isUnauthorized());

        // Alumno no puede crear cursos
        call(post("/api/courses"), student, "{\"title\":\"X\"}").andExpect(status().isForbidden());

        // Profesor crea curso y el alumno se une
        String course = json(post("/api/courses"), teacher, "{\"title\":\"Mates\",\"description\":\"d\"}");
        int courseId = JsonPath.read(course, "$.id");
        String code = JsonPath.read(course, "$.joinCode");
        call(post("/api/courses/join"), student, "{\"joinCode\":\"" + code + "\"}").andExpect(status().isOk());
        // El alumno no ve el código; un no matriculado no ve el curso
        call(get("/api/courses/" + courseId), student, null).andExpect(status().isOk()).andExpect(jsonPath("$.joinCode").doesNotExist());
        call(get("/api/courses/" + courseId), outsider, null).andExpect(status().isNotFound());

        // Ruta con dos competencias, una tarea en cada una
        String c1 = json(post("/api/courses/" + courseId + "/competencies"), teacher, "{\"title\":\"C1\",\"masteryThreshold\":70}");
        String c2 = json(post("/api/courses/" + courseId + "/competencies"), teacher, "{\"title\":\"C2\"}");
        int c1Id = JsonPath.read(c1, "$.id");
        int c2Id = JsonPath.read(c2, "$.id");
        String due = "\"dueDate\":\"2030-01-01T00:00:00Z\"";
        String a1 = json(post("/api/courses/" + courseId + "/assignments"), teacher,
            "{\"title\":\"T1\"," + due + ",\"maxPoints\":100,\"competencyId\":" + c1Id + "}");
        String a2 = json(post("/api/courses/" + courseId + "/assignments"), teacher,
            "{\"title\":\"T2\"," + due + ",\"maxPoints\":100,\"competencyId\":" + c2Id + "}");
        int a1Id = JsonPath.read(a1, "$.id");
        int a2Id = JsonPath.read(a2, "$.id");

        // La tarea de la competencia 2 está bloqueada
        call(get("/api/courses/" + courseId + "/assignments"), student, null)
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[?(@.id==" + a2Id + ")].locked").value(true))
            .andExpect(jsonPath("$[?(@.id==" + a1Id + ")].locked").value(false));
        call(post("/api/assignments/" + a2Id + "/submissions"), student, "{\"content\":\"hola\"}")
            .andExpect(status().isForbidden());

        // Entrega y corrección de la tarea 1
        String sub = json(post("/api/assignments/" + a1Id + "/submissions"), student, "{\"content\":\"mi solución\"}");
        int subId = JsonPath.read(sub, "$.id");
        call(put("/api/submissions/" + subId + "/grade"), student, "{\"grade\":100}").andExpect(status().isForbidden());
        call(put("/api/submissions/" + subId + "/grade"), teacher, "{\"grade\":101}").andExpect(status().isBadRequest());
        call(put("/api/submissions/" + subId + "/grade"), teacher, "{\"grade\":90,\"feedback\":\"bien\"}").andExpect(status().isOk());

        // Dominada C1 → C2 se desbloquea
        call(get("/api/courses/" + courseId + "/path"), student, null)
            .andExpect(jsonPath("$[0].status").value("MASTERED"))
            .andExpect(jsonPath("$[0].scorePercent").value(90))
            .andExpect(jsonPath("$[1].status").value("UNLOCKED"));
        call(post("/api/assignments/" + a2Id + "/submissions"), student, "{\"content\":\"ya puedo\"}")
            .andExpect(status().isOk());
        // Una entrega calificada no se puede modificar
        call(post("/api/assignments/" + a1Id + "/submissions"), student, "{\"content\":\"cambio\"}")
            .andExpect(status().isConflict());

        // Analítica: solo el profesor
        call(get("/api/courses/" + courseId + "/analytics/risk"), student, null).andExpect(status().isForbidden());
        call(get("/api/courses/" + courseId + "/analytics/risk"), teacher, null)
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].studentName").value("Alumno"));
    }

    @Test
    void duplicateEmailAndBadLoginAreRejected() throws Exception {
        register("A", "dup@test.dev", "STUDENT");
        call(post("/api/auth/register"), null,
            "{\"name\":\"B\",\"email\":\"DUP@test.dev\",\"password\":\"password123\",\"role\":\"STUDENT\"}")
            .andExpect(status().isConflict());
        call(post("/api/auth/login"), null, "{\"email\":\"dup@test.dev\",\"password\":\"mala\"}")
            .andExpect(status().isUnauthorized());
        call(post("/api/auth/register"), null,
            "{\"name\":\"B\",\"email\":\"x\",\"password\":\"1\",\"role\":\"STUDENT\"}")
            .andExpect(status().isBadRequest());
    }
}
