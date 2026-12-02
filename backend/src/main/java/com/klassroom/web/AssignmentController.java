package com.klassroom.web;

import com.klassroom.domain.*;
import com.klassroom.repo.*;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.CourseAccess;
import com.klassroom.service.NotificationService;
import com.klassroom.service.PathService;
import com.klassroom.service.PathService.PathStep;
import com.klassroom.service.PathService.StepStatus;
import com.klassroom.web.dto.Dtos.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
public class AssignmentController {
    private final AssignmentRepository assignments;
    private final SubmissionRepository submissions;
    private final CompetencyRepository competencies;
    private final UserRepository users;
    private final CourseAccess access;
    private final PathService pathService;
    private final NotificationService notifications;

    public AssignmentController(AssignmentRepository assignments, SubmissionRepository submissions,
                                CompetencyRepository competencies, UserRepository users,
                                CourseAccess access, PathService pathService,
                                NotificationService notifications) {
        this.assignments = assignments;
        this.submissions = submissions;
        this.competencies = competencies;
        this.users = users;
        this.access = access;
        this.pathService = pathService;
        this.notifications = notifications;
    }

    @GetMapping("/courses/{courseId}/assignments")
    @Transactional(readOnly = true)
    public List<AssignmentDto> list(@PathVariable Long courseId) {
        UserPrincipal me = CurrentUser.get();
        Course course = access.requireMember(courseId, me);
        List<Assignment> asg = assignments.findByCourseIdOrderByDueDateAsc(courseId);
        boolean teacher = course.getTeacher().getId().equals(me.id());

        Map<Long, Submission> mine = teacher ? Map.of()
            : submissions.findByAssignmentCourseIdAndStudentId(courseId, me.id()).stream()
                .collect(Collectors.toMap(s -> s.getAssignment().getId(), Function.identity()));
        Map<Long, StepStatus> status = teacher ? Map.of() : statusByCompetency(courseId, asg, mine.values());

        return asg.stream().map(a -> {
            Long cid = a.getCompetency() == null ? null : a.getCompetency().getId();
            boolean locked = cid != null && status.get(cid) == StepStatus.LOCKED;
            Submission s = mine.get(a.getId());
            return toDto(a, locked, s == null ? null : toDto(s));
        }).toList();
    }

    @PostMapping("/courses/{courseId}/assignments")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public AssignmentDto create(@PathVariable Long courseId, @Valid @RequestBody AssignmentRequest req) {
        Course course = access.requireTeacher(courseId, CurrentUser.get());
        Assignment a = new Assignment();
        a.setCourse(course);
        a.setTitle(req.title().trim());
        a.setDescription(req.description());
        a.setDueDate(req.dueDate());
        if (req.maxPoints() != null) a.setMaxPoints(req.maxPoints());
        if (req.competencyId() != null) {
            Competency c = competencies.findById(req.competencyId())
                .filter(x -> x.getCourse().getId().equals(courseId))
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "La competencia no pertenece a este curso"));
            a.setCompetency(c);
        }
        Assignment saved = assignments.save(a);
        notifications.toStudents(course, "Nueva tarea: " + saved.getTitle(),
            course.getTitle() + " · entrega " + saved.getDueDate(), "/courses/" + courseId + "/assignments");
        return toDto(saved, false, null);
    }

    @PostMapping("/assignments/{id}/submissions")
    @Transactional
    public SubmissionDto submit(@PathVariable Long id, @Valid @RequestBody SubmissionRequest req) {
        UserPrincipal me = CurrentUser.get();
        Assignment a = assignments.findById(id)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Tarea no encontrada"));
        Course course = access.requireMember(a.getCourse().getId(), me);
        if (course.getTeacher().getId().equals(me.id())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Solo los alumnos entregan tareas");
        }

        if (a.getCompetency() != null) {
            List<Assignment> all = assignments.findByCourseIdOrderByDueDateAsc(course.getId());
            List<Submission> mine = submissions.findByAssignmentCourseIdAndStudentId(course.getId(), me.id());
            StepStatus st = statusByCompetency(course.getId(), all, mine).get(a.getCompetency().getId());
            if (st == StepStatus.LOCKED) {
                throw new ApiException(HttpStatus.FORBIDDEN,
                    "Esta tarea está bloqueada: domina primero la competencia anterior");
            }
        }

        Submission s = submissions.findByAssignmentIdAndStudentId(id, me.id()).orElseGet(Submission::new);
        if (s.getGrade() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "La entrega ya está calificada y no se puede modificar");
        }
        s.setAssignment(a);
        s.setStudent(users.getReferenceById(me.id()));
        s.setContent(req.content());
        s.setSubmittedAt(Instant.now());
        return toDto(submissions.save(s));
    }

    @GetMapping("/assignments/{id}/submissions")
    @Transactional(readOnly = true)
    public List<SubmissionDto> submissionsOf(@PathVariable Long id) {
        Assignment a = assignments.findById(id)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Tarea no encontrada"));
        access.requireTeacher(a.getCourse().getId(), CurrentUser.get());
        return submissions.findByAssignmentIdOrderBySubmittedAtAsc(id).stream().map(AssignmentController::toDto).toList();
    }

    @PutMapping("/submissions/{id}/grade")
    @Transactional
    public SubmissionDto grade(@PathVariable Long id, @Valid @RequestBody GradeRequest req) {
        Submission s = submissions.findById(id)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Entrega no encontrada"));
        access.requireTeacher(s.getAssignment().getCourse().getId(), CurrentUser.get());
        if (req.grade() > s.getAssignment().getMaxPoints()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                "La nota no puede superar " + s.getAssignment().getMaxPoints() + " puntos");
        }
        s.setGrade(req.grade());
        s.setFeedback(req.feedback());
        s.setGradedAt(Instant.now());
        Submission saved = submissions.save(s);
        Course course = s.getAssignment().getCourse();
        notifications.toUser(s.getStudent(), course, "Tarea calificada: " + s.getAssignment().getTitle(),
            "Nota " + saved.getGrade() + "/" + s.getAssignment().getMaxPoints()
                + (saved.getFeedback() != null && !saved.getFeedback().isBlank() ? " · " + saved.getFeedback() : ""),
            "/courses/" + course.getId() + "/grades");
        return toDto(saved);
    }

    // ---------- helpers ----------

    private Map<Long, StepStatus> statusByCompetency(Long courseId, List<Assignment> asg,
                                                     java.util.Collection<Submission> mine) {
        List<PathStep> steps = pathService.compute(
            competencies.findByCourseIdOrderByPositionAsc(courseId), asg, List.copyOf(mine));
        return steps.stream().collect(Collectors.toMap(s -> s.competency().getId(), PathStep::status));
    }

    private static AssignmentDto toDto(Assignment a, boolean locked, SubmissionDto sub) {
        Competency c = a.getCompetency();
        return new AssignmentDto(a.getId(), a.getTitle(), a.getDescription(), a.getDueDate(), a.getMaxPoints(),
            c == null ? null : c.getId(), c == null ? null : c.getTitle(), locked, sub);
    }

    private static SubmissionDto toDto(Submission s) {
        return new SubmissionDto(s.getId(), s.getAssignment().getId(), s.getStudent().getId(),
            s.getStudent().getName(), s.getContent(), s.getSubmittedAt(), s.getGrade(),
            s.getFeedback(), s.getGradedAt());
    }
}
