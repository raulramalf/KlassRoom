package com.klassroom;

import com.jayway.jsonpath.JsonPath;
import com.klassroom.domain.Role;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.ChatService;
import com.klassroom.web.ApiException;
import com.klassroom.web.dto.Dtos.ChatMessageDto;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.Base64;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Imágenes y archivos en los mensajes del chat del curso. */
@SpringBootTest(properties = "klassroom.seed.enabled=false")
@AutoConfigureMockMvc
class ChatAttachmentsTest {
    @Autowired MockMvc mvc;
    @Autowired ChatService chat;

    private static final byte[] PNG = Base64.getDecoder().decode(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==");

    private ResultActions call(MockHttpServletRequestBuilder b, String token, String body) throws Exception {
        if (token != null) b.header("Authorization", "Bearer " + token);
        if (body != null) b.contentType(MediaType.APPLICATION_JSON).content(body);
        return mvc.perform(b);
    }
    private String json(MockHttpServletRequestBuilder b, String token, String body) throws Exception {
        return call(b, token, body).andReturn().getResponse().getContentAsString();
    }
    private record Who(String token, UserPrincipal p) {}
    private Who register(String name, String email, Role role) throws Exception {
        String res = json(post("/api/auth/register"), null, "{\"name\":\"%s\",\"email\":\"%s\",\"password\":\"password123\",\"role\":\"%s\"}".formatted(name, email, role));
        return new Who(JsonPath.read(res, "$.token"), new UserPrincipal(((Number) JsonPath.read(res, "$.user.id")).longValue(), email, name, role));
    }
    private long upload(Who who, long courseId, String filename, String type, byte[] bytes) throws Exception {
        String res = mvc.perform(multipart("/api/courses/" + courseId + "/files").file(new MockMultipartFile("file", filename, type, bytes))
            .header("Authorization", "Bearer " + who.token())).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(res, "$.id")).longValue();
    }

    @Test
    void messagesCarryImagesAndFilesWithPermissions() throws Exception {
        Who teacher = register("Profe Chat", "ca-t@test.dev", Role.TEACHER);
        Who student = register("Alumna Chat", "ca-s@test.dev", Role.STUDENT);
        Who other = register("Otra Alumna", "ca-s2@test.dev", Role.STUDENT);
        Who outsider = register("Fuera Chat", "ca-o@test.dev", Role.STUDENT);
        String course = json(post("/api/courses"), teacher.token(), "{\"title\":\"Chat con imágenes\"}");
        long cid = ((Number) JsonPath.read(course, "$.id")).longValue();
        String code = JsonPath.read(course, "$.joinCode");
        call(post("/api/courses/join"), student.token(), "{\"joinCode\":\"" + code + "\"}");
        call(post("/api/courses/join"), other.token(), "{\"joinCode\":\"" + code + "\"}");

        // Un mensaje solo con imagen (sin texto) es válido; el vacío no
        long img = upload(student, cid, "pizarra.png", "image/png", PNG);
        long pdf = upload(student, cid, "guia.pdf", "application/pdf", "%PDF-1.4 guia".getBytes());
        ChatMessageDto m = chat.post(cid, student.p(), "", null, List.of(img, pdf));
        assertEquals("", m.content());
        assertEquals(2, m.attachments().size());
        assertEquals("pizarra.png", m.attachments().get(0).name());
        assertThrows(ApiException.class, () -> chat.post(cid, student.p(), "  ", null, List.of()));

        // El historial trae los adjuntos; los miembros pueden descargarlos y un ajeno no
        call(get("/api/courses/" + cid + "/messages"), teacher.token(), null).andExpect(status().isOk())
            .andExpect(jsonPath("$[0].attachments.length()").value(2)).andExpect(jsonPath("$[0].attachments[0].contentType").value("image/png"));
        call(get("/api/files/" + img), other.token(), null).andExpect(status().isOk()).andExpect(content().contentType("image/png"));
        call(get("/api/files/" + img), teacher.token(), null).andExpect(status().isOk());
        call(get("/api/files/" + img), outsider.token(), null).andExpect(status().isNotFound());

        // No se puede adjuntar el archivo pendiente de otra persona, ni uno ya usado, ni más de 4, ni de otro curso
        long theirs = upload(other, cid, "suyo.png", "image/png", PNG);
        assertThrows(ApiException.class, () -> chat.post(cid, student.p(), "robo", null, List.of(theirs)));
        assertThrows(ApiException.class, () -> chat.post(cid, student.p(), "reuso", null, List.of(img)));
        long a = upload(student, cid, "1.png", "image/png", PNG), b = upload(student, cid, "2.png", "image/png", PNG), c = upload(student, cid, "3.png", "image/png", PNG),
            d = upload(student, cid, "4.png", "image/png", PNG), e = upload(student, cid, "5.png", "image/png", PNG);
        assertThrows(ApiException.class, () -> chat.post(cid, student.p(), "muchas", null, List.of(a, b, c, d, e)));
        assertEquals(4, chat.post(cid, student.p(), "cuatro", null, List.of(a, b, c, d)).attachments().size());

        // Un archivo de la biblioteca (ya "enlazado") tampoco se puede reutilizar en el chat
        String lib = mvc.perform(multipart("/api/courses/" + cid + "/library").file(new MockMultipartFile("file", "lib.pdf", "application/pdf", "%PDF-1.4".getBytes()))
            .header("Authorization", "Bearer " + teacher.token())).andReturn().getResponse().getContentAsString();
        long libId = ((Number) JsonPath.read(lib, "$.id")).longValue();
        assertThrows(ApiException.class, () -> chat.post(cid, teacher.p(), "x", null, List.of(libId)));

        // Borrar el mensaje elimina también sus archivos
        chat.delete(m.id(), student.p());
        call(get("/api/files/" + img), teacher.token(), null).andExpect(status().isNotFound());
        call(get("/api/courses/" + cid + "/messages"), teacher.token(), null).andExpect(jsonPath("$[0].deleted").value(true)).andExpect(jsonPath("$[0].attachments.length()").value(0));
    }
}
