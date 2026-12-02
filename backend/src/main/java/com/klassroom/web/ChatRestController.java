package com.klassroom.web;

import com.klassroom.repo.EnrollmentRepository;
import com.klassroom.security.CurrentUser;
import com.klassroom.service.ChatService;
import com.klassroom.service.CourseAccess;
import com.klassroom.service.PresenceService;
import com.klassroom.web.dto.Dtos.*;
import jakarta.validation.Valid;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api")
public class ChatRestController {
    private final ChatService chat;
    private final CourseAccess access;
    private final EnrollmentRepository enrollments;
    private final PresenceService presence;

    public ChatRestController(ChatService chat, CourseAccess access, EnrollmentRepository enrollments, PresenceService presence) {
        this.chat = chat;
        this.access = access;
        this.enrollments = enrollments;
        this.presence = presence;
    }

    @GetMapping("/courses/{courseId}/messages")
    public List<ChatMessageDto> history(@PathVariable Long courseId) {
        return chat.history(courseId, CurrentUser.get());
    }

    @PutMapping("/messages/{id}")
    public ChatMessageDto edit(@PathVariable Long id, @Valid @RequestBody EditMessageRequest req) {
        return chat.edit(id, CurrentUser.get(), req.content());
    }

    @DeleteMapping("/messages/{id}")
    public ChatMessageDto delete(@PathVariable Long id) {
        return chat.delete(id, CurrentUser.get());
    }

    @PostMapping("/messages/{id}/reactions")
    public ChatMessageDto react(@PathVariable Long id, @Valid @RequestBody ReactionRequest req) {
        return chat.react(id, CurrentUser.get(), req.emoji());
    }

    /** Ids de los miembros del curso conectados ahora mismo. */
    @GetMapping("/courses/{courseId}/online")
    @Transactional(readOnly = true)
    public Set<Long> online(@PathVariable Long courseId) {
        var course = access.requireMember(courseId, CurrentUser.get());
        Set<Long> members = new HashSet<>();
        members.add(course.getTeacher().getId());
        enrollments.findByCourseId(courseId).forEach(e -> members.add(e.getStudent().getId()));
        Set<Long> online = presence.online();
        members.retainAll(online);
        return members;
    }
}
