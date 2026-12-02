package com.klassroom;

import com.klassroom.domain.Assignment;
import com.klassroom.domain.Submission;
import com.klassroom.service.RiskService;
import com.klassroom.service.RiskService.RiskLevel;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class RiskServiceTest {
    private final RiskService service = new RiskService();
    private final Instant now = Instant.parse("2026-06-01T12:00:00Z");

    private Assignment asg(long id, int dueDaysFromNow) {
        Assignment a = new Assignment();
        a.setId(id); a.setMaxPoints(100); a.setDueDate(now.plus(Duration.ofDays(dueDaysFromNow)));
        return a;
    }

    private Submission sub(Assignment a, int grade, int daysAgo) {
        Submission s = new Submission();
        s.setAssignment(a); s.setGrade(grade); s.setSubmittedAt(now.minus(Duration.ofDays(daysAgo)));
        return s;
    }

    @Test
    void healthyStudentIsLowRisk() {
        var a1 = asg(1, -10); var a2 = asg(2, -5);
        var r = service.compute(now, now.minus(Duration.ofDays(30)), List.of(a1, a2),
            List.of(sub(a1, 90, 9), sub(a2, 85, 1)));
        assertThat(r.level()).isEqualTo(RiskLevel.LOW);
        assertThat(r.missingCount()).isZero();
        assertThat(r.factors()).isEmpty();
    }

    @Test
    void missingWorkLowGradesAndInactivityIsHighRisk() {
        var a1 = asg(1, -20); var a2 = asg(2, -10);
        var r = service.compute(now, now.minus(Duration.ofDays(40)), List.of(a1, a2),
            List.of(sub(a1, 30, 20)));
        assertThat(r.level()).isEqualTo(RiskLevel.HIGH);
        assertThat(r.missingCount()).isEqualTo(1);
        assertThat(r.factors()).hasSize(3);
    }

    @Test
    void futureAssignmentsDoNotCountAsMissing() {
        var r = service.compute(now, now.minus(Duration.ofDays(1)), List.of(asg(1, 5)), List.of());
        assertThat(r.overdueCount()).isZero();
        assertThat(r.missingCount()).isZero();
        assertThat(r.level()).isEqualTo(RiskLevel.LOW);
    }
}
