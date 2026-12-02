package com.klassroom.web;

import com.klassroom.domain.*;
import com.klassroom.repo.*;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.CourseAccess;
import com.klassroom.service.NotificationService;
import com.klassroom.service.PathService;
import com.klassroom.service.PathService.StepStatus;
import com.klassroom.web.dto.Dtos.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

/** Calendario unificado (entregas + eventos de todos mis cursos) y lista de pendientes. */
@RestController
@RequestMapping("/api")
public class CalendarController {
    private final CourseAccess access;
    private final AssignmentRepository assignments;
    private final CalendarEventRepository events;
    private final SubmissionRepository submissions;
    private final CompetencyRepository competencies;
    private final PathService pathService;
    private final NotificationService notifications;

    public CalendarController(CourseAccess access, AssignmentRepository assignments, CalendarEventRepository events,
                              SubmissionRepository submissions, CompetencyRepository competencies,
                              PathService pathService, NotificationService notifications) {
        this.access = access;
        this.assignments = assignments;
        this.events = events;
        this.submissions = submissions;
        this.competencies = competencies;
        this.pathService = pathService;
        this.notifications = notifications;
    }

    @GetMapping("/calendar")
    @Transactional(readOnly = true)
    public List<CalendarItemDto> calendar(@RequestParam(required = false) Instant from,
                                          @RequestParam(required = false) Instant to) {
        UserPrincipal me = CurrentUser.get();
        Instant start = from != null ? from : Instant.now().minus(Duration.ofDays(7));
        Instant end = to != null ? to : Instant.now().plus(Duration.ofDays(60));
        if (!end.isAfter(start) || Duration.between(start, end).toDays() > 400) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Rango de fechas no válido (máximo 400 días)");
        }
        List<Course> courses = access.myCourses(me, false);
        if (courses.isEmpty()) return List.of();
        Map<Long, Course> byId = courses.stream().collect(Collectors.toMap(Course::getId, c -> c));
        Set<Long> ids = byId.keySet();

        List<CalendarItemDto> out = new ArrayList<>();
        for (Assignment a : assignments.findByCourseIdInAndDueDateBetweenOrderByDueDateAsc(ids, start, end)) {
            Course c = byId.get(a.getCourse().getId());
            out.add(new CalendarItemDto("a" + a.getId(), "ASSIGNMENT", c.getId(), c.getTitle(), c.getColor(),
                a.getTitle(), a.getMaxPoints() + " pts", a.getDueDate(), null, a.getId()));
        }
        for (CalendarEvent e : events.findByCourseIdInAndStartsAtBetweenOrderByStartsAtAsc(ids, start, end)) {
            Course c = byId.get(e.getCourse().getId());
            out.add(new CalendarItemDto("e" + e.getId(), "EVENT", c.getId(), c.getTitle(), c.getColor(),
                e.getTitle(), e.getDescription(), e.getStartsAt(), e.getKind(), e.getId()));
        }
        out.sort(Comparator.comparing(CalendarItemDto::at));
        return out;
    }

    @PostMapping("/courses/{courseId}/events")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public CalendarItemDto createEvent(@PathVariable Long courseId, @Valid @RequestBody EventRequest req) {
        Course course = access.requireTeacher(courseId, CurrentUser.get());
        if (req.endsAt() != null && req.endsAt().isBefore(req.startsAt())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "El fin no puede ser anterior al inicio");
        }
        CalendarEvent e = new CalendarEvent();
        e.setCourse(course);
        e.setTitle(req.title().trim());
        e.setDescription(req.description());
        e.setStartsAt(req.startsAt());
        e.setEndsAt(req.endsAt());
        e.setKind(req.kind());
        e = events.save(e);
        notifications.toStudents(course, "Nuevo evento en " + course.getTitle(), e.getTitle(), "/calendar");
        return new CalendarItemDto("e" + e.getId(), "EVENT", course.getId(), course.getTitle(), course.getColor(),
            e.getTitle(), e.getDescription(), e.getStartsAt(), e.getKind(), e.getId());
    }

    @DeleteMapping("/events/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteEvent(@PathVariable Long id) {
        CalendarEvent e = events.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Evento no encontrado"));
        access.requireTeacher(e.getCourse().getId(), CurrentUser.get());
        events.delete(e);
    }

    /** Alumno: tareas por entregar (excluye las bloqueadas). Profesor: entregas por calificar. */
    @GetMapping("/todo")
    @Transactional(readOnly = true)
    public List<TodoItemDto> todo() {
        UserPrincipal me = CurrentUser.get();
        Instant now = Instant.now();
        List<TodoItemDto> out = new ArrayList<>();

        for (Course c : access.myCourses(me, false)) {
            List<Assignment> asg = assignments.findByCourseIdOrderByDueDateAsc(c.getId());
            if (me.isTeacher()) {
                Map<Long, Long> pending = submissions.findByAssignmentCourseId(c.getId()).stream()
                    .filter(s -> s.getGrade() == null)
                    .collect(Collectors.groupingBy(s -> s.getAssignment().getId(), Collectors.counting()));
                for (Assignment a : asg) {
                    long n = pending.getOrDefault(a.getId(), 0L);
                    if (n > 0) out.add(new TodoItemDto("GRADE", c.getId(), c.getTitle(), c.getColor(), a.getId(),
                        a.getTitle(), a.getDueDate(), false, (int) n));
                }
            } else {
                List<Submission> mine = submissions.findByAssignmentCourseIdAndStudentId(c.getId(), me.id());
                Set<Long> submitted = mine.stream().map(s -> s.getAssignment().getId()).collect(Collectors.toSet());
                Set<Long> locked = pathService.compute(competencies.findByCourseIdOrderByPositionAsc(c.getId()), asg, mine)
                    .stream().filter(st -> st.status() == StepStatus.LOCKED)
                    .map(st -> st.competency().getId()).collect(Collectors.toSet());
                for (Assignment a : asg) {
                    if (submitted.contains(a.getId())) continue;
                    if (a.getCompetency() != null && locked.contains(a.getCompetency().getId())) continue;
                    out.add(new TodoItemDto("SUBMIT", c.getId(), c.getTitle(), c.getColor(), a.getId(),
                        a.getTitle(), a.getDueDate(), a.getDueDate().isBefore(now), 0));
                }
            }
        }
        out.sort(Comparator.comparing(TodoItemDto::dueDate));
        return out;
    }
}
