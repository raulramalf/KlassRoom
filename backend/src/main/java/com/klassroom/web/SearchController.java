package com.klassroom.web;

import com.klassroom.domain.Course;
import com.klassroom.repo.*;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.CourseAccess;
import com.klassroom.web.dto.Dtos.SearchResultDto;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.*;
import java.util.stream.Collectors;

/** Búsqueda global dentro de mis cursos: cursos, publicaciones, tareas y personas. */
@RestController
@RequestMapping("/api/search")
public class SearchController {
    private static final int PER_TYPE = 6;

    private final CourseAccess access;
    private final AnnouncementRepository posts;
    private final AssignmentRepository assignments;
    private final EnrollmentRepository enrollments;
    private final CourseRepository courseRepo;

    public SearchController(CourseAccess access, AnnouncementRepository posts, AssignmentRepository assignments,
                            EnrollmentRepository enrollments, CourseRepository courseRepo) {
        this.access = access;
        this.posts = posts;
        this.assignments = assignments;
        this.enrollments = enrollments;
        this.courseRepo = courseRepo;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<SearchResultDto> search(@RequestParam String q) {
        String term = q.strip().toLowerCase(Locale.ROOT);
        if (term.length() < 2) throw new ApiException(HttpStatus.BAD_REQUEST, "Escribe al menos 2 caracteres");
        if (term.length() > 60) term = term.substring(0, 60);
        String like = "%" + term.replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";

        UserPrincipal me = CurrentUser.get();
        List<Course> mine = access.myCourses(me, false);
        if (mine.isEmpty()) return List.of();
        Map<Long, Course> byId = mine.stream().collect(Collectors.toMap(Course::getId, c -> c));
        Set<Long> ids = byId.keySet();
        PageRequest page = PageRequest.of(0, PER_TYPE);

        List<SearchResultDto> out = new ArrayList<>();
        final String t = term;
        mine.stream()
            .filter(c -> c.getTitle().toLowerCase(Locale.ROOT).contains(t) || (c.getSection() != null && c.getSection().toLowerCase(Locale.ROOT).contains(t)))
            .limit(PER_TYPE)
            .forEach(c -> out.add(new SearchResultDto("COURSE", c.getTitle(), c.getSection() == null ? c.getTeacher().getName() : c.getSection(),
                "/courses/" + c.getId() + "/stream", c.getColor())));

        posts.search(ids, like, page).forEach(a -> {
            Course c = byId.get(a.getCourse().getId());
            String title = a.getTitle() != null ? a.getTitle() : snippet(a.getContent());
            out.add(new SearchResultDto("POST", title, c.getTitle() + " · " + a.getAuthor().getName(), "/courses/" + c.getId() + "/stream", c.getColor()));
        });
        assignments.search(ids, like, page).forEach(a -> {
            Course c = byId.get(a.getCourse().getId());
            out.add(new SearchResultDto("ASSIGNMENT", a.getTitle(), c.getTitle(), "/courses/" + c.getId() + "/assignments", c.getColor()));
        });

        Set<Long> seen = new HashSet<>();
        enrollments.searchStudents(ids, like, page).forEach(e -> {
            if (!seen.add(e.getStudent().getId())) return;
            Course c = byId.get(e.getCourse().getId());
            // Para el profesor, el enlace lleva al mensaje privado; para el alumno, a la lista de personas.
            String link = me.isTeacher() ? "/messages/" + e.getStudent().getId() : "/courses/" + c.getId() + "/people";
            out.add(new SearchResultDto("PERSON", e.getStudent().getName(), "Alumno · " + c.getTitle(), link, c.getColor()));
        });
        courseRepo.searchTeachers(ids, like).forEach(tc -> {
            if (!seen.add(tc.getId()) || tc.getId().equals(me.id())) return;
            out.add(new SearchResultDto("PERSON", tc.getName(), "Profesor", "/messages/" + tc.getId(), "#8C1C13"));
        });
        return out;
    }

    private static String snippet(String s) { return s.length() > 80 ? s.substring(0, 79) + "…" : s; }
}
