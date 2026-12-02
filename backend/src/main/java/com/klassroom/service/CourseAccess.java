package com.klassroom.service;

import com.klassroom.domain.Course;
import com.klassroom.repo.CourseRepository;
import com.klassroom.repo.EnrollmentRepository;
import com.klassroom.security.UserPrincipal;
import com.klassroom.web.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.util.List;

/** Reglas de acceso a un curso, centralizadas. */
@Component
public class CourseAccess {
    private final CourseRepository courses;
    private final EnrollmentRepository enrollments;

    public CourseAccess(CourseRepository courses, EnrollmentRepository enrollments) {
        this.courses = courses;
        this.enrollments = enrollments;
    }

    public Course require(Long courseId) {
        return courses.findById(courseId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Curso no encontrado"));
    }

    public boolean isMember(Course course, UserPrincipal user) {
        return course.getTeacher().getId().equals(user.id())
            || enrollments.existsByCourseIdAndStudentId(course.getId(), user.id());
    }

    /** Devuelve el curso si el usuario es su profesor o un alumno matriculado; si no, 404 (no revela existencia). */
    public Course requireMember(Long courseId, UserPrincipal user) {
        Course c = require(courseId);
        if (!isMember(c, user)) throw new ApiException(HttpStatus.NOT_FOUND, "Curso no encontrado");
        return c;
    }

    public Course requireTeacher(Long courseId, UserPrincipal user) {
        Course c = requireMember(courseId, user);
        if (!c.getTeacher().getId().equals(user.id())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Solo el profesor del curso puede hacer esto");
        }
        return c;
    }

    /** Cursos del usuario (propios si es profesor, matriculados si es alumno), según estén archivados o no. */
    public List<Course> myCourses(UserPrincipal me, boolean archived) {
        List<Course> list = me.isTeacher()
            ? courses.findByTeacherIdOrderByCreatedAtDesc(me.id())
            : enrollments.findCoursesByStudentId(me.id());
        return list.stream().filter(c -> c.isArchived() == archived).toList();
    }
}
