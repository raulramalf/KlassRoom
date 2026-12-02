package com.klassroom.service;

import com.klassroom.domain.Assignment;
import com.klassroom.domain.Submission;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/**
 * Línea base de analítica de riesgo: una heurística transparente y explicable
 * (no es machine learning todavía). Pensada para ser sustituida por un modelo entrenado
 * manteniendo el mismo contrato de salida.
 *
 * riesgo = 45·tareas_vencidas_sin_entregar + 40·déficit_de_nota(vs 70%) + 15·inactividad(14 días)
 */
@Service
public class RiskService {

    public enum RiskLevel { LOW, MEDIUM, HIGH }

    public record Risk(int score, RiskLevel level, Integer avgGradePercent, int overdueCount,
                       int missingCount, long daysSinceActivity, List<String> factors) {}

    static final double PASS_PERCENT = 70.0;
    static final long INACTIVITY_CAP_DAYS = 14;

    public Risk compute(Instant now, Instant enrolledAt, List<Assignment> assignments,
                        List<Submission> studentSubmissions) {
        List<Assignment> overdue = assignments.stream().filter(a -> a.getDueDate().isBefore(now)).toList();
        int missing = (int) overdue.stream()
            .filter(a -> studentSubmissions.stream().noneMatch(s -> Objects.equals(s.getAssignment().getId(), a.getId())))
            .count();
        double missingRate = overdue.isEmpty() ? 0 : (double) missing / overdue.size();

        double sum = 0;
        int graded = 0;
        for (Submission s : studentSubmissions) {
            if (s.getGrade() != null && s.getAssignment().getMaxPoints() > 0) {
                sum += 100.0 * s.getGrade() / s.getAssignment().getMaxPoints();
                graded++;
            }
        }
        Integer avg = graded == 0 ? null : (int) Math.round(sum / graded);
        double gradeDeficit = avg == null ? 0 : Math.max(0, (PASS_PERCENT - avg) / PASS_PERCENT);

        Instant last = enrolledAt;
        for (Submission s : studentSubmissions) {
            if (s.getSubmittedAt().isAfter(last)) last = s.getSubmittedAt();
        }
        long days = Math.max(0, Duration.between(last, now).toDays());
        double inactivity = Math.min(1.0, (double) days / INACTIVITY_CAP_DAYS);

        int score = (int) Math.round(45 * missingRate + 40 * gradeDeficit + 15 * inactivity);
        RiskLevel level = score >= 60 ? RiskLevel.HIGH : score >= 30 ? RiskLevel.MEDIUM : RiskLevel.LOW;

        List<String> factors = new ArrayList<>();
        if (missing > 0) factors.add(missing + " de " + overdue.size() + " tareas vencidas sin entregar");
        if (avg != null && avg < PASS_PERCENT) factors.add("Nota media " + avg + "% (por debajo del 70%)");
        if (days >= 7) factors.add(days + " días sin actividad");

        return new Risk(score, level, avg, overdue.size(), missing, days, factors);
    }
}
