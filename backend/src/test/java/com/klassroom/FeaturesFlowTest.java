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

import java.time.LocalDate;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "klassroom.seed.enabled=false")
@AutoConfigureMockMvc
class FeaturesFlowTest {
    @Autowired MockMvc mvc;

    private ResultActions call(MockHttpServletRequestBuilder b, String token, String body) throws Exception {
        if (token != null) b.header("Authorization", "Bearer " + token);
        if (body != null) b.contentType(MediaType.APPLICATION_JSON).content(body);
        return mvc.perform(b);
    }

    private String json(MockHttpServletRequestBuilder b, String token, String body) throws Exception {
        return call(b, token, body).andReturn().getResponse().getContentAsString();
    }

    private String[] register(String name, String email, String role) throws Exception {
        String res = json(post("/api/auth/register"), null,
            "{\"name\":\"%s\",\"email\":\"%s\",\"password\":\"password123\",\"role\":\"%s\"}".formatted(name, email, role));
        return new String[]{JsonPath.read(res, "$.token"), String.valueOf((Integer) JsonPath.read(res, "$.user.id"))};
    }

    @Test
    void streamAttendanceGradesCalendarAndNotifications() throws Exception {
        String teacher = register("Profe", "ft@test.dev", "TEACHER")[0];
        String[] st = register("Alumno Uno", "f1@test.dev", "STUDENT");
        String student = st[0];
        long studentId = Long.parseLong(st[1]);
        String outsider = register("Fuera", "fo@test.dev", "STUDENT")[0];

        String course = json(post("/api/courses"), teacher, "{\"title\":\"Hist\",\"color\":\"#4A6D8C\",\"section\":\"3ºA\"}");
        int cid = JsonPath.read(course, "$.id");
        String code = JsonPath.read(course, "$.joinCode");
        call(post("/api/courses/join"), student, "{\"joinCode\":\"" + code + "\"}").andExpect(status().isOk());
        call(get("/api/courses/" + cid), student, null).andExpect(jsonPath("$.color").value("#4A6D8C")).andExpect(jsonPath("$.section").value("3ºA"));
        call(post("/api/courses"), teacher, "{\"title\":\"Mal\",\"color\":\"rojo\"}").andExpect(status().isBadRequest());

        // ---- Tablón ----
        call(post("/api/courses/" + cid + "/stream"), student, "{\"type\":\"ANNOUNCEMENT\",\"content\":\"hola\"}").andExpect(status().isForbidden());
        call(post("/api/courses/" + cid + "/stream"), teacher,
            "{\"type\":\"MATERIAL\",\"content\":\"x\",\"linkUrl\":\"javascript:alert(1)\"}").andExpect(status().isBadRequest());
        String post = json(post("/api/courses/" + cid + "/stream"), teacher,
            "{\"type\":\"MATERIAL\",\"title\":\"Apuntes\",\"content\":\"Leed esto\",\"linkUrl\":\"https://example.com/a\"}");
        int postId = JsonPath.read(post, "$.id");
        call(post("/api/posts/" + postId + "/comments"), student, "{\"content\":\"gracias\"}").andExpect(status().isCreated());
        call(post("/api/posts/" + postId + "/comments"), outsider, "{\"content\":\"intruso\"}").andExpect(status().isNotFound());
        call(get("/api/courses/" + cid + "/stream"), student, null)
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].comments[0].content").value("gracias"))
            .andExpect(jsonPath("$[0].linkUrl").value("https://example.com/a"));
        call(get("/api/courses/" + cid + "/stream"), outsider, null).andExpect(status().isNotFound());

        // ---- Personas ----
        call(get("/api/courses/" + cid + "/people"), student, null)
            .andExpect(jsonPath("$.teacher.name").value("Profe"))
            .andExpect(jsonPath("$.students[0].name").value("Alumno Uno"));

        // ---- Notificaciones: el alumno recibió el material; el profesor, el comentario ----
        call(get("/api/notifications"), student, null)
            .andExpect(jsonPath("$.unread").value(1))
            .andExpect(jsonPath("$.items[0].title").value("Nuevo material en Hist"));
        call(get("/api/notifications"), teacher, null).andExpect(jsonPath("$.unread").value(1));
        call(post("/api/notifications/read-all"), student, null).andExpect(status().isNoContent());
        call(get("/api/notifications"), student, null).andExpect(jsonPath("$.unread").value(0));

