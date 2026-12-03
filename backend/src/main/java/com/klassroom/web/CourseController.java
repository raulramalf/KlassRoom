package com.klassroom.web;

import com.klassroom.domain.*;
import com.klassroom.repo.*;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.CourseAccess;
import com.klassroom.service.PathService;
import com.klassroom.service.RiskService;
import com.klassroom.web.dto.Dtos.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/courses")
public class CourseController {
    private static final String CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final CourseRepository courses;
    private final EnrollmentRepository enrollments;
    private final CompetencyRepository competencies;
    private final AssignmentRepository assignments;
    private final SubmissionRepository submissions;
    private final UserRepository users;
    private final CourseAccess access;
    private final PathService pathService;
    private final RiskService riskService;
    private final com.klassroom.service.AnalyticsService analytics;

    public CourseController(CourseRepository courses, EnrollmentRepository enrollments,
                            CompetencyRepository competencies, AssignmentRepository assignments,
                            SubmissionRepository submissions, UserRepository users, CourseAccess access,
                            PathService pathService, RiskService riskService,
                            com.klassroom.service.AnalyticsService analytics) {
        this.courses = courses;
        this.enrollments = enrollments;
        this.competencies = competencies;
        this.assignments = assignments;
        this.submissions = submissions;
        this.users = users;
        this.access = access;
        this.pathService = pathService;
        this.riskService = riskService;
        this.analytics = analytics;
    }

    // ---------- Cursos ----------

    @GetMapping
    @Transactional(readOnly = true)
    public List<CourseDto> myCourses(@RequestParam(defaultValue = "false") boolean archived) {
        UserPrincipal me = CurrentUser.get();
        return access.myCourses(me, archived).stream().map(c -> toDto(c, me)).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public CourseDto create(@Valid @RequestBody CourseRequest req) {
        UserPrincipal me = CurrentUser.get();
        if (!me.isTeacher()) throw new ApiException(HttpStatus.FORBIDDEN, "Solo los profesores pueden crear cursos");
        Course c = new Course();
        c.setTitle(req.title().trim());
        c.setDescription(req.description());
        c.setTeacher(users.getReferenceById(me.id()));
        c.setJoinCode(uniqueCode());
        if (req.color() != null) c.setColor(req.color());
        c.setSection(req.section());
        if (req.studentUploads() != null) c.setStudentUploads(req.studentUploads());
        return toDto(courses.save(c), me);
    }

    @PostMapping("/join")
    @Transactional
    public CourseDto join(@Valid @RequestBody JoinRequest req) {
        UserPrincipal me = CurrentUser.get();
        if (me.isTeacher()) throw new ApiException(HttpStatus.FORBIDDEN, "Solo los alumnos pueden unirse a un curso");
        Course c = courses.findByJoinCode(req.joinCode().trim().toUpperCase())
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Código de curso no válido"));
        if (!enrollments.existsByCourseIdAndStudentId(c.getId(), me.id())) {
            enrollments.save(new Enrollment(c, users.getReferenceById(me.id())));
        }
        return toDto(c, me);
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public CourseDto get(@PathVariable Long id) {
        UserPrincipal me = CurrentUser.get();
        return toDto(access.requireMember(id, me), me);
    }

    @PutMapping("/{id}")
    @Transactional
    public CourseDto update(@PathVariable Long id, @Valid @RequestBody CourseRequest req) {
        UserPrincipal me = CurrentUser.get();
        Course c = access.requireTeacher(id, me);
        c.setTitle(req.title().trim());
        c.setDescription(req.description());
        if (req.color() != null) c.setColor(req.color());
        c.setSection(req.section());
        if (req.studentUploads() != null) c.setStudentUploads(req.studentUploads());
        return toDto(courses.save(c), me);
    }

    /** Archiva o restaura un curso (desaparece de la lista principal, no se borra nada). */
    @PostMapping("/{id}/archive")
    @Transactional
    public CourseDto archive(@PathVariable Long id, @RequestParam(defaultValue = "true") boolean value) {
        UserPrincipal me = CurrentUser.get();
        Course c = access.requireTeacher(id, me);
        c.setArchived(value);
        return toDto(courses.save(c), me);
    }

    // ---------- Ruta de aprendizaje ----------

    @GetMapping("/{id}/path")
    @Transactional(readOnly = true)
    public List<PathStepDto> path(@PathVariable Long id) {
        UserPrincipal me = CurrentUser.get();
        Course course = access.requireMember(id, me);
        List<Competency> comps = competencies.findByCourseIdOrderByPositionAsc(id);
        List<Assignment> asg = assignments.findByCourseIdOrderByDueDateAsc(id);

        if (course.getTeacher().getId().equals(me.id())) {
            // El profesor ve la estructura completa, sin estados de alumno.
            return pathService.compute(comps, asg, List.of()).stream()
                .map(s -> new PathStepDto(s.competency().getId(), s.competency().getTitle(),
                    s.competency().getDescription(), s.competency().getPosition(),
                    s.competency().getMasteryThreshold(), PathService.StepStatus.UNLOCKED, null, s.assignmentCount()))
                .toList();
        }
        List<Submission> mine = submissions.findByAssignmentCourseIdAndStudentId(id, me.id());
        return pathService.compute(comps, asg, mine).stream()
            .map(s -> new PathStepDto(s.competency().getId(), s.competency().getTitle(),
                s.competency().getDescription(), s.competency().getPosition(),
                s.competency().getMasteryThreshold(), s.status(), s.scorePercent(), s.assignmentCount()))
            .toList();
    }

    @PostMapping("/{id}/competencies")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public PathStepDto addCompetency(@PathVariable Long id, @Valid @RequestBody CompetencyRequest req) {
        Course course = access.requireTeacher(id, CurrentUser.get());
        Competency c = new Competency();
        c.setCourse(course);
        c.setTitle(req.title().trim());
        c.setDescription(req.description());
        c.setPosition(competencies.countByCourseId(id));
        if (req.masteryThreshold() != null) c.setMasteryThreshold(req.masteryThreshold());
        c = competencies.save(c);
        return new PathStepDto(c.getId(), c.getTitle(), c.getDescription(), c.getPosition(),
            c.getMasteryThreshold(), PathService.StepStatus.UNLOCKED, null, 0);
    }

    // ---------- Analítica ----------

    @GetMapping("/{id}/analytics/risk")
    public List<RiskDto> risk(@PathVariable Long id) {
        access.requireTeacher(id, CurrentUser.get());
        return analytics.risk(id);
    }

    // ---------- helpers ----------

    private CourseDto toDto(Course c, UserPrincipal viewer) {
        boolean owner = c.getTeacher().getId().equals(viewer.id());
        return new CourseDto(c.getId(), c.getTitle(), c.getDescription(), c.getTeacher().getName(),
            owner ? c.getJoinCode() : null, enrollments.countByCourseId(c.getId()),
            c.getColor(), c.getSection(), c.isArchived(),
            c.hasCover() && c.getCoverUpdatedAt() != null ? c.getCoverUpdatedAt().toEpochMilli() : null, c.isStudentUploads());
    }

    private String uniqueCode() {
        for (int attempt = 0; attempt < 20; attempt++) {
            StringBuilder sb = new StringBuilder(6);
            for (int i = 0; i < 6; i++) sb.append(CODE_ALPHABET.charAt(RANDOM.nextInt(CODE_ALPHABET.length())));
            if (!courses.existsByJoinCode(sb.toString())) return sb.toString();
        }
        throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "No se pudo generar un código de curso");
    }
}
