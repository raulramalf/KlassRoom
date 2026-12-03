package com.klassroom;

import com.jayway.jsonpath.JsonPath;
import com.klassroom.domain.Role;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.ChatService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"klassroom.seed.enabled=false", "klassroom.storage.dir=${java.io.tmpdir}/klassroom-test-uploads"})
@AutoConfigureMockMvc
class ParityFeaturesTest {
    @Autowired MockMvc mvc;
    @Autowired ChatService chat;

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

    private int upload(int courseId, String token, String filename, byte[] bytes) throws Exception {
        String res = mvc.perform(multipart("/api/courses/" + courseId + "/files")
                .file(new MockMultipartFile("file", filename, "application/octet-stream", bytes))
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(res, "$.id");
    }

    @Test
    void filesMessagesSearchMeetingAccountAndImport() throws Exception {
        String[] t = register("Profe Archivos", "pt@test.dev", "TEACHER");
        String[] s1 = register("Alumna Uno", "p1@test.dev", "STUDENT");
        String[] s2 = register("Alumno Dos", "p2@test.dev", "STUDENT");
        String[] out = register("Alumno Ajeno", "po@test.dev", "STUDENT");
        String teacher = t[0], student = s1[0], student2 = s2[0], outsider = out[0];

        String course = json(post("/api/courses"), teacher, "{\"title\":\"Biología\"}");
        int cid = JsonPath.read(course, "$.id");
        String code = JsonPath.read(course, "$.joinCode");
        call(post("/api/courses/join"), student, "{\"joinCode\":\"" + code + "\"}").andExpect(status().isOk());
        call(post("/api/courses/join"), student2, "{\"joinCode\":\"" + code + "\"}").andExpect(status().isOk());

        // ================= ARCHIVOS =================
        // Tipos peligrosos o vacíos se rechazan
        mvc.perform(multipart("/api/courses/" + cid + "/files").file(new MockMultipartFile("file", "x.html", "text/html", "<script>".getBytes()))
            .header("Authorization", "Bearer " + teacher)).andExpect(status().isBadRequest());
        mvc.perform(multipart("/api/courses/" + cid + "/files").file(new MockMultipartFile("file", "v.svg", "image/svg+xml", "<svg/>".getBytes()))
            .header("Authorization", "Bearer " + teacher)).andExpect(status().isBadRequest());
        mvc.perform(multipart("/api/courses/" + cid + "/files").file(new MockMultipartFile("file", "a.pdf", "application/pdf", new byte[0]))
            .header("Authorization", "Bearer " + teacher)).andExpect(status().isBadRequest());
        // Un ajeno al curso no puede subir
        mvc.perform(multipart("/api/courses/" + cid + "/files").file(new MockMultipartFile("file", "a.pdf", "application/pdf", "x".getBytes()))
            .header("Authorization", "Bearer " + outsider)).andExpect(status().isNotFound());

        // El profesor adjunta un PDF a un anuncio; el alumno lo descarga con cabeceras seguras
        int pdf = upload(cid, teacher, "../../apuntes tema 1.pdf", "%PDF-1.4 hola".getBytes());
        call(get("/api/files/" + pdf), student, null).andExpect(status().isNotFound()); // pendiente: solo su dueño
        call(post("/api/courses/" + cid + "/stream"), teacher,
            "{\"type\":\"MATERIAL\",\"title\":\"Apuntes\",\"content\":\"Leed\",\"attachmentIds\":[" + pdf + "]}")
            .andExpect(status().isCreated()).andExpect(jsonPath("$.attachments[0].name").value("apuntes tema 1.pdf"));
        call(get("/api/courses/" + cid + "/stream"), student, null).andExpect(jsonPath("$[0].attachments[0].id").value(pdf));
        var dl = call(get("/api/files/" + pdf), student, null).andExpect(status().isOk())
            .andExpect(header().string("X-Content-Type-Options", "nosniff"))
            .andExpect(content().contentType("application/pdf")).andReturn().getResponse();
        assertThat(dl.getHeader("Content-Disposition")).startsWith("attachment");
        assertThat(dl.getContentAsString()).isEqualTo("%PDF-1.4 hola");
        call(get("/api/files/" + pdf), outsider, null).andExpect(status().isNotFound());
        // No se puede reutilizar un archivo ya enlazado ni uno ajeno
        call(post("/api/courses/" + cid + "/stream"), teacher,
            "{\"type\":\"ANNOUNCEMENT\",\"content\":\"x\",\"attachmentIds\":[" + pdf + "]}").andExpect(status().isBadRequest());

        // Entrega solo con archivo; es privada para el resto de alumnos
        String a = json(post("/api/courses/" + cid + "/assignments"), teacher, "{\"title\":\"Informe\",\"dueDate\":\"2030-01-01T00:00:00Z\"}");
        int aid = JsonPath.read(a, "$.id");
        int work = upload(cid, student, "informe.docx", "docx-bytes".getBytes());
        call(post("/api/assignments/" + aid + "/submissions"), student, "{\"content\":\"\"}").andExpect(status().isBadRequest());
        String sub = json(post("/api/assignments/" + aid + "/submissions"), student, "{\"attachmentIds\":[" + work + "]}");
        int subId = JsonPath.read(sub, "$.id");
        assertThat((Integer) JsonPath.read(sub, "$.attachments[0].id")).isEqualTo(work);
        call(get("/api/files/" + work), student2, null).andExpect(status().isNotFound());
        call(get("/api/files/" + work), teacher, null).andExpect(status().isOk());
        call(get("/api/assignments/" + aid + "/submissions"), teacher, null).andExpect(jsonPath("$[0].attachments[0].name").value("informe.docx"));
        // Reenviar sustituye los archivos
        int work2 = upload(cid, student, "informe-v2.docx", "v2".getBytes());
        call(post("/api/assignments/" + aid + "/submissions"), student, "{\"content\":\"v2\",\"attachmentIds\":[" + work2 + "]}")
            .andExpect(jsonPath("$.attachments.length()").value(1)).andExpect(jsonPath("$.attachments[0].name").value("informe-v2.docx"));
        call(get("/api/files/" + work), teacher, null).andExpect(status().isNotFound());
        call(delete("/api/files/" + work2), student, null).andExpect(status().isForbidden()); // ya entregado

        // ================= MENSAJES PRIVADOS =================
        call(post("/api/dm/" + t[1]), student, "{\"content\":\"Profe, ¿puedo entregar mañana?\"}").andExpect(status().isCreated());
        call(post("/api/dm/" + s2[1]), student, "{\"content\":\"hola\"}").andExpect(status().isForbidden());      // alumno-alumno no
        call(post("/api/dm/" + t[1]), outsider, "{\"content\":\"hola\"}").andExpect(status().isForbidden());      // sin curso compartido
        call(get("/api/dm/unread"), teacher, null).andExpect(jsonPath("$.count").value(1));
        call(get("/api/dm/conversations"), teacher, null)
            .andExpect(jsonPath("$.length()").value(2))
            .andExpect(jsonPath("$[0].user.name").value("Alumna Uno")).andExpect(jsonPath("$[0].unread").value(1));
        call(get("/api/dm/" + s1[1]), teacher, null).andExpect(jsonPath("$[0].content").value("Profe, ¿puedo entregar mañana?"));
        call(get("/api/dm/unread"), teacher, null).andExpect(jsonPath("$.count").value(0));
        call(post("/api/dm/" + s1[1]), teacher, "{\"content\":\"Sí, sin problema\"}").andExpect(status().isCreated());
        call(get("/api/dm/" + t[1]), student, null).andExpect(jsonPath("$.length()").value(2));

        // ================= CHAT: respuestas, edición, borrado y reacciones =================
        UserPrincipal studentP = new UserPrincipal(Long.parseLong(s1[1]), "p1@test.dev", "Alumna Uno", Role.STUDENT);
        UserPrincipal teacherP = new UserPrincipal(Long.parseLong(t[1]), "pt@test.dev", "Profe Archivos", Role.TEACHER);
        var m1 = chat.post((long) cid, studentP, "Primera pregunta", null, null);
        var m2 = chat.post((long) cid, teacherP, "Respuesta", m1.id(), null);
        assertThat(m2.replyTo().preview()).isEqualTo("Primera pregunta");
        call(put("/api/messages/" + m1.id()), teacher, "{\"content\":\"hackeado\"}").andExpect(status().isForbidden());
        call(put("/api/messages/" + m1.id()), student, "{\"content\":\"Primera pregunta (editada)\"}")
            .andExpect(status().isOk()).andExpect(jsonPath("$.editedAt").exists());
        call(post("/api/messages/" + m1.id() + "/reactions"), teacher, "{\"emoji\":\"👍\"}").andExpect(jsonPath("$.reactions[0].userIds.length()").value(1));
        call(post("/api/messages/" + m1.id() + "/reactions"), student, "{\"emoji\":\"👍\"}").andExpect(jsonPath("$.reactions[0].userIds.length()").value(2));
        call(post("/api/messages/" + m1.id() + "/reactions"), teacher, "{\"emoji\":\"👍\"}").andExpect(jsonPath("$.reactions[0].userIds.length()").value(1)); // alternar
        call(post("/api/messages/" + m1.id() + "/reactions"), teacher, "{\"emoji\":\"💩\"}").andExpect(status().isBadRequest());
        call(post("/api/messages/" + m1.id() + "/reactions"), outsider, "{\"emoji\":\"👍\"}").andExpect(status().isNotFound());
        call(delete("/api/messages/" + m2.id()), student, null).andExpect(status().isForbidden());
        call(delete("/api/messages/" + m1.id()), teacher, null).andExpect(status().isOk()).andExpect(jsonPath("$.deleted").value(true)).andExpect(jsonPath("$.content").value(""));
        call(get("/api/courses/" + cid + "/messages"), student, null)
            .andExpect(jsonPath("$[1].replyTo.preview").value("Mensaje eliminado"));

        // ================= BÚSQUEDA =================
        call(get("/api/search?q=biol"), student, null).andExpect(jsonPath("$[?(@.type=='COURSE')].title").value("Biología"));
        call(get("/api/search?q=informe"), student, null).andExpect(jsonPath("$[?(@.type=='ASSIGNMENT')].title").value("Informe"));
        call(get("/api/search?q=apuntes"), student, null).andExpect(jsonPath("$[?(@.type=='POST')]").exists());
        call(get("/api/search").param("q", "alumno dos"), teacher, null).andExpect(jsonPath("$[?(@.type=='PERSON')].link").value("/messages/" + s2[1]));
        call(get("/api/search?q=biol"), outsider, null).andExpect(jsonPath("$").isEmpty());   // solo mis cursos
        call(get("/api/search").param("q", "%%"), student, null).andExpect(status().isOk());              // comodines escapados
        call(get("/api/search?q=a"), student, null).andExpect(status().isBadRequest());

        // ================= REUNIÓN (Google Meet) =================
        call(get("/api/courses/" + cid + "/meeting"), student, null)
            .andExpect(jsonPath("$.url").doesNotExist()).andExpect(jsonPath("$.provider").value("Google Meet"))
            .andExpect(jsonPath("$.createUrl").value("https://meet.google.com/new"));
        call(get("/api/courses/" + cid + "/meeting"), outsider, null).andExpect(status().isNotFound());
        call(post("/api/courses/" + cid + "/meeting/announce"), teacher, null).andExpect(status().isConflict()); // sin enlace guardado
        call(put("/api/courses/" + cid + "/meeting"), student, "{\"url\":\"https://meet.google.com/abc-defg-hij\"}").andExpect(status().isForbidden());
        for (String bad : new String[]{"https://evil.com/abc-defg-hij", "https://meet.google.com.evil.com/abc-defg-hij",
                "http://meet.google.com/abc-defg-hij", "https://usuario@meet.google.com/abc-defg-hij",
                "https://meet.google.com/abc-defg-hij/extra", "https://meet.google.com/ABC-DEFG-HIJ", "javascript:alert(1)", "meet.google.com/abc-defg-hij"}) {
            call(put("/api/courses/" + cid + "/meeting"), teacher, "{\"url\":\"" + bad + "\"}").andExpect(status().isBadRequest());
        }
        call(put("/api/courses/" + cid + "/meeting"), teacher, "{\"url\":\"  https://meet.google.com/abc-defg-hij?authuser=1#x \"}")
            .andExpect(status().isOk()).andExpect(jsonPath("$.url").value("https://meet.google.com/abc-defg-hij")); // normalizado
        call(put("/api/courses/" + cid + "/meeting"), teacher, "{\"url\":\"https://meet.google.com/lookup/abc123XYZ\"}").andExpect(status().isOk());
        call(put("/api/courses/" + cid + "/meeting"), teacher, "{\"url\":\"https://meet.google.com/abc-defg-hij\"}").andExpect(status().isOk());
        call(get("/api/courses/" + cid + "/meeting"), student, null).andExpect(jsonPath("$.url").value("https://meet.google.com/abc-defg-hij"));
        call(post("/api/courses/" + cid + "/meeting/announce"), student, null).andExpect(status().isForbidden());
        call(post("/api/courses/" + cid + "/meeting/announce"), teacher, null).andExpect(status().isNoContent());
        call(get("/api/notifications"), student, null).andExpect(jsonPath("$.items[?(@.title=='Reunión en curso: Biología')]").exists());
        call(delete("/api/courses/" + cid + "/meeting"), teacher, null).andExpect(jsonPath("$.url").doesNotExist());

        // ================= CUENTA =================
        call(put("/api/me"), student, "{\"name\":\"Alumna Renombrada\"}").andExpect(jsonPath("$.user.name").value("Alumna Renombrada")).andExpect(jsonPath("$.token").exists());
        call(put("/api/me/password"), student, "{\"currentPassword\":\"mala\",\"newPassword\":\"nuevaClave123\"}").andExpect(status().isBadRequest());
        call(put("/api/me/password"), student, "{\"currentPassword\":\"password123\",\"newPassword\":\"corta\"}").andExpect(status().isBadRequest());
        call(put("/api/me/password"), student, "{\"currentPassword\":\"password123\",\"newPassword\":\"nuevaClave123\"}").andExpect(status().isNoContent());
        call(post("/api/auth/login"), null, "{\"email\":\"p1@test.dev\",\"password\":\"password123\"}").andExpect(status().isUnauthorized());
        call(post("/api/auth/login"), null, "{\"email\":\"p1@test.dev\",\"password\":\"nuevaClave123\"}").andExpect(status().isOk());

        // ================= IMPORTAR ALUMNOS =================
        call(post("/api/courses/" + cid + "/students/import"), student, "{\"emails\":[\"po@test.dev\"]}").andExpect(status().isForbidden());
        call(post("/api/courses/" + cid + "/students/import"), teacher,
            "{\"emails\":[\"PO@test.dev\",\"p1@test.dev\",\"nadie@test.dev\",\"pt@test.dev\"]}")
            .andExpect(jsonPath("$.enrolled[0]").value("Alumno Ajeno")).andExpect(jsonPath("$.alreadyIn").value(1))
            .andExpect(jsonPath("$.notFound.length()").value(2)); // inexistente y un profesor (no es alumno)
        call(get("/api/courses/" + cid), outsider, null).andExpect(status().isOk());
    }
}