        // ---- Asistencia ----
        String today = LocalDate.now().toString();
        String att = "{\"date\":\"" + today + "\",\"entries\":[{\"studentId\":" + studentId + ",\"status\":\"ABSENT\",\"note\":\"gripe\"}]}";
        call(put("/api/courses/" + cid + "/attendance"), student, att).andExpect(status().isForbidden());
        call(put("/api/courses/" + cid + "/attendance"), teacher,
            "{\"date\":\"2999-01-01\",\"entries\":[{\"studentId\":" + studentId + ",\"status\":\"ABSENT\"}]}").andExpect(status().isBadRequest());
        call(put("/api/courses/" + cid + "/attendance"), teacher, att)
            .andExpect(status().isOk()).andExpect(jsonPath("$.rows[0].status").value("ABSENT"));
        call(put("/api/courses/" + cid + "/attendance"), teacher, att.replace("ABSENT", "EXCUSED")).andExpect(status().isOk()); // upsert
        call(get("/api/courses/" + cid + "/attendance/summary"), teacher, null)
            .andExpect(jsonPath("$[0].excused").value(1)).andExpect(jsonPath("$[0].absent").value(0))
            .andExpect(jsonPath("$[0].attendancePercent").value(100));
        call(get("/api/courses/" + cid + "/my-attendance"), student, null)
            .andExpect(jsonPath("$.sessions").value(1)).andExpect(jsonPath("$.items[0].note").value("gripe"));
        call(get("/api/courses/" + cid + "/my-attendance"), teacher, null).andExpect(status().isForbidden());
        call(get("/api/notifications"), student, null).andExpect(jsonPath("$.items[?(@.title=='Falta registrada en Hist')]").exists());

        // ---- Tareas, pendientes y calificaciones ----
        String a = json(post("/api/courses/" + cid + "/assignments"), teacher,
            "{\"title\":\"Ensayo\",\"dueDate\":\"2030-01-01T00:00:00Z\",\"maxPoints\":50}");
        int aid = JsonPath.read(a, "$.id");
        call(get("/api/todo"), student, null)
            .andExpect(jsonPath("$[0].kind").value("SUBMIT")).andExpect(jsonPath("$[0].title").value("Ensayo"));
        String sub = json(post("/api/assignments/" + aid + "/submissions"), student, "{\"content\":\"texto\"}");
        call(get("/api/todo"), student, null).andExpect(jsonPath("$").isEmpty());
        call(get("/api/todo"), teacher, null)
            .andExpect(jsonPath("$[0].kind").value("GRADE")).andExpect(jsonPath("$[0].pendingCount").value(1));
        call(get("/api/courses/" + cid + "/gradebook"), student, null).andExpect(status().isForbidden());
        call(get("/api/courses/" + cid + "/gradebook"), teacher, null)
            .andExpect(jsonPath("$.rows[0].cells[0].status").value("SUBMITTED"));
        call(put("/api/submissions/" + (Integer) JsonPath.read(sub, "$.id") + "/grade"), teacher, "{\"grade\":40,\"feedback\":\"bien\"}")
            .andExpect(status().isOk());
        call(get("/api/courses/" + cid + "/gradebook"), teacher, null)
            .andExpect(jsonPath("$.rows[0].averagePercent").value(80)).andExpect(jsonPath("$.classAveragePercent").value(80));
        call(get("/api/courses/" + cid + "/my-grades"), student, null)
            .andExpect(jsonPath("$.averagePercent").value(80)).andExpect(jsonPath("$.items[0].feedback").value("bien"));
        call(get("/api/notifications"), student, null)
            .andExpect(jsonPath("$.items[?(@.title=='Tarea calificada: Ensayo')]").exists());

        // ---- Resumen por curso (inicio) ----
        call(get("/api/overview"), teacher, null)
            .andExpect(jsonPath("$[0].students").value(1)).andExpect(jsonPath("$[0].averagePercent").value(80))
            .andExpect(jsonPath("$[0].toGrade").value(0)).andExpect(jsonPath("$[0].attendancePercent").value(100));
        call(get("/api/overview"), student, null)
            .andExpect(jsonPath("$[0].averagePercent").value(80)).andExpect(jsonPath("$[0].pending").value(0))
            .andExpect(jsonPath("$[0].attendancePercent").value(100)).andExpect(jsonPath("$[0].title").value("Hist"));

        // ---- Calendario ----
        call(post("/api/courses/" + cid + "/events"), student,
            "{\"title\":\"x\",\"startsAt\":\"2029-06-01T10:00:00Z\",\"kind\":\"EXAM\"}").andExpect(status().isForbidden());
        call(post("/api/courses/" + cid + "/events"), teacher,
            "{\"title\":\"Examen final\",\"startsAt\":\"2029-06-01T10:00:00Z\",\"kind\":\"EXAM\"}").andExpect(status().isCreated());
        call(get("/api/calendar?from=2029-05-01T00:00:00Z&to=2029-07-01T00:00:00Z"), student, null)
            .andExpect(jsonPath("$[0].title").value("Examen final")).andExpect(jsonPath("$[0].source").value("EVENT"))
            .andExpect(jsonPath("$[0].courseColor").value("#4A6D8C"));
        call(get("/api/calendar?from=2029-07-01T00:00:00Z&to=2029-05-01T00:00:00Z"), student, null).andExpect(status().isBadRequest());

        // ---- Archivar y abandonar ----
        call(post("/api/courses/" + cid + "/archive?value=true"), teacher, null).andExpect(status().isOk());
        call(get("/api/courses"), teacher, null).andExpect(jsonPath("$").isEmpty());
        call(get("/api/courses?archived=true"), teacher, null).andExpect(jsonPath("$[0].archived").value(true));
        call(post("/api/courses/" + cid + "/archive?value=false"), teacher, null).andExpect(status().isOk());
        call(delete("/api/courses/" + cid + "/membership"), student, null).andExpect(status().isNoContent());
        call(get("/api/courses/" + cid), student, null).andExpect(status().isNotFound());
    }
}
