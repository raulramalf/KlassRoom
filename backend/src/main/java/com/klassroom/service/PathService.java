package com.klassroom.service;

import com.klassroom.domain.Assignment;
import com.klassroom.domain.Competency;
import com.klassroom.domain.Submission;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/**
 * Ruta de aprendizaje adaptativa: una competencia se desbloquea cuando todas las
 * anteriores están dominadas (media de las notas de sus tareas >= umbral).
 * Función pura sobre los datos, fácil de testear.
 */
@Service
public class PathService {

    public enum StepStatus {
        /** Dominada: media >= umbral. */ MASTERED,
        /** Desbloqueada con notas, pero por debajo del umbral: necesita refuerzo. */ IN_PROGRESS,
        /** Desbloqueada sin ninguna nota todavía. */ UNLOCKED,
        /** Bloqueada hasta dominar la anterior. */ LOCKED
    }

    public record PathStep(Competency competency, StepStatus status, Integer scorePercent, int assignmentCount) {}

    public List<PathStep> compute(List<Competency> competencies, List<Assignment> assignments,
                                  List<Submission> studentSubmissions) {
        List<PathStep> steps = new ArrayList<>();
        boolean previousMastered = true;

        for (Competency c : competencies) {
            List<Assignment> own = assignments.stream()
                .filter(a -> a.getCompetency() != null && Objects.equals(a.getCompetency().getId(), c.getId()))
                .toList();

            double sum = 0;
            int graded = 0;
            for (Assignment a : own) {
                for (Submission s : studentSubmissions) {
                    if (s.getGrade() != null && Objects.equals(s.getAssignment().getId(), a.getId())
                            && a.getMaxPoints() > 0) {
                        sum += 100.0 * s.getGrade() / a.getMaxPoints();
                        graded++;
                    }
                }
            }
            Integer score = graded == 0 ? null : (int) Math.round(sum / graded);
            boolean mastered = score != null && score >= c.getMasteryThreshold();

            StepStatus status;
            if (!previousMastered) status = StepStatus.LOCKED;
            else if (mastered) status = StepStatus.MASTERED;
            else if (score != null) status = StepStatus.IN_PROGRESS;
            else status = StepStatus.UNLOCKED;

            steps.add(new PathStep(c, status, status == StepStatus.LOCKED ? null : score, own.size()));
            previousMastered = previousMastered && mastered;
        }
        return steps;
    }
}
