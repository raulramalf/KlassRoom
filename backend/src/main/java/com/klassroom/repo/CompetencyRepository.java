package com.klassroom.repo;

import com.klassroom.domain.Competency;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CompetencyRepository extends JpaRepository<Competency, Long> {
    List<Competency> findByCourseIdOrderByPositionAsc(Long courseId);
    int countByCourseId(Long courseId);
}
