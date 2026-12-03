package com.klassroom.ws;

import com.klassroom.security.UserPrincipal;
import com.klassroom.service.ChatService;
import com.klassroom.service.CourseAccess;
import com.klassroom.web.dto.Dtos.ChatInput;
import com.klassroom.web.dto.Dtos.TypingDto;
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
    private final CourseAccess access;
    private final SimpMessagingTemplate template;

    public ChatWsController(ChatService chat, CourseAccess access, SimpMessagingTemplate template) {
        this.chat = chat;
        this.access = access;
        this.template = template;
    }

    /** Guarda el mensaje y lo difunde (lo hace el servicio, que comprueba la pertenencia al curso). */
    @MessageMapping("/courses/{courseId}/chat")
    public void send(@DestinationVariable Long courseId, @Valid @Payload ChatInput input, Principal principal) {
        chat.post(courseId, user(principal), input.content(), input.replyToId(), input.attachmentIds());
    }

    /** Aviso efímero "X está escribiendo…" (no se guarda). */
    @MessageMapping("/courses/{courseId}/typing")
    public void typing(@DestinationVariable Long courseId, Principal principal) {
        UserPrincipal u = user(principal);
        access.requireMember(courseId, u);
        template.convertAndSend("/topic/courses/" + courseId + "/typing", new TypingDto(u.id(), u.name()));
    }

    private static UserPrincipal user(Principal principal) {
        return (UserPrincipal) ((UsernamePasswordAuthenticationToken) principal).getPrincipal();
    }
}
