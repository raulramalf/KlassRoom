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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Portadas de curso y biblioteca de archivos: permisos, validación de contenido y notificación. */
@SpringBootTest(properties = "klassroom.seed.enabled=false")
@AutoConfigureMockMvc
class CoverAndLibraryTest {
    @Autowired MockMvc mvc;

    /** PNG válido de 1×1 píxel. */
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

    private String register(String name, String email, String role) throws Exception {
        String res = json(post("/api/auth/register"), null,
            "{\"name\":\"%s\",\"email\":\"%s\",\"password\":\"password123\",\"role\":\"%s\"}".formatted(name, email, role));
        return JsonPath.read(res, "$.token");
    }

    private ResultActions upload(String url, String token, String filename, String type, byte[] bytes) throws Exception {
        return mvc.perform(multipart(url).file(new MockMultipartFile("file", filename, type, bytes)).header("Authorization", "Bearer " + token));
    }

    @Test
    void courseCoverLifecycleAndPermissions() throws Exception {
        String teacher = register("Profe Portada", "cv-t@test.dev", "TEACHER");
        String student = register("Alumna Portada", "cv-s@test.dev", "STUDENT");
        String outsider = register("Fuera Portada", "cv-o@test.dev", "STUDENT");
        String course = json(post("/api/courses"), teacher, "{\"title\":\"Arte\",\"color\":\"#2B3A9E\"}");
        int cid = JsonPath.read(course, "$.id");
        String code = JsonPath.read(course, "$.joinCode");
        call(post("/api/courses/join"), student, "{\"joinCode\":\"" + code + "\"}").andExpect(status().isOk());
        call(get("/api/courses/" + cid), teacher, null).andExpect(jsonPath("$.coverVersion").doesNotExist());
        call(get("/api/courses/" + cid + "/cover"), student, null).andExpect(status().isNotFound());

        // Solo el profesor sube; el alumno recibe 403 y el ajeno 404 (no revela el curso)
        upload("/api/courses/" + cid + "/cover", student, "a.png", "image/png", PNG).andExpect(status().isForbidden());
        upload("/api/courses/" + cid + "/cover", outsider, "a.png", "image/png", PNG).andExpect(status().isNotFound());

        // Validación: formato fuera de lista, SVG y contenido que no es una imagen aunque la extensión lo afirme
        upload("/api/courses/" + cid + "/cover", teacher, "a.svg", "image/svg+xml", "<svg onload=alert(1)/>".getBytes()).andExpect(status().isBadRequest());
        upload("/api/courses/" + cid + "/cover", teacher, "a.html", "text/html", "<script>1</script>".getBytes()).andExpect(status().isBadRequest());
        upload("/api/courses/" + cid + "/cover", teacher, "falsa.png", "image/png", "<script>alert(1)</script>".getBytes()).andExpect(status().isBadRequest());
        upload("/api/courses/" + cid + "/cover", teacher, "vacia.png", "image/png", new byte[0]).andExpect(status().isBadRequest());
        upload("/api/courses/" + cid + "/cover", teacher, "grande.png", "image/png", new byte[5 * 1024 * 1024 + 1]).andExpect(status().isPayloadTooLarge());

        // Subida correcta: el curso expone la versión y los miembros reciben la imagen en línea y sin sniffing
        String up = upload("/api/courses/" + cid + "/cover", teacher, "portada.png", "image/png", PNG).andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        long v1 = ((Number) JsonPath.read(up, "$.coverVersion")).longValue();
        call(get("/api/courses/" + cid), student, null).andExpect(jsonPath("$.coverVersion").value(v1));
        var res = call(get("/api/courses/" + cid + "/cover"), student, null).andExpect(status().isOk())
            .andExpect(content().contentType("image/png"))
            .andExpect(header().string("X-Content-Type-Options", "nosniff"))
            .andExpect(header().string("Content-Disposition", "inline")).andReturn().getResponse();
        assertEquals(PNG.length, res.getContentAsByteArray().length);
        call(get("/api/courses/" + cid + "/cover"), outsider, null).andExpect(status().isNotFound());

        // Reemplazar cambia la versión; quitar la deja sin portada
        Thread.sleep(5);
        String up2 = upload("/api/courses/" + cid + "/cover", teacher, "otra.png", "image/png", PNG).andReturn().getResponse().getContentAsString();
        assertTrue(((Number) JsonPath.read(up2, "$.coverVersion")).longValue() > v1);
        call(delete("/api/courses/" + cid + "/cover"), student, null).andExpect(status().isForbidden());
        call(delete("/api/courses/" + cid + "/cover"), teacher, null).andExpect(status().isNoContent());
        call(get("/api/courses/" + cid + "/cover"), student, null).andExpect(status().isNotFound());
        call(get("/api/courses/" + cid), student, null).andExpect(jsonPath("$.coverVersion").doesNotExist());
    }

