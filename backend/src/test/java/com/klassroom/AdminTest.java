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

/** Administración: acceso, protección contra escalada de privilegios, desactivación inmediata, tablas y ajustes. */
@SpringBootTest(properties = "klassroom.seed.enabled=false")
@AutoConfigureMockMvc
class AdminTest {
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
    private String[] register(String name, String email, String role) throws Exception {
        String res = json(post("/api/auth/register"), null, "{\"name\":\"%s\",\"email\":\"%s\",\"password\":\"password123\",\"role\":\"%s\"}".formatted(name, email, role));
        return new String[]{JsonPath.read(res, "$.token"), String.valueOf((Integer) JsonPath.read(res, "$.user.id"))};
    }
    private String adminToken(String email) throws Exception {
        users.save(new User("Admin " + email, email, encoder.encode("password123"), Role.ADMIN));
        return JsonPath.read(json(post("/api/auth/login"), null, "{\"email\":\"%s\",\"password\":\"password123\"}".formatted(email)), "$.token");
    }

    @Test
    void adminRoleCannotBeSelfAssignedAndAdminEndpointsAreProtected() throws Exception {
        call(post("/api/auth/register"), null, "{\"name\":\"Intruso\",\"email\":\"adm-x@test.dev\",\"password\":\"password123\",\"role\":\"ADMIN\"}")
            .andExpect(status().isForbidden());
        String student = register("Alumno Normal", "adm-s0@test.dev", "STUDENT")[0];
        call(get("/api/admin/stats"), null, null).andExpect(status().isUnauthorized());
        call(get("/api/admin/stats"), student, null).andExpect(status().isForbidden());
        call(get("/api/admin/users"), student, null).andExpect(status().isForbidden());
        call(put("/api/admin/users/1/role"), student, "{\"role\":\"ADMIN\"}").andExpect(status().isForbidden());
    }

    @Test
    void deactivationBlocksLoginAndLiveTokensAndIsReversible() throws Exception {
        String admin = adminToken("adm-a1@test.dev");
        String[] s = register("Alumna Baja", "adm-s1@test.dev", "STUDENT");
        call(get("/api/me"), s[0], null).andExpect(status().isOk());

        call(put("/api/admin/users/" + s[1] + "/status"), admin, "{\"active\":false}").andExpect(status().isOk()).andExpect(jsonPath("$.active").value(false));
        call(get("/api/me"), s[0], null).andExpect(status().isUnauthorized());
        call(post("/api/auth/login"), null, "{\"email\":\"adm-s1@test.dev\",\"password\":\"password123\"}").andExpect(status().isForbidden());
        // Una contraseña incorrecta no revela que la cuenta esté desactivada.
        call(post("/api/auth/login"), null, "{\"email\":\"adm-s1@test.dev\",\"password\":\"mala-contraseña\"}").andExpect(status().isUnauthorized());

        call(put("/api/admin/users/" + s[1] + "/status"), admin, "{\"active\":true}").andExpect(status().isOk());
        call(get("/api/me"), s[0], null).andExpect(status().isOk());
    }

    @Test
    void usersTableFiltersSortsPagesAndProtectsTheAdminThemselves() throws Exception {
        String admin = adminToken("adm-a2@test.dev");
        for (int i = 1; i <= 3; i++) register("Zeta Tabla " + i, "adm-tab" + i + "@test.dev", "STUDENT");
        register("Profe Tabla", "adm-tabp@test.dev", "TEACHER");

        String body = json(get("/api/admin/users?q=tabla&sort=name&dir=asc&size=2"), admin, null);
        org.junit.jupiter.api.Assertions.assertEquals(4, (Integer) JsonPath.read(body, "$.total"));
        org.junit.jupiter.api.Assertions.assertEquals(2, (Integer) JsonPath.read(body, "$.totalPages"));
        org.junit.jupiter.api.Assertions.assertEquals(2, ((java.util.List<?>) JsonPath.read(body, "$.items")).size());
        org.junit.jupiter.api.Assertions.assertEquals("Profe Tabla", JsonPath.read(body, "$.items[0].name"));

        call(get("/api/admin/users?q=tabla&role=TEACHER"), admin, null).andExpect(jsonPath("$.total").value(1));
        // Una búsqueda con comodines no debe devolver todo.
        call(get("/api/admin/users?q=%25"), admin, null).andExpect(jsonPath("$.total").value(0));
        // Un campo de ordenación no permitido se ignora en vez de provocar un error.
        call(get("/api/admin/users?sort=passwordHash"), admin, null).andExpect(status().isOk());

        String me = JsonPath.read(json(get("/api/me"), admin, null), "$.id").toString();
        call(put("/api/admin/users/" + me + "/status"), admin, "{\"active\":false}").andExpect(status().isConflict());
        call(put("/api/admin/users/" + me + "/role"), admin, "{\"role\":\"STUDENT\"}").andExpect(status().isConflict());
    }

    @Test
    void roleChangeIsRefusedWhenItWouldOrphanClasses() throws Exception {
        String admin = adminToken("adm-a3@test.dev");
        String[] teacher = register("Profe Clases", "adm-t3@test.dev", "TEACHER");
        String[] student = register("Alumno Inscrito", "adm-s3@test.dev", "STUDENT");
        String course = json(post("/api/courses"), teacher[0], "{\"title\":\"Clase admin\"}");
        String code = JsonPath.read(course, "$.joinCode");
        call(post("/api/courses/join"), student[0], "{\"joinCode\":\"%s\"}".formatted(code)).andExpect(status().is2xxSuccessful());

        call(put("/api/admin/users/" + teacher[1] + "/role"), admin, "{\"role\":\"STUDENT\"}").andExpect(status().isConflict());
        call(put("/api/admin/users/" + student[1] + "/role"), admin, "{\"role\":\"TEACHER\"}").andExpect(status().isConflict());

        String free = register("Alumno Libre", "adm-s3b@test.dev", "STUDENT")[1];
        call(put("/api/admin/users/" + free + "/role"), admin, "{\"role\":\"TEACHER\"}").andExpect(status().isOk()).andExpect(jsonPath("$.role").value("TEACHER"));
    }

