package com.klassroom.web;

import com.klassroom.security.CurrentUser;
import com.klassroom.service.ChatService;
import com.klassroom.web.dto.Dtos.ChatMessageDto;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/courses/{courseId}/messages")
public class ChatRestController {
    private final ChatService chat;

    public ChatRestController(ChatService chat) { this.chat = chat; }

    @GetMapping
    public List<ChatMessageDto> history(@PathVariable Long courseId) {
        return chat.history(courseId, CurrentUser.get());
    }
}
