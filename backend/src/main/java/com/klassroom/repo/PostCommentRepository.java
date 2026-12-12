package com.klassroom.repo;

import com.klassroom.domain.PostComment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;

public interface PostCommentRepository extends JpaRepository<PostComment, Long> {
    List<PostComment> findByPostIdInOrderByCreatedAtAsc(Collection<Long> postIds);
    void deleteByPostId(Long postId);
    List<PostComment> findTop6ByPostCourseIdInOrderByCreatedAtDesc(Collection<Long> courseIds);
    @Query("select x.createdAt from PostComment x where x.createdAt >= :since")
    java.util.List<java.time.Instant> commentTimes(java.time.Instant since);
}
