package com.klassroom.repo;

import com.klassroom.domain.Course;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CourseRepository extends JpaRepository<Course, Long> {
    Optional<Course> findByJoinCode(String joinCode);
    boolean existsByJoinCode(String joinCode);
    List<Course> findByTeacherIdOrderByCreatedAtDesc(Long teacherId);
}