    @Test
    void courseLibraryUploadListDownloadDeleteAndNotify() throws Exception {
        String teacher = register("Profe Biblioteca", "lb-t@test.dev", "TEACHER");
        String student = register("Alumno Biblioteca", "lb-s@test.dev", "STUDENT");
        String outsider = register("Fuera Biblioteca", "lb-o@test.dev", "STUDENT");
        String course = json(post("/api/courses"), teacher, "{\"title\":\"Física\",\"color\":\"#0F766E\"}");
        int cid = JsonPath.read(course, "$.id");
        String code = JsonPath.read(course, "$.joinCode");
        call(post("/api/courses/join"), student, "{\"joinCode\":\"" + code + "\"}").andExpect(status().isOk());
        String lib = "/api/courses/" + cid + "/library";

        call(get(lib), student, null).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        call(get(lib), outsider, null).andExpect(status().isNotFound());

        // Un alumno solo puede PROPONER (queda pendiente de aprobar, no lo ve el resto) y solo cuando el curso lo permite
        int proposal = JsonPath.read(upload(lib, student, "a.pdf", "application/pdf", "%PDF-1.4".getBytes()).andExpect(status().isCreated())
            .andExpect(jsonPath("$.approved").value(false)).andReturn().getResponse().getContentAsString(), "$.id");
        call(delete("/api/files/" + proposal), student, null).andExpect(status().isNoContent());   // la retira antes de seguir
        upload(lib, outsider, "a.pdf", "application/pdf", "%PDF-1.4".getBytes()).andExpect(status().isNotFound());
        upload(lib, teacher, "x.html", "text/html", "<script>".getBytes()).andExpect(status().isBadRequest());
        upload(lib, teacher, "x.exe", "application/octet-stream", "MZ".getBytes()).andExpect(status().isBadRequest());
        upload(lib, teacher, "falsa.png", "image/png", "<script>alert(1)</script>".getBytes()).andExpect(status().isBadRequest());
        upload(lib, teacher, "falsa.jpg", "image/jpeg", "no soy una imagen en absoluto".getBytes()).andExpect(status().isBadRequest());

        String f1 = upload(lib, teacher, "apuntes.pdf", "application/pdf", "%PDF-1.4 apuntes".getBytes()).andExpect(status().isCreated())
            .andExpect(jsonPath("$.name").value("apuntes.pdf")).andExpect(jsonPath("$.uploaderName").value("Profe Biblioteca"))
            .andReturn().getResponse().getContentAsString();
        int id1 = JsonPath.read(f1, "$.id");
        upload(lib, teacher, "foto.png", "image/png", PNG).andExpect(status().isCreated());

        // El alumno lista (más reciente primero), descarga y NO puede borrar; el ajeno no ve nada
        call(get(lib), student, null).andExpect(jsonPath("$.length()").value(2)).andExpect(jsonPath("$[0].name").value("foto.png"));
        call(get("/api/files/" + id1), student, null).andExpect(status().isOk()).andExpect(content().contentType("application/pdf"));
        call(get("/api/files/" + id1), outsider, null).andExpect(status().isNotFound());
        call(delete("/api/files/" + id1), student, null).andExpect(status().isForbidden());

        // Aviso al alumnado
        call(get("/api/notifications"), student, null).andExpect(status().isOk())
            .andExpect(jsonPath("$.items[?(@.link == '/courses/" + cid + "/files')]").isNotEmpty());

        // Un archivo de biblioteca no se puede reutilizar como adjunto de otra publicación
        call(post("/api/courses/" + cid + "/stream"), teacher,
            "{\"type\":\"MATERIAL\",\"title\":\"X\",\"content\":\"y\",\"attachmentIds\":[" + id1 + "]}").andExpect(status().isBadRequest());

        call(delete("/api/files/" + id1), teacher, null).andExpect(status().isNoContent());
        call(get(lib), student, null).andExpect(jsonPath("$.length()").value(1));
        call(get("/api/files/" + id1), student, null).andExpect(status().isNotFound());
    }

