package com.klassroom.repo;

import com.klassroom.domain.Submission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface SubmissionRepository extends JpaRepository<Submission, Long> {
    Optional<Submission> findByAssignmentIdAndStudentId(Long assignmentId, Long studentId);
    List<Submission> findByAssignmentIdOrderBySubmittedAtAsc(Long assignmentId);
    List<Submission> findByAssignmentCourseId(Long courseId);
    List<Submission> findByAssignmentCourseIdAndStudentId(Long courseId, Long studentId);
    List<Submission> findTop10ByAssignmentCourseIdInOrderBySubmittedAtDesc(java.util.Collection<Long> courseIds);
    List<Submission> findTop6ByStudentIdAndGradeIsNotNullOrderByGradedAtDesc(Long studentId);
    long countByStudentId(Long studentId);
    @Query("select x.submittedAt from Submission x where x.submittedAt >= :since")
    java.util.List<java.time.Instant> submissionTimes(java.time.Instant since);
    long countByGradeIsNotNull();
    @Query("select avg(s.grade * 100.0 / s.assignment.maxPoints) from Submission s where s.grade is not null and s.assignment.maxPoints > 0")
    Double averageGradePercent();
}
