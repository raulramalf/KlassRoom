package com.klassroom.ws;

import com.klassroom.security.UserPrincipal;
import com.klassroom.service.ChatService;
import com.klassroom.web.dto.Dtos.ChatInput;
import com.klassroom.web.dto.Dtos.ChatMessageDto;
import jakarta.validation.Valid;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Controller
public class ChatWsController {
    private final ChatService chat;
    private final SimpMessagingTemplate template;

    public ChatWsController(ChatService chat, SimpMessagingTemplate template) {
        this.chat = chat;
        this.template = template;
    }

    @MessageMapping("/courses/{courseId}/chat")
    public void send(@DestinationVariable Long courseId, @Valid @Payload ChatInput input, Principal principal) {
        UserPrincipal user = (UserPrincipal) ((UsernamePasswordAuthenticationToken) principal).getPrincipal();
        ChatMessageDto saved = chat.post(courseId, user, input.content()); // valida pertenencia al curso
        template.convertAndSend("/topic/courses/" + courseId + "/chat", saved);
    }
}