    @Test
    void foldersStudentProposalsAndApproval() throws Exception {
        String teacher = register("Profe Carpetas", "fo-t@test.dev", "TEACHER");
        String student = register("Alumno Carpetas", "fo-s@test.dev", "STUDENT");
        String student2 = register("Alumna Carpetas", "fo-s2@test.dev", "STUDENT");
        String outsider = register("Fuera Carpetas", "fo-o@test.dev", "STUDENT");
        String course = json(post("/api/courses"), teacher, "{\"title\":\"Química\"}");
        int cid = JsonPath.read(course, "$.id");
        String code = JsonPath.read(course, "$.joinCode");
        call(post("/api/courses/join"), student, "{\"joinCode\":\"" + code + "\"}").andExpect(status().isOk());
        call(post("/api/courses/join"), student2, "{\"joinCode\":\"" + code + "\"}").andExpect(status().isOk());
        call(get("/api/courses/" + cid), student, null).andExpect(jsonPath("$.studentUploads").value(true));
        String lib = "/api/courses/" + cid + "/library";

        // ---- Carpetas: solo el profesor, nombres únicos por nivel, hasta 3 niveles ----
        call(post(lib + "/folders"), student, "{\"name\":\"Mía\"}").andExpect(status().isForbidden());
        call(post(lib + "/folders"), outsider, "{\"name\":\"Mía\"}").andExpect(status().isNotFound());
        call(post(lib + "/folders"), teacher, "{\"name\":\"  \"}").andExpect(status().isBadRequest());
        call(post(lib + "/folders"), teacher, "{\"name\":\"a/b\"}").andExpect(status().isBadRequest());
        int f1 = JsonPath.read(json(post(lib + "/folders"), teacher, "{\"name\":\"Tema 1\"}"), "$.id");
        call(post(lib + "/folders"), teacher, "{\"name\":\"tema 1\"}").andExpect(status().isConflict());           // sin distinguir mayúsculas
        int f2 = JsonPath.read(json(post(lib + "/folders"), teacher, "{\"name\":\"Ejercicios\",\"parentId\":" + f1 + "}"), "$.id");
        call(post(lib + "/folders"), teacher, "{\"name\":\"Ejercicios\",\"parentId\":" + f1 + "}").andExpect(status().isConflict());
        int f3 = JsonPath.read(json(post(lib + "/folders"), teacher, "{\"name\":\"Soluciones\",\"parentId\":" + f2 + "}"), "$.id");
        call(post(lib + "/folders"), teacher, "{\"name\":\"Demasiado hondo\",\"parentId\":" + f3 + "}").andExpect(status().isBadRequest());
        call(get(lib + "/folders"), student, null).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(3));
        call(get(lib + "/folders"), outsider, null).andExpect(status().isNotFound());
        call(put("/api/library/folders/" + f1), student, "{\"name\":\"X\"}").andExpect(status().isForbidden());
        call(put("/api/library/folders/" + f1), teacher, "{\"name\":\"Unidad 1\"}").andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Unidad 1"));
        call(put("/api/library/folders/" + f2), teacher, "{\"name\":\"Ejercicios\"}").andExpect(status().isOk());           // renombrar a su propio nombre no choca consigo misma

