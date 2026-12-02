package com.klassroom.web;

import com.klassroom.domain.Course;
import com.klassroom.domain.User;
import com.klassroom.domain.Enrollment;
import com.klassroom.domain.Role;
import com.klassroom.repo.EnrollmentRepository;
import com.klassroom.repo.UserRepository;
import com.klassroom.service.NotificationService;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.CourseAccess;
import com.klassroom.web.dto.Dtos.ImportRequest;
import com.klassroom.web.dto.Dtos.ImportResultDto;
import com.klassroom.web.dto.Dtos.PeopleDto;
import jakarta.validation.Valid;
import com.klassroom.web.dto.Dtos.UserDto;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/courses/{courseId}")
public class PeopleController {
    private final EnrollmentRepository enrollments;
    private final CourseAccess access;
    private final UserRepository users;
    private final NotificationService notifications;

    public PeopleController(EnrollmentRepository enrollments, CourseAccess access, UserRepository users,
                            NotificationService notifications) {
        this.enrollments = enrollments;
        this.access = access;
        this.users = users;
        this.notifications = notifications;
    }

    @GetMapping("/people")
    @Transactional(readOnly = true)
    public PeopleDto people(@PathVariable Long courseId) {
        Course c = access.requireMember(courseId, CurrentUser.get());
        var students = enrollments.findByCourseId(courseId).stream()
            .map(e -> toDto(e.getStudent()))
            .sorted(Comparator.comparing(u -> u.name().toLowerCase()))
            .toList();
        return new PeopleDto(toDto(c.getTeacher()), students);
    }

    /** El profesor expulsa a un alumno del curso (sus entregas se conservan). */
    @DeleteMapping("/students/{studentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void remove(@PathVariable Long courseId, @PathVariable Long studentId) {
        access.requireTeacher(courseId, CurrentUser.get());
        if (enrollments.deleteByCourseIdAndStudentId(courseId, studentId) == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND, "El alumno no está en este curso");
        }
    }

    /**
     * Matricula en bloque a alumnos que YA tienen cuenta, por correo. No se crean cuentas ni contraseñas:
     * los que no existan se devuelven en "notFound" para que se registren con el código del curso.
     */
    @PostMapping("/students/import")
    @Transactional
    public ImportResultDto importStudents(@PathVariable Long courseId, @Valid @RequestBody ImportRequest req) {
        Course course = access.requireTeacher(courseId, CurrentUser.get());
        List<String> enrolled = new ArrayList<>();
        List<String> notFound = new ArrayList<>();
        int already = 0;
        for (String raw : new LinkedHashSet<>(req.emails().stream().map(e -> e.strip().toLowerCase(Locale.ROOT)).toList())) {
            var user = users.findByEmailIgnoreCase(raw).filter(u -> u.getRole() == Role.STUDENT);
            if (user.isEmpty()) { notFound.add(raw); continue; }
            User st = user.get();
            if (enrollments.existsByCourseIdAndStudentId(courseId, st.getId())) { already++; continue; }
            enrollments.save(new Enrollment(course, st));
            notifications.toUser(st, course, "Te han añadido a " + course.getTitle(), course.getTeacher().getName(), "/courses/" + courseId + "/stream");
            enrolled.add(st.getName());
        }
        return new ImportResultDto(enrolled, already, notFound);
    }

    /** Un alumno abandona el curso. */
    @DeleteMapping("/membership")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void leave(@PathVariable Long courseId) {
        UserPrincipal me = CurrentUser.get();
        access.requireMember(courseId, me);
        if (me.isTeacher()) throw new ApiException(HttpStatus.FORBIDDEN, "El profesor no puede abandonar su curso; archívalo");
        enrollments.deleteByCourseIdAndStudentId(courseId, me.id());
    }

    private static UserDto toDto(User u) {
        return new UserDto(u.getId(), u.getName(), u.getEmail(), u.getRole());
    }
}
