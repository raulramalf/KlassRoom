package com.klassroom.repo;

import com.klassroom.domain.Assignment;
import org.springframework.data.jpa.repository.JpaRepository;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

public interface AssignmentRepository extends JpaRepository<Assignment, Long> {
    List<Assignment> findByCourseIdOrderByDueDateAsc(Long courseId);
    long countByCourseIdInAndDueDateAfter(Collection<Long> courseIds, Instant after);
    List<Assignment> findByCourseIdInAndDueDateBetweenOrderByDueDateAsc(Collection<Long> courseIds, Instant from, Instant to);

    @Query("select a from Assignment a where a.course.id in :ids and (lower(a.title) like :q escape '!' or lower(coalesce(a.description, '')) like :q escape '!') order by a.dueDate desc")
    List<Assignment> search(Collection<Long> ids, String q, Pageable page);
}