        // ---- Archivo del profesor directo a una carpeta; moverlo; no se borra una carpeta con contenido ----
        String t1 = upload(lib + "?folderId=" + f2, teacher, "hoja.pdf", "application/pdf", "%PDF-1.4 hoja".getBytes()).andExpect(status().isCreated())
            .andExpect(jsonPath("$.folderId").value(f2)).andExpect(jsonPath("$.approved").value(true)).andReturn().getResponse().getContentAsString();
        int tid = JsonPath.read(t1, "$.id");
        upload(lib + "?folderId=99999", teacher, "x.pdf", "application/pdf", "%PDF-1.4".getBytes()).andExpect(status().isBadRequest());
        call(delete("/api/library/folders/" + f2), teacher, null).andExpect(status().isConflict());   // tiene archivo y subcarpeta
        call(delete("/api/library/folders/" + f1), teacher, null).andExpect(status().isConflict());   // tiene subcarpeta
        call(put("/api/files/" + tid + "/folder"), student, "{\"folderId\":" + f3 + "}").andExpect(status().isForbidden());
        call(put("/api/files/" + tid + "/folder"), teacher, "{\"folderId\":" + f3 + "}").andExpect(status().isOk()).andExpect(jsonPath("$.folderId").value(f3));
        call(put("/api/files/" + tid + "/folder"), teacher, "{\"folderId\":null}").andExpect(status().isOk()).andExpect(jsonPath("$.folderId").doesNotExist());
        call(delete("/api/library/folders/" + f3), teacher, null).andExpect(status().isNoContent());
        call(delete("/api/library/folders/" + f2), teacher, null).andExpect(status().isNoContent());
        call(delete("/api/library/folders/" + f1), teacher, null).andExpect(status().isNoContent());
        // otra carpeta de otro curso no vale
        String other = json(post("/api/courses"), teacher, "{\"title\":\"Otro\"}");
        int ocid = JsonPath.read(other, "$.id");
        int foreign = JsonPath.read(json(post("/api/courses/" + ocid + "/library/folders"), teacher, "{\"name\":\"Ajena\"}"), "$.id");
        upload(lib + "?folderId=" + foreign, teacher, "x.pdf", "application/pdf", "%PDF-1.4".getBytes()).andExpect(status().isBadRequest());

        // ---- Propuestas de alumnos: pendientes, visibles solo para su autor y el profesor ----
        String p1 = upload(lib, student, "propuesta.pdf", "application/pdf", "%PDF-1.4 mio".getBytes()).andExpect(status().isCreated())
            .andExpect(jsonPath("$.approved").value(false)).andReturn().getResponse().getContentAsString();
        int pid = JsonPath.read(p1, "$.id");
        call(get(lib), student, null).andExpect(jsonPath("$[?(@.id == " + pid + ")].approved").value(false));
        call(get(lib), teacher, null).andExpect(jsonPath("$[?(@.id == " + pid + ")]").isNotEmpty());
        call(get(lib), student2, null).andExpect(jsonPath("$[?(@.id == " + pid + ")]").isEmpty());
        call(get("/api/files/" + pid), student2, null).andExpect(status().isNotFound());
        call(get("/api/files/" + pid), student, null).andExpect(status().isOk());
        call(get("/api/files/" + pid), teacher, null).andExpect(status().isOk());
        call(get("/api/notifications"), teacher, null).andExpect(jsonPath("$.items[?(@.title == 'Archivo pendiente de aprobar')]").isNotEmpty());
        call(get("/api/notifications"), student2, null).andExpect(jsonPath("$.items[?(@.body == 'propuesta.pdf')]").isEmpty());
        // solo el profesor aprueba
        call(post("/api/files/" + pid + "/approve"), student, null).andExpect(status().isForbidden());
        call(post("/api/files/" + pid + "/approve"), student2, null).andExpect(status().isForbidden());
        call(post("/api/files/" + pid + "/approve"), teacher, null).andExpect(status().isOk()).andExpect(jsonPath("$.approved").value(true));
        call(get(lib), student2, null).andExpect(jsonPath("$[?(@.id == " + pid + ")]").isNotEmpty());
        call(get("/api/files/" + pid), student2, null).andExpect(status().isOk());
        call(get("/api/notifications"), student, null).andExpect(jsonPath("$.items[?(@.title == 'Tu archivo fue aprobado')]").isNotEmpty());
        call(get("/api/notifications"), student2, null).andExpect(jsonPath("$.items[?(@.body == 'propuesta.pdf')]").isNotEmpty());
        // ya aprobada, el alumno no puede borrarla; el profesor sí
        call(delete("/api/files/" + pid), student, null).andExpect(status().isForbidden());

