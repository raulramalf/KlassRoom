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

/** Rúbrica de criterios, calificación por criterio y entregas tardías. */
@SpringBootTest(properties = "klassroom.seed.enabled=false")
@AutoConfigureMockMvc
class RubricTest {
    @Autowired MockMvc mvc;

    private ResultActions call(MockHttpServletRequestBuilder b, String token, String body) throws Exception {
        if (token != null) b.header("Authorization", "Bearer " + token);
        if (body != null) b.contentType(MediaType.APPLICATION_JSON).content(body);
        return mvc.perform(b);
    }
    private String json(MockHttpServletRequestBuilder b, String token, String body) throws Exception { return call(b, token, body).andReturn().getResponse().getContentAsString(); }
    private String register(String name, String email, String role) throws Exception {
        return JsonPath.read(json(post("/api/auth/register"), null, "{\"name\":\"%s\",\"email\":\"%s\",\"password\":\"password123\",\"role\":\"%s\"}".formatted(name, email, role)), "$.token");
    }

    @Test
    void rubricDefinesThePointsAndGradesAreTheSumOfTheCriteria() throws Exception {
        String teacher = register("Profe Rúbrica", "rub-t@test.dev", "TEACHER");
        String student = register("Alumno Rúbrica", "rub-s@test.dev", "STUDENT");
        String course = json(post("/api/courses"), teacher, "{\"title\":\"Rúbrica\"}");
        String cid = JsonPath.read(course, "$.id").toString();
        call(post("/api/courses/join"), student, "{\"joinCode\":\"%s\"}".formatted((String) JsonPath.read(course, "$.joinCode"))).andExpect(status().is2xxSuccessful());
        String due = "\"dueDate\":\"2090-01-01T00:00:00Z\"";

        // Los puntos de la tarea deben coincidir con la suma de los criterios.
        call(post("/api/courses/" + cid + "/assignments"), teacher,
            "{\"title\":\"X\"," + due + ",\"maxPoints\":12,\"rubric\":[{\"title\":\"Contenido\",\"points\":6},{\"title\":\"Claridad\",\"points\":4}]}").andExpect(status().isBadRequest());
        String a = json(post("/api/courses/" + cid + "/assignments"), teacher,
            "{\"title\":\"Ensayo\"," + due + ",\"rubric\":[{\"title\":\"Contenido\",\"points\":6},{\"title\":\"Claridad\",\"points\":4}]}");
        String aid = JsonPath.read(a, "$.id").toString();
        call(get("/api/courses/" + cid + "/assignments"), student, null).andExpect(jsonPath("$[0].maxPoints").value(10))
            .andExpect(jsonPath("$[0].rubric.length()").value(2)).andExpect(jsonPath("$[0].rubric[0].title").value("Contenido")).andExpect(jsonPath("$[0].allowLate").value(true));

        String sid = JsonPath.read(json(post("/api/assignments/" + aid + "/submissions"), student, "{\"content\":\"mi ensayo\"}"), "$.id").toString();
        call(put("/api/submissions/" + sid + "/grade"), student, "{\"rubricScores\":[6,4]}").andExpect(status().isForbidden());
        call(put("/api/submissions/" + sid + "/grade"), teacher, "{\"rubricScores\":[7,1]}").andExpect(status().isBadRequest());   // supera el criterio
        call(put("/api/submissions/" + sid + "/grade"), teacher, "{\"rubricScores\":[5]}").andExpect(status().isBadRequest());     // falta un criterio
        call(put("/api/submissions/" + sid + "/grade"), teacher, "{\"rubricScores\":[5,4],\"feedback\":\"bien\"}").andExpect(status().isOk())
            .andExpect(jsonPath("$.grade").value(9)).andExpect(jsonPath("$.rubricScores[0]").value(5)).andExpect(jsonPath("$.rubricScores[1]").value(4));
        call(get("/api/courses/" + cid + "/assignments"), student, null).andExpect(jsonPath("$[0].submission.grade").value(9)).andExpect(jsonPath("$[0].submission.rubricScores.length()").value(2));
        // Sin rúbrica sigue funcionando la nota directa, y sin nota ni puntuaciones se rechaza.
        String plain = JsonPath.read(json(post("/api/courses/" + cid + "/assignments"), teacher, "{\"title\":\"Simple\"," + due + ",\"maxPoints\":10}"), "$.id").toString();
        String psid = JsonPath.read(json(post("/api/assignments/" + plain + "/submissions"), student, "{\"content\":\"hecho\"}"), "$.id").toString();
        call(put("/api/submissions/" + psid + "/grade"), teacher, "{}").andExpect(status().isBadRequest());
        call(put("/api/submissions/" + psid + "/grade"), teacher, "{\"grade\":8}").andExpect(status().isOk()).andExpect(jsonPath("$.grade").value(8));
    }

    @Test
    void lateSubmissionsFollowTheAssignmentSetting() throws Exception {
        String teacher = register("Profe Plazo", "late-t@test.dev", "TEACHER");
        String student = register("Alumno Plazo", "late-s@test.dev", "STUDENT");
        String course = json(post("/api/courses"), teacher, "{\"title\":\"Plazo\"}");
        String cid = JsonPath.read(course, "$.id").toString();
        call(post("/api/courses/join"), student, "{\"joinCode\":\"%s\"}".formatted((String) JsonPath.read(course, "$.joinCode"))).andExpect(status().is2xxSuccessful());
        String past = "\"dueDate\":\"2020-01-01T00:00:00Z\"";
        String strict = JsonPath.read(json(post("/api/courses/" + cid + "/assignments"), teacher, "{\"title\":\"Estricta\"," + past + ",\"allowLate\":false}"), "$.id").toString();
        String lenient = JsonPath.read(json(post("/api/courses/" + cid + "/assignments"), teacher, "{\"title\":\"Flexible\"," + past + "}"), "$.id").toString();
        call(post("/api/assignments/" + strict + "/submissions"), student, "{\"content\":\"tarde\"}").andExpect(status().isConflict());
        call(post("/api/assignments/" + lenient + "/submissions"), student, "{\"content\":\"tarde pero admitida\"}").andExpect(status().is2xxSuccessful());
    }
}
