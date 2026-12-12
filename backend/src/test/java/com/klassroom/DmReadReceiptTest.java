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

/** Confirmación de lectura de los mensajes directos: solo se marca cuando el destinatario abre la conversación. */
@SpringBootTest(properties = "klassroom.seed.enabled=false")
@AutoConfigureMockMvc
class DmReadReceiptTest {
    @Autowired MockMvc mvc;

    private ResultActions call(MockHttpServletRequestBuilder b, String token, String body) throws Exception {
        if (token != null) b.header("Authorization", "Bearer " + token);
        if (body != null) b.contentType(MediaType.APPLICATION_JSON).content(body);
        return mvc.perform(b);
    }
    private String json(MockHttpServletRequestBuilder b, String token, String body) throws Exception { return call(b, token, body).andReturn().getResponse().getContentAsString(); }
    private String[] register(String name, String email, String role) throws Exception {
        String res = json(post("/api/auth/register"), null, "{\"name\":\"%s\",\"email\":\"%s\",\"password\":\"password123\",\"role\":\"%s\"}".formatted(name, email, role));
        return new String[]{JsonPath.read(res, "$.token"), String.valueOf((Integer) JsonPath.read(res, "$.user.id"))};
    }

    @Test
    void messageIsSeenOnlyAfterTheRecipientOpensTheThread() throws Exception {
        String[] teacher = register("Profe Visto", "dmr-t@test.dev", "TEACHER");
        String[] student = register("Alumna Visto", "dmr-s@test.dev", "STUDENT");
        String course = json(post("/api/courses"), teacher[0], "{\"title\":\"Visto\"}");
        call(post("/api/courses/join"), student[0], "{\"joinCode\":\"%s\"}".formatted((String) JsonPath.read(course, "$.joinCode"))).andExpect(status().is2xxSuccessful());

        call(post("/api/dm/" + student[1]), teacher[0], "{\"content\":\"¿Has visto la tarea?\"}").andExpect(status().isCreated()).andExpect(jsonPath("$.readAt").doesNotExist());
        // El propio remitente que revisa la conversación no la marca como leída.
        call(get("/api/dm/" + student[1]), teacher[0], null).andExpect(status().isOk()).andExpect(jsonPath("$[0].readAt").doesNotExist());
        // La alumna la abre: el mensaje llega ya marcado como leído, y el profesor lo ve así.
        call(get("/api/dm/" + teacher[1]), student[0], null).andExpect(status().isOk()).andExpect(jsonPath("$[0].readAt").exists());
        call(get("/api/dm/" + student[1]), teacher[0], null).andExpect(jsonPath("$[0].readAt").exists());
    }
}
