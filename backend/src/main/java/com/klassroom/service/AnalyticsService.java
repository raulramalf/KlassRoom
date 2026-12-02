package com.klassroom.service;

import com.klassroom.domain.Assignment;
import com.klassroom.domain.Competency;
import com.klassroom.domain.Submission;
import com.klassroom.domain.User;
import com.klassroom.repo.AssignmentRepository;
import com.klassroom.repo.CompetencyRepository;
import com.klassroom.repo.EnrollmentRepository;
import com.klassroom.repo.SubmissionRepository;
import com.klassroom.web.dto.Dtos.RiskDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** Indicador de riesgo por alumno de un curso (usado por la pestaña de riesgo y por el resumen del inicio). */
@Service
public class AnalyticsService {
    private final AssignmentRepository assignments;
    private final CompetencyRepository competencies;
    private final SubmissionRepository submissions;
    private final EnrollmentRepository enrollments;
    private final PathService pathService;
    private final RiskService riskService;

    public AnalyticsService(AssignmentRepository assignments, CompetencyRepository competencies, SubmissionRepository submissions,
                            EnrollmentRepository enrollments, PathService pathService, RiskService riskService) {
        this.assignments = assignments;
        this.competencies = competencies;
        this.submissions = submissions;
        this.enrollments = enrollments;
        this.pathService = pathService;
        this.riskService = riskService;
    }

    @Transactional(readOnly = true)
    public List<RiskDto> risk(Long courseId) {
        List<Assignment> asg = assignments.findByCourseIdOrderByDueDateAsc(courseId);
        List<Competency> comps = competencies.findByCourseIdOrderByPositionAsc(courseId);
        Map<Long, List<Submission>> byStudent = submissions.findByAssignmentCourseId(courseId).stream()
            .collect(Collectors.groupingBy(s -> s.getStudent().getId()));
        Instant now = Instant.now();

        return enrollments.findByCourseId(courseId).stream()
            .map(e -> {
                User st = e.getStudent();
                List<Submission> subs = byStudent.getOrDefault(st.getId(), List.of());
                // Las tareas bloqueadas para el alumno no cuentan como "sin entregar".
                Set<Long> locked = pathService.compute(comps, asg, subs).stream()
                    .filter(step -> step.status() == PathService.StepStatus.LOCKED)
                    .map(step -> step.competency().getId()).collect(Collectors.toSet());
                List<Assignment> reachable = asg.stream()
                    .filter(a -> a.getCompetency() == null || !locked.contains(a.getCompetency().getId())).toList();
                var r = riskService.compute(now, e.getEnrolledAt(), reachable, subs);
                return new RiskDto(st.getId(), st.getName(), r.score(), r.level(), r.avgGradePercent(),
                    r.overdueCount(), r.missingCount(), r.daysSinceActivity(), r.factors());
            })
            .sorted(Comparator.comparingInt(RiskDto::riskScore).reversed())
            .toList();
    }
}
