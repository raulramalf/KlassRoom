package com.klassroom.web;

import com.klassroom.domain.*;
import com.klassroom.repo.*;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.AnalyticsService;
import com.klassroom.service.CourseAccess;
import com.klassroom.service.PathService;
import com.klassroom.service.PathService.StepStatus;
import com.klassroom.service.RiskService.RiskLevel;
import com.klassroom.web.dto.Dtos.CourseOverviewDto;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

/** Resumen por curso para el inicio: medias, asistencia, riesgo y pendientes. */
@RestController
@RequestMapping("/api/overview")
public class OverviewController {
    private final CourseAccess access;
    private final AssignmentRepository assignments;
    private final CompetencyRepository competencies;
    private final SubmissionRepository submissions;
    private final EnrollmentRepository enrollments;
    private final AttendanceRepository attendance;
    private final PathService pathService;
    private final AnalyticsService analytics;

    public OverviewController(CourseAccess access, AssignmentRepository assignments, CompetencyRepository competencies,
                              SubmissionRepository submissions, EnrollmentRepository enrollments,
                              AttendanceRepository attendance, PathService pathService, AnalyticsService analytics) {
        this.access = access;
        this.assignments = assignments;
        this.competencies = competencies;
        this.submissions = submissions;
        this.enrollments = enrollments;
        this.attendance = attendance;
        this.pathService = pathService;
        this.analytics = analytics;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<CourseOverviewDto> overview() {
        UserPrincipal me = CurrentUser.get();
        List<CourseOverviewDto> out = new ArrayList<>();
        for (Course c : access.myCourses(me, false)) out.add(me.isTeacher() ? forTeacher(c) : forStudent(c, me));
        return out;
    }

    private CourseOverviewDto forTeacher(Course c) {
        Long id = c.getId();
        int students = enrollments.findByCourseId(id).size();
        List<Submission> subs = submissions.findByAssignmentCourseId(id);

        Map<Long, double[]> perStudent = new HashMap<>(); // [suma de %, nº de notas]
        for (Submission s : subs) {
            if (s.getGrade() == null || s.getAssignment().getMaxPoints() <= 0) continue;
            double[] acc = perStudent.computeIfAbsent(s.getStudent().getId(), k -> new double[2]);
            acc[0] += 100.0 * s.getGrade() / s.getAssignment().getMaxPoints();
            acc[1]++;
        }
        Integer avg = perStudent.isEmpty() ? null
            : (int) Math.round(perStudent.values().stream().mapToDouble(a -> a[0] / a[1]).average().orElse(0));

        int toGrade = (int) subs.stream().filter(s -> s.getGrade() == null).count();
        int atRisk = (int) analytics.risk(id).stream().filter(r -> r.level() == RiskLevel.HIGH).count();
        return new CourseOverviewDto(id, c.getTitle(), c.getColor(), c.getSection(), students, avg,
            attendancePercent(attendance.findByCourseId(id)), atRisk, toGrade, 0, null);
    }

    private CourseOverviewDto forStudent(Course c, UserPrincipal me) {
        Long id = c.getId();
        List<Assignment> asg = assignments.findByCourseIdOrderByDueDateAsc(id);
        List<Submission> mine = submissions.findByAssignmentCourseIdAndStudentId(id, me.id());

        double sum = 0;
        int graded = 0;
        for (Submission s : mine) {
            if (s.getGrade() != null && s.getAssignment().getMaxPoints() > 0) { sum += 100.0 * s.getGrade() / s.getAssignment().getMaxPoints(); graded++; }
        }
        Integer avg = graded == 0 ? null : (int) Math.round(sum / graded);

        Set<Long> submitted = mine.stream().map(s -> s.getAssignment().getId()).collect(Collectors.toSet());
        Set<Long> locked = pathService.compute(competencies.findByCourseIdOrderByPositionAsc(id), asg, mine).stream()
            .filter(st -> st.status() == StepStatus.LOCKED).map(st -> st.competency().getId()).collect(Collectors.toSet());
        Instant now = Instant.now();
        List<Assignment> pending = asg.stream()
            .filter(a -> !submitted.contains(a.getId()))
            .filter(a -> a.getCompetency() == null || !locked.contains(a.getCompetency().getId())).toList();
        Instant next = pending.stream().map(Assignment::getDueDate).filter(d -> d.isAfter(now)).min(Comparator.naturalOrder()).orElse(null);

        return new CourseOverviewDto(id, c.getTitle(), c.getColor(), c.getSection(), 0, avg,
            attendancePercent(attendance.findByCourseIdAndStudentIdOrderByDateDesc(id, me.id())), 0, 0, pending.size(), next);
    }

    /** Asistencia % = (sesiones - faltas sin justificar) / sesiones. */
    private static Integer attendancePercent(List<AttendanceRecord> records) {
        if (records.isEmpty()) return null;
        long absent = records.stream().filter(r -> r.getStatus() == AttendanceStatus.ABSENT).count();
        return (int) Math.round(100.0 * (records.size() - absent) / records.size());
    }
}
