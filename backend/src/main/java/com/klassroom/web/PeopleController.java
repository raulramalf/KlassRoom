package com.klassroom.web;

import com.klassroom.domain.Course;
import com.klassroom.domain.User;
import com.klassroom.repo.EnrollmentRepository;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.CourseAccess;
import com.klassroom.web.dto.Dtos.PeopleDto;
import com.klassroom.web.dto.Dtos.UserDto;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Comparator;

@RestController
@RequestMapping("/api/courses/{courseId}")
public class PeopleController {
    private final EnrollmentRepository enrollments;
    private final CourseAccess access;

    public PeopleController(EnrollmentRepository enrollments, CourseAccess access) {
        this.enrollments = enrollments;
        this.access = access;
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