        // ---- Rechazo: el alumno puede retirar la suya pendiente; el profesor rechaza (borra) y se le avisa ----
        int q1 = JsonPath.read(upload(lib, student, "retirada.pdf", "application/pdf", "%PDF-1.4 r".getBytes()).andReturn().getResponse().getContentAsString(), "$.id");
        call(delete("/api/files/" + q1), student2, null).andExpect(status().isForbidden());
        call(delete("/api/files/" + q1), student, null).andExpect(status().isNoContent());
        int q2 = JsonPath.read(upload(lib, student, "rechazada.pdf", "application/pdf", "%PDF-1.4 x".getBytes()).andReturn().getResponse().getContentAsString(), "$.id");
        call(delete("/api/files/" + q2), teacher, null).andExpect(status().isNoContent());
        call(get("/api/notifications"), student, null).andExpect(jsonPath("$.items[?(@.title == 'Archivo no aprobado')]").isNotEmpty());
        // el rechazo de un archivo propio del profesor no genera aviso: ya cubierto, solo se avisa al alumno
        call(get(lib), student, null).andExpect(jsonPath("$[?(@.id == " + q2 + ")]").isEmpty());

        // ---- Límite de pendientes por alumno y opción para desactivar las subidas ----
        for (int i = 0; i < 10; i++) upload(lib, student2, "p" + i + ".pdf", "application/pdf", ("%PDF-1.4 " + i).getBytes()).andExpect(status().isCreated());
        upload(lib, student2, "p10.pdf", "application/pdf", "%PDF-1.4 10".getBytes()).andExpect(status().isTooManyRequests());
        call(put("/api/courses/" + cid), teacher, "{\"title\":\"Química\",\"studentUploads\":false}").andExpect(status().isOk()).andExpect(jsonPath("$.studentUploads").value(false));
        upload(lib, student, "otra.pdf", "application/pdf", "%PDF-1.4 o".getBytes()).andExpect(status().isForbidden());
        upload(lib, teacher, "del-profe.pdf", "application/pdf", "%PDF-1.4 p".getBytes()).andExpect(status().isCreated());   // el profesor sigue pudiendo
        call(put("/api/courses/" + cid), teacher, "{\"title\":\"Química\"}").andExpect(jsonPath("$.studentUploads").value(false));   // sin el campo, no cambia
        upload(lib, outsider, "x.pdf", "application/pdf", "%PDF-1.4".getBytes()).andExpect(status().isNotFound());
        // las propuestas no se pueden reutilizar como adjunto de una publicación
        call(post("/api/courses/" + cid + "/stream"), teacher, "{\"type\":\"MATERIAL\",\"title\":\"X\",\"content\":\"y\",\"attachmentIds\":[" + pid + "]}").andExpect(status().isBadRequest());
    }
}
