package com.klassroom;

import com.klassroom.domain.*;
import com.klassroom.service.PathService;
import com.klassroom.service.PathService.StepStatus;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class PathServiceTest {
    private final PathService service = new PathService();

    private Competency comp(long id, int pos, int threshold) {
        Competency c = new Competency();
        c.setId(id); c.setPosition(pos); c.setMasteryThreshold(threshold); c.setTitle("C" + id);
        return c;
    }

    private Assignment asg(long id, Competency c, int max) {
        Assignment a = new Assignment();
        a.setId(id); a.setCompetency(c); a.setMaxPoints(max); a.setDueDate(Instant.now()); a.setTitle("A" + id);
        return a;
    }

    private Submission sub(Assignment a, Integer grade) {
        Submission s = new Submission();
        s.setAssignment(a); s.setGrade(grade);
        return s;
    }

    @Test
    void firstCompetencyIsUnlockedAndRestLockedWithoutData() {
        var c1 = comp(1, 0, 70); var c2 = comp(2, 1, 70);
        var steps = service.compute(List.of(c1, c2), List.of(asg(1, c1, 100), asg(2, c2, 100)), List.of());
        assertThat(steps).extracting(s -> s.status()).containsExactly(StepStatus.UNLOCKED, StepStatus.LOCKED);
    }

    @Test
    void masteringUnlocksNextOne() {
        var c1 = comp(1, 0, 70); var c2 = comp(2, 1, 70);
        var a1 = asg(1, c1, 100); var a2 = asg(2, c2, 100);
        var steps = service.compute(List.of(c1, c2), List.of(a1, a2), List.of(sub(a1, 85)));
        assertThat(steps).extracting(s -> s.status()).containsExactly(StepStatus.MASTERED, StepStatus.UNLOCKED);
        assertThat(steps.get(0).scorePercent()).isEqualTo(85);
    }

    @Test
    void belowThresholdNeedsReinforcementAndKeepsNextLocked() {
        var c1 = comp(1, 0, 70); var c2 = comp(2, 1, 70);
        var a1 = asg(1, c1, 100);
        var steps = service.compute(List.of(c1, c2), List.of(a1, asg(2, c2, 100)), List.of(sub(a1, 50)));
        assertThat(steps).extracting(s -> s.status()).containsExactly(StepStatus.IN_PROGRESS, StepStatus.LOCKED);
    }

    @Test
    void usesPercentageOfMaxPointsAndIgnoresUngraded() {
        var c1 = comp(1, 0, 70);
        var a1 = asg(1, c1, 20); var a2 = asg(2, c1, 10);
        var steps = service.compute(List.of(c1), List.of(a1, a2), List.of(sub(a1, 16), sub(a2, null)));
        assertThat(steps.get(0).scorePercent()).isEqualTo(80);
        assertThat(steps.get(0).status()).isEqualTo(StepStatus.MASTERED);
    }
}
