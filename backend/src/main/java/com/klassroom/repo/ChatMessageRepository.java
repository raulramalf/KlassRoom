package com.klassroom.repo;

import com.klassroom.domain.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findTop100ByCourseIdOrderByCreatedAtDesc(Long courseId);
}
