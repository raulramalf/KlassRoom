package com.klassroom.repo;

import com.klassroom.domain.Attachment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface AttachmentRepository extends JpaRepository<Attachment, Long> {
    List<Attachment> findByPostIdIn(Collection<Long> ids);
    List<Attachment> findByAssignmentIdIn(Collection<Long> ids);
    List<Attachment> findBySubmissionIdIn(Collection<Long> ids);
    List<Attachment> findByPostId(Long id);
    List<Attachment> findBySubmissionId(Long id);
    long countByCourseIdAndUploaderIdAndLibraryFalseAndPostIsNullAndAssignmentIsNullAndSubmissionIsNull(Long courseId, Long uploaderId);
    List<Attachment> findByCourseIdAndLibraryTrueOrderByCreatedAtDesc(Long courseId);
    long countByCourseIdAndLibraryTrue(Long courseId);
}