    @Test
    void bulkActionsCoursesAuditAndAnalytics() throws Exception {
        String admin = adminToken("adm-a4@test.dev");
        String a = register("Bulk Uno", "adm-b1@test.dev", "STUDENT")[1];
        String b = register("Bulk Dos", "adm-b2@test.dev", "STUDENT")[1];
        String adminId = JsonPath.read(json(get("/api/me"), admin, null), "$.id").toString();
        // El propio administrador se omite aunque venga en la selección.
        call(post("/api/admin/users/bulk"), admin, "{\"ids\":[%s,%s,%s],\"action\":\"DEACTIVATE\"}".formatted(a, b, adminId))
            .andExpect(status().isOk()).andExpect(jsonPath("$.updated").value(2)).andExpect(jsonPath("$.skipped").value(1));
        call(get("/api/admin/users?status=inactive&q=bulk"), admin, null).andExpect(jsonPath("$.total").value(2));

        String[] teacher = register("Profe Curso", "adm-t4@test.dev", "TEACHER");
        String course = json(post("/api/courses"), teacher[0], "{\"title\":\"Curso para archivar\"}");
        String id = JsonPath.read(course, "$.id").toString();
        call(get("/api/admin/courses?q=archivar"), admin, null).andExpect(jsonPath("$.total").value(1)).andExpect(jsonPath("$.items[0].teacherName").value("Profe Curso"));
        call(put("/api/admin/courses/" + id + "/archived"), admin, "{\"archived\":true}").andExpect(status().isOk()).andExpect(jsonPath("$.archived").value(true));
        call(get("/api/admin/courses?status=archived&q=archivar"), admin, null).andExpect(jsonPath("$.total").value(1));

        call(get("/api/admin/audit?size=50"), admin, null).andExpect(status().isOk())
            .andExpect(jsonPath("$.items[?(@.action=='COURSE_ARCHIVED')]").isNotEmpty())
            .andExpect(jsonPath("$.items[?(@.action=='BULK_DEACTIVATED')]").isNotEmpty());
        call(get("/api/admin/stats"), admin, null).andExpect(status().isOk()).andExpect(jsonPath("$.admins").isNumber()).andExpect(jsonPath("$.courses").isNumber());
        call(get("/api/admin/analytics"), admin, null).andExpect(status().isOk()).andExpect(jsonPath("$.activity.length()").value(14)).andExpect(jsonPath("$.roles.length()").value(3));
    }

    @Test
    void settingsAreEnforcedAtRegistration() throws Exception {
        String admin = adminToken("adm-a5@test.dev");
        call(get("/api/auth/institution"), null, null).andExpect(status().isOk()).andExpect(jsonPath("$.registrationOpen").value(true));
        try {
            call(put("/api/admin/settings"), admin, "{\"institutionName\":\"Colegio Demo\",\"allowRegistration\":true,\"allowTeacherSignup\":false,\"allowedEmailDomain\":\"@colegio.es\"}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.allowedEmailDomain").value("colegio.es"));
            call(post("/api/auth/register"), null, "{\"name\":\"X\",\"email\":\"x1@otro.com\",\"password\":\"password123\",\"role\":\"STUDENT\"}").andExpect(status().isForbidden());
            call(post("/api/auth/register"), null, "{\"name\":\"X\",\"email\":\"x2@colegio.es\",\"password\":\"password123\",\"role\":\"TEACHER\"}").andExpect(status().isForbidden());
            call(post("/api/auth/register"), null, "{\"name\":\"X\",\"email\":\"x3@colegio.es\",\"password\":\"password123\",\"role\":\"STUDENT\"}").andExpect(status().isCreated());

            call(put("/api/admin/settings"), admin, "{\"institutionName\":\"Colegio Demo\",\"allowRegistration\":false,\"allowTeacherSignup\":true,\"allowedEmailDomain\":\"\"}").andExpect(status().isOk());
            call(post("/api/auth/register"), null, "{\"name\":\"X\",\"email\":\"x4@colegio.es\",\"password\":\"password123\",\"role\":\"STUDENT\"}").andExpect(status().isForbidden());
            call(get("/api/auth/institution"), null, null).andExpect(jsonPath("$.registrationOpen").value(false)).andExpect(jsonPath("$.name").value("Colegio Demo"));
            // La administración sí puede crear cuentas con registro cerrado, y entran con su contraseña.
            call(post("/api/admin/users"), admin, "{\"name\":\"Creada\",\"email\":\"x5@colegio.es\",\"password\":\"password123\",\"role\":\"TEACHER\"}").andExpect(status().isCreated());
            call(post("/api/auth/login"), null, "{\"email\":\"x5@colegio.es\",\"password\":\"password123\"}").andExpect(status().isOk());
            call(put("/api/admin/settings"), admin, "{\"institutionName\":\"X\",\"allowRegistration\":true,\"allowTeacherSignup\":true,\"allowedEmailDomain\":\"no es un dominio\"}").andExpect(status().isBadRequest());
        } finally {
            call(put("/api/admin/settings"), admin, "{\"institutionName\":\"KlassRoom\",\"allowRegistration\":true,\"allowTeacherSignup\":true,\"allowedEmailDomain\":\"\"}").andExpect(status().isOk());
        }
    }
}
