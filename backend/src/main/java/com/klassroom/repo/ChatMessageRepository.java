package com.klassroom.repo;

import com.klassroom.domain.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findTop100ByCourseIdOrderByCreatedAtDesc(Long courseId);
    List<ChatMessage> findTop6ByCourseIdInAndDeletedFalseOrderByCreatedAtDesc(java.util.Collection<Long> courseIds);
    @Query("select x.createdAt from ChatMessage x where x.createdAt >= :since and x.deleted = false")
    java.util.List<java.time.Instant> messageTimes(java.time.Instant since);
}
