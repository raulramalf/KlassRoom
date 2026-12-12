package com.klassroom;

import com.jayway.jsonpath.JsonPath;
import com.klassroom.domain.Role;
import com.klassroom.domain.User;
import com.klassroom.repo.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Panel agregado: cada rol ve solo lo suyo y quien no pertenece a ninguna clase recibe un panel vacío. */
@SpringBootTest(properties = "klassroom.seed.enabled=false")
@AutoConfigureMockMvc
class DashboardTest {
    @Autowired MockMvc mvc;
    @Autowired UserRepository users;
    @Autowired PasswordEncoder encoder;

    private ResultActions call(MockHttpServletRequestBuilder b, String token, String body) throws Exception {
        if (token != null) b.header("Authorization", "Bearer " + token);
        if (body != null) b.contentType(MediaType.APPLICATION_JSON).content(body);
        return mvc.perform(b);
    }
    private String json(MockHttpServletRequestBuilder b, String token, String body) throws Exception {
        return call(b, token, body).andReturn().getResponse().getContentAsString();
    }
    private String register(String name, String email, String role) throws Exception {
        return JsonPath.read(json(post("/api/auth/register"), null, "{\"name\":\"%s\",\"email\":\"%s\",\"password\":\"password123\",\"role\":\"%s\"}".formatted(name, email, role)), "$.token");
    }

    @Test
    void dashboardIsScopedToTheUsersOwnClasses() throws Exception {
        String teacher = register("Profe Panel", "dash-t@test.dev", "TEACHER");
        String student = register("Alumna Panel", "dash-s@test.dev", "STUDENT");
        String outsider = register("Alumno Ajeno", "dash-o@test.dev", "STUDENT");

        String course = json(post("/api/courses"), teacher, "{\"title\":\"Clase Panel\"}");
        String cid = JsonPath.read(course, "$.id").toString();
        call(post("/api/courses/join"), student, "{\"joinCode\":\"%s\"}".formatted((String) JsonPath.read(course, "$.joinCode"))).andExpect(status().is2xxSuccessful());
        String a = json(post("/api/courses/" + cid + "/assignments"), teacher, "{\"title\":\"Entrega panel\",\"dueDate\":\"2090-01-01T00:00:00Z\",\"maxPoints\":10}");
        String aid = JsonPath.read(a, "$.id").toString();
        String sub = json(post("/api/assignments/" + aid + "/submissions"), student, "{\"content\":\"hecho\"}");
        String sid = JsonPath.read(sub, "$.id").toString();

        call(get("/api/dashboard"), teacher, null).andExpect(status().isOk())
            .andExpect(jsonPath("$.stats.students").value(1)).andExpect(jsonPath("$.stats.upcoming").value(1))
            .andExpect(jsonPath("$.recentSubmissions.length()").value(1))
            .andExpect(jsonPath("$.recentSubmissions[0].studentName").value("Alumna Panel"))
            .andExpect(jsonPath("$.recentSubmissions[0].grade").doesNotExist())
            .andExpect(jsonPath("$.recentGrades.length()").value(0));

        call(get("/api/dashboard"), student, null).andExpect(status().isOk())
            .andExpect(jsonPath("$.stats.completed").value(1)).andExpect(jsonPath("$.stats.students").value(0))
            .andExpect(jsonPath("$.recentSubmissions.length()").value(0)).andExpect(jsonPath("$.recentGrades.length()").value(0));

        call(put("/api/submissions/" + sid + "/grade"), teacher, "{\"grade\":9,\"feedback\":\"muy bien\"}").andExpect(status().isOk());
        call(get("/api/dashboard"), student, null)
            .andExpect(jsonPath("$.recentGrades.length()").value(1)).andExpect(jsonPath("$.recentGrades[0].grade").value(9))
            .andExpect(jsonPath("$.recentGrades[0].maxPoints").value(10))
            .andExpect(jsonPath("$.activity[?(@.kind=='GRADE')]").isNotEmpty());
        call(get("/api/dashboard"), teacher, null).andExpect(jsonPath("$.recentSubmissions[0].grade").value(9));

        // Quien no está en ninguna clase, y la administración (que no es de ninguna clase), reciben un panel vacío, no datos ajenos ni un error.
        call(get("/api/dashboard"), outsider, null).andExpect(status().isOk()).andExpect(jsonPath("$.recentSubmissions.length()").value(0))
            .andExpect(jsonPath("$.activity.length()").value(0)).andExpect(jsonPath("$.announcements.length()").value(0));
        users.save(new User("Admin Panel", "dash-a@test.dev", encoder.encode("password123"), Role.ADMIN));
        String admin = JsonPath.read(json(post("/api/auth/login"), null, "{\"email\":\"dash-a@test.dev\",\"password\":\"password123\"}"), "$.token");
        call(get("/api/dashboard"), admin, null).andExpect(status().isOk()).andExpect(jsonPath("$.activity.length()").value(0));
        call(get("/api/dashboard"), null, null).andExpect(status().isUnauthorized());
    }
}
