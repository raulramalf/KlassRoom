package com.klassroom.service;

import com.klassroom.domain.ChatMessage;
import com.klassroom.domain.Course;
import com.klassroom.domain.User;
import com.klassroom.repo.ChatMessageRepository;
import com.klassroom.repo.UserRepository;
import com.klassroom.security.UserPrincipal;
import com.klassroom.web.dto.Dtos.ChatMessageDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
public class ChatService {
    private final ChatMessageRepository messages;
    private final UserRepository users;
    private final CourseAccess access;

    public ChatService(ChatMessageRepository messages, UserRepository users, CourseAccess access) {
        this.messages = messages;
        this.users = users;
        this.access = access;
    }

    @Transactional(readOnly = true)
    public List<ChatMessageDto> history(Long courseId, UserPrincipal user) {
        access.requireMember(courseId, user);
        List<ChatMessage> latest = new ArrayList<>(messages.findTop100ByCourseIdOrderByCreatedAtDesc(courseId));
        Collections.reverse(latest);
        return latest.stream().map(ChatService::toDto).toList();
    }

    @Transactional
    public ChatMessageDto post(Long courseId, UserPrincipal user, String content) {
        Course course = access.requireMember(courseId, user);
        User sender = users.getReferenceById(user.id());
        ChatMessage m = new ChatMessage();
        m.setCourse(course);
        m.setSender(sender);
        m.setContent(content.strip());
        return toDto(messages.save(m));
    }

    static ChatMessageDto toDto(ChatMessage m) {
        return new ChatMessageDto(m.getId(), m.getCourse().getId(), m.getSender().getId(),
            m.getSender().getName(), m.getContent(), m.getCreatedAt());
    }
}
