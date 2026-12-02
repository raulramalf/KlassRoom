package com.klassroom.repo;

import com.klassroom.domain.Assignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

public interface AssignmentRepository extends JpaRepository<Assignment, Long> {
    List<Assignment> findByCourseIdOrderByDueDateAsc(Long courseId);
    List<Assignment> findByCourseIdInAndDueDateBetweenOrderByDueDateAsc(Collection<Long> courseIds, Instant from, Instant to);
}
