package com.klassroom.web;

import com.klassroom.domain.*;
import com.klassroom.repo.*;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.AttachmentService;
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
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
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
    private final AttachmentService files;
    private final AttachmentRepository attachmentRepo;

    public AssignmentController(AssignmentRepository assignments, SubmissionRepository submissions,
                                CompetencyRepository competencies, UserRepository users,
                                CourseAccess access, PathService pathService,
                                NotificationService notifications, AttachmentService files,
                                AttachmentRepository attachmentRepo) {
        this.assignments = assignments;
        this.submissions = submissions;
        this.competencies = competencies;
        this.users = users;
        this.access = access;
        this.pathService = pathService;
        this.notifications = notifications;
        this.files = files;
        this.attachmentRepo = attachmentRepo;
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

        Map<Long, List<AttachmentDto>> aAtts = files.forAssignments(asg.stream().map(Assignment::getId).toList());
        Map<Long, List<AttachmentDto>> sAtts = files.forSubmissions(mine.values().stream().map(Submission::getId).toList());
        return asg.stream().map(a -> {
            Long cid = a.getCompetency() == null ? null : a.getCompetency().getId();
            boolean locked = cid != null && status.get(cid) == StepStatus.LOCKED;
            Submission s = mine.get(a.getId());
            return toDto(a, locked, s == null ? null : toDto(s, sAtts.getOrDefault(s.getId(), List.of())),
                aAtts.getOrDefault(a.getId(), List.of()));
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
        if (req.allowLate() != null) a.setAllowLate(req.allowLate());
        if (req.rubric() != null && !req.rubric().isEmpty()) {
            int sum = req.rubric().stream().mapToInt(RubricCriterion::points).sum();
            // Con rúbrica, los puntos de la tarea son la suma de los criterios (si se indicaron, deben coincidir).
            if (req.maxPoints() != null && req.maxPoints() != sum) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Los puntos de la rúbrica suman " + sum + " y deben coincidir con los de la tarea (" + req.maxPoints() + ")");
            }
            a.setMaxPoints(sum);
            a.setRubricJson(writeJson(req.rubric().stream().map(c -> new RubricCriterion(c.title().trim(), c.points())).toList()));
        }
        if (req.competencyId() != null) {
            Competency c = competencies.findById(req.competencyId())
                .filter(x -> x.getCourse().getId().equals(courseId))
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "La competencia no pertenece a este curso"));
            a.setCompetency(c);
        }
        Assignment saved = assignments.save(a);
        List<AttachmentDto> atts = files.link(req.attachmentIds(), course, CurrentUser.get(), att -> att.setAssignment(saved))
            .stream().map(AttachmentService::toDto).toList();
        notifications.toStudents(course, "Nueva tarea: " + saved.getTitle(),
            course.getTitle() + " · entrega " + saved.getDueDate(), "/courses/" + courseId + "/assignments");
        return toDto(saved, false, null, atts);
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

        if (!a.isAllowLate() && Instant.now().isAfter(a.getDueDate())) {
            throw new ApiException(HttpStatus.CONFLICT, "El plazo ha terminado y esta tarea no admite entregas tardías");
        }
        Submission s = submissions.findByAssignmentIdAndStudentId(id, me.id()).orElseGet(Submission::new);
        if (s.getGrade() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "La entrega ya está calificada y no se puede modificar");
        }
        boolean hasText = req.content() != null && !req.content().isBlank();
        boolean hasFiles = req.attachmentIds() != null && !req.attachmentIds().isEmpty();
        if (!hasText && !hasFiles) throw new ApiException(HttpStatus.BAD_REQUEST, "Escribe una respuesta o adjunta un archivo");
        s.setAssignment(a);
        s.setStudent(users.getReferenceById(me.id()));
        s.setContent(hasText ? req.content() : "");
        s.setSubmittedAt(Instant.now());
        Submission saved = submissions.save(s);

        // La lista de archivos es la deseada: se conservan los ya enlazados que sigan en ella y se borran los demás.
        Set<Long> wanted = new HashSet<>(hasFiles ? req.attachmentIds() : List.of());
        List<Attachment> current = attachmentRepo.findBySubmissionId(saved.getId());
        current.stream().filter(c -> !wanted.contains(c.getId())).forEach(files::delete);
        Set<Long> keep = current.stream().map(Attachment::getId).collect(Collectors.toSet());
        List<Long> fresh = wanted.stream().filter(w -> !keep.contains(w)).toList();
        files.link(fresh, course, me, att -> att.setSubmission(saved));
        List<AttachmentDto> atts = attachmentRepo.findBySubmissionId(saved.getId()).stream().map(AttachmentService::toDto).toList();
        return toDto(saved, atts);
    }

    @GetMapping("/assignments/{id}/submissions")
    @Transactional(readOnly = true)
    public List<SubmissionDto> submissionsOf(@PathVariable Long id) {
        Assignment a = assignments.findById(id)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Tarea no encontrada"));
        access.requireTeacher(a.getCourse().getId(), CurrentUser.get());
        List<Submission> list = submissions.findByAssignmentIdOrderBySubmittedAtAsc(id);
        Map<Long, List<AttachmentDto>> atts = files.forSubmissions(list.stream().map(Submission::getId).toList());
        return list.stream().map(x -> toDto(x, atts.getOrDefault(x.getId(), List.of()))).toList();
    }

    @PutMapping("/submissions/{id}/grade")
    @Transactional
    public SubmissionDto grade(@PathVariable Long id, @Valid @RequestBody GradeRequest req) {
        Submission s = submissions.findById(id)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Entrega no encontrada"));
        access.requireTeacher(s.getAssignment().getCourse().getId(), CurrentUser.get());
        List<RubricCriterion> rubric = readRubric(s.getAssignment());
        int grade;
        if (!rubric.isEmpty() && req.rubricScores() != null) {
            if (req.rubricScores().size() != rubric.size()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Indica la puntuación de cada criterio de la rúbrica");
            }
            grade = 0;
            for (int i = 0; i < rubric.size(); i++) {
                int pts = req.rubricScores().get(i);
                if (pts > rubric.get(i).points()) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "«" + rubric.get(i).title() + "» no puede superar " + rubric.get(i).points() + " puntos");
                }
                grade += pts;
            }
            s.setRubricScores(writeJson(req.rubricScores()));
        } else {
            if (req.grade() == null) throw new ApiException(HttpStatus.BAD_REQUEST, "Indica la nota");
            grade = req.grade();
            s.setRubricScores(null);
        }
        if (grade > s.getAssignment().getMaxPoints()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                "La nota no puede superar " + s.getAssignment().getMaxPoints() + " puntos");
        }
        s.setGrade(grade);
        s.setFeedback(req.feedback());
        s.setGradedAt(Instant.now());
        Submission saved = submissions.save(s);
        Course course = s.getAssignment().getCourse();
        notifications.toUser(s.getStudent(), course, "Tarea calificada: " + s.getAssignment().getTitle(),
            "Nota " + saved.getGrade() + "/" + s.getAssignment().getMaxPoints()
                + (saved.getFeedback() != null && !saved.getFeedback().isBlank() ? " · " + saved.getFeedback() : ""),
            "/courses/" + course.getId() + "/grades");
        return toDto(saved, files.forSubmissions(List.of(saved.getId())).getOrDefault(saved.getId(), List.of()));
    }

    // ---------- helpers ----------

    private static final com.fasterxml.jackson.databind.ObjectMapper JSON = new com.fasterxml.jackson.databind.ObjectMapper();

    private static String writeJson(Object o) {
        try { return JSON.writeValueAsString(o); }
        catch (com.fasterxml.jackson.core.JsonProcessingException e) { throw new IllegalStateException(e); }
    }

    private static List<RubricCriterion> readRubric(Assignment a) {
        if (a.getRubricJson() == null || a.getRubricJson().isBlank()) return List.of();
        try { return JSON.readValue(a.getRubricJson(), new com.fasterxml.jackson.core.type.TypeReference<List<RubricCriterion>>() {}); }
        catch (com.fasterxml.jackson.core.JsonProcessingException e) { return List.of(); }
    }

    private static List<Integer> readScores(Submission s) {
        if (s.getRubricScores() == null || s.getRubricScores().isBlank()) return null;
        try { return JSON.readValue(s.getRubricScores(), new com.fasterxml.jackson.core.type.TypeReference<List<Integer>>() {}); }
        catch (com.fasterxml.jackson.core.JsonProcessingException e) { return null; }
    }

    private Map<Long, StepStatus> statusByCompetency(Long courseId, List<Assignment> asg,
                                                     java.util.Collection<Submission> mine) {
        List<PathStep> steps = pathService.compute(
            competencies.findByCourseIdOrderByPositionAsc(courseId), asg, List.copyOf(mine));
        return steps.stream().collect(Collectors.toMap(s -> s.competency().getId(), PathStep::status));
    }

    private static AssignmentDto toDto(Assignment a, boolean locked, SubmissionDto sub, List<AttachmentDto> atts) {
        Competency c = a.getCompetency();
        return new AssignmentDto(a.getId(), a.getTitle(), a.getDescription(), a.getDueDate(), a.getMaxPoints(),
            c == null ? null : c.getId(), c == null ? null : c.getTitle(), locked, sub, atts, a.isAllowLate(), readRubric(a));
    }

    private static SubmissionDto toDto(Submission s, List<AttachmentDto> atts) {
        return new SubmissionDto(s.getId(), s.getAssignment().getId(), s.getStudent().getId(),
            s.getStudent().getName(), s.getContent(), s.getSubmittedAt(), s.getGrade(),
            s.getFeedback(), s.getGradedAt(), atts, readScores(s));
    }
}
