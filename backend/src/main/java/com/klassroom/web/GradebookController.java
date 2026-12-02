package com.klassroom.web;

import com.klassroom.domain.Assignment;
import com.klassroom.domain.Submission;
import com.klassroom.repo.AssignmentRepository;
import com.klassroom.repo.EnrollmentRepository;
import com.klassroom.repo.SubmissionRepository;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.CourseAccess;
import com.klassroom.web.dto.Dtos.*;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/courses/{courseId}")
public class GradebookController {
    private final AssignmentRepository assignments;
    private final SubmissionRepository submissions;
    private final EnrollmentRepository enrollments;
    private final CourseAccess access;

    public GradebookController(AssignmentRepository assignments, SubmissionRepository submissions,
                               EnrollmentRepository enrollments, CourseAccess access) {
        this.assignments = assignments;
        this.submissions = submissions;
        this.enrollments = enrollments;
        this.access = access;
    }

    /** Libro de calificaciones: alumnos × tareas, con medias. Solo profesor. */
    @GetMapping("/gradebook")
    @Transactional(readOnly = true)
    public GradebookDto gradebook(@PathVariable Long courseId) {
        access.requireTeacher(courseId, CurrentUser.get());
        List<Assignment> asg = assignments.findByCourseIdOrderByDueDateAsc(courseId);
        Map<String, Submission> byKey = submissions.findByAssignmentCourseId(courseId).stream()
            .collect(Collectors.toMap(s -> s.getStudent().getId() + ":" + s.getAssignment().getId(), s -> s, (a, b) -> a));
        Instant now = Instant.now();

        List<GradebookRow> rows = new ArrayList<>();
        double classSum = 0;
        int classCount = 0;
        for (var e : enrollments.findByCourseId(courseId)) {
            List<GradebookCell> cells = new ArrayList<>();
            double sum = 0;
            int graded = 0;
            for (Assignment a : asg) {
                Submission s = byKey.get(e.getStudent().getId() + ":" + a.getId());
                CellStatus st;
                if (s == null) st = a.getDueDate().isBefore(now) ? CellStatus.MISSING : CellStatus.PENDING;
                else st = s.getGrade() != null ? CellStatus.GRADED : CellStatus.SUBMITTED;
                if (st == CellStatus.GRADED && a.getMaxPoints() > 0) {
                    sum += 100.0 * s.getGrade() / a.getMaxPoints();
                    graded++;
                }
                cells.add(new GradebookCell(a.getId(), s == null ? null : s.getId(), s == null ? null : s.getGrade(), st));
            }
            Integer avg = graded == 0 ? null : (int) Math.round(sum / graded);
            if (avg != null) { classSum += avg; classCount++; }
            rows.add(new GradebookRow(e.getStudent().getId(), e.getStudent().getName(), avg, cells));
        }
        rows.sort(Comparator.comparing(r -> r.studentName().toLowerCase()));
        return new GradebookDto(
            asg.stream().map(a -> new GradebookColumn(a.getId(), a.getTitle(), a.getMaxPoints(), a.getDueDate())).toList(),
            rows, classCount == 0 ? null : (int) Math.round(classSum / classCount));
    }

    /** Mis calificaciones en este curso. Solo alumnos. */
    @GetMapping("/my-grades")
    @Transactional(readOnly = true)
    public MyGradesDto myGrades(@PathVariable Long courseId) {
        UserPrincipal me = CurrentUser.get();
        access.requireMember(courseId, me);
        if (me.isTeacher()) throw new ApiException(HttpStatus.FORBIDDEN, "Solo los alumnos tienen calificaciones propias");
        Map<Long, Submission> mine = submissions.findByAssignmentCourseIdAndStudentId(courseId, me.id()).stream()
            .collect(Collectors.toMap(s -> s.getAssignment().getId(), s -> s, (a, b) -> a));
        Instant now = Instant.now();
        double sum = 0;
        int graded = 0;
        List<MyGradeItem> items = new ArrayList<>();
        for (Assignment a : assignments.findByCourseIdOrderByDueDateAsc(courseId)) {
            Submission s = mine.get(a.getId());
            CellStatus st = s == null ? (a.getDueDate().isBefore(now) ? CellStatus.MISSING : CellStatus.PENDING)
                : s.getGrade() != null ? CellStatus.GRADED : CellStatus.SUBMITTED;
            if (st == CellStatus.GRADED && a.getMaxPoints() > 0) { sum += 100.0 * s.getGrade() / a.getMaxPoints(); graded++; }
            items.add(new MyGradeItem(a.getId(), a.getTitle(), a.getMaxPoints(), a.getDueDate(),
                a.getCompetency() == null ? null : a.getCompetency().getTitle(), st,
                s == null ? null : s.getGrade(), s == null ? null : s.getFeedback()));
        }
        return new MyGradesDto(graded == 0 ? null : (int) Math.round(sum / graded), items);
    }
}
