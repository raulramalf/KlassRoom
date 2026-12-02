package com.klassroom.repo;

import com.klassroom.domain.Course;
import com.klassroom.domain.Enrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {
    boolean existsByCourseIdAndStudentId(Long courseId, Long studentId);
    List<Enrollment> findByCourseId(Long courseId);
    long countByCourseId(Long courseId);
    long deleteByCourseIdAndStudentId(Long courseId, Long studentId);

    @Query("select e.course from Enrollment e where e.student.id = :studentId order by e.enrolledAt desc")
    List<Course> findCoursesByStudentId(Long studentId);
}
