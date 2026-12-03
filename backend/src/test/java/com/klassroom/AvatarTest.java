package com.klassroom;

import com.jayway.jsonpath.JsonPath;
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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Fotos de perfil: validación del contenido, visibilidad entre personas que comparten curso y directorio de versiones. */
@SpringBootTest(properties = "klassroom.seed.enabled=false")
@AutoConfigureMockMvc
class AvatarTest {
    @Autowired MockMvc mvc;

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
    private String[] register(String name, String email, String role) throws Exception {
        String res = json(post("/api/auth/register"), null, "{\"name\":\"%s\",\"email\":\"%s\",\"password\":\"password123\",\"role\":\"%s\"}".formatted(name, email, role));
        return new String[]{JsonPath.read(res, "$.token"), String.valueOf((Integer) JsonPath.read(res, "$.user.id"))};
    }
    private ResultActions avatar(String token, String filename, String type, byte[] bytes) throws Exception {
        return mvc.perform(multipart("/api/me/avatar").file(new MockMultipartFile("file", filename, type, bytes)).header("Authorization", "Bearer " + token));
    }

    @Test
    void avatarValidationVisibilityAndDirectory() throws Exception {
        String teacher = register("Profe Foto", "av-t@test.dev", "TEACHER")[0];
        String[] s1 = register("Alumna Uno", "av-1@test.dev", "STUDENT");
        String[] s2 = register("Alumno Dos", "av-2@test.dev", "STUDENT");
        String[] out = register("Alumno Fuera", "av-o@test.dev", "STUDENT");
        String course = json(post("/api/courses"), teacher, "{\"title\":\"Foto\"}");
        String code = JsonPath.read(course, "$.joinCode");
        call(post("/api/courses/join"), s1[0], "{\"joinCode\":\"" + code + "\"}").andExpect(status().isOk());
        call(post("/api/courses/join"), s2[0], "{\"joinCode\":\"" + code + "\"}").andExpect(status().isOk());

        call(get("/api/avatars"), s2[0], null).andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
        call(get("/api/avatars"), null, null).andExpect(status().is4xxClientError());

        // Validación: solo imágenes de verdad, ≤ 2 MB
        avatar(s1[0], "a.svg", "image/svg+xml", "<svg onload=alert(1)/>".getBytes()).andExpect(status().isBadRequest());
        avatar(s1[0], "falsa.png", "image/png", "<script>alert(1)</script>".getBytes()).andExpect(status().isBadRequest());
        avatar(s1[0], "grande.png", "image/png", new byte[2 * 1024 * 1024 + 1]).andExpect(status().isPayloadTooLarge());
        call(get("/api/users/" + s1[1] + "/avatar"), s1[0], null).andExpect(status().isNotFound());

        String up = avatar(s1[0], "yo.png", "image/png", PNG).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        long version = ((Number) JsonPath.read(up, "$.avatarVersion")).longValue();

        // La ven ella misma, su profesor y su compañero; un alumno de otro curso no
        for (String viewer : new String[]{s1[0], teacher, s2[0]}) {
            call(get("/api/users/" + s1[1] + "/avatar"), viewer, null).andExpect(status().isOk()).andExpect(content().contentType("image/png"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff")).andExpect(header().string("Content-Disposition", "inline"));
            call(get("/api/avatars"), viewer, null).andExpect(jsonPath("$['" + s1[1] + "']").value(version));
        }
        call(get("/api/users/" + s1[1] + "/avatar"), out[0], null).andExpect(status().isNotFound());
        call(get("/api/avatars"), out[0], null).andExpect(jsonPath("$['" + s1[1] + "']").doesNotExist());
        // Un compañero sin foto no aparece en el directorio de nadie
        call(get("/api/avatars"), teacher, null).andExpect(jsonPath("$['" + s2[1] + "']").doesNotExist());

        // Quitarla
        call(delete("/api/me/avatar"), s1[0], null).andExpect(status().isNoContent());
        call(get("/api/users/" + s1[1] + "/avatar"), teacher, null).andExpect(status().isNotFound());
        call(get("/api/avatars"), teacher, null).andExpect(jsonPath("$['" + s1[1] + "']").doesNotExist());
    }
}
