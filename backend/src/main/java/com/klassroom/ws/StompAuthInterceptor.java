package com.klassroom.ws;

import com.klassroom.security.JwtService;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.CourseAccess;
import com.klassroom.service.PresenceService;
import com.klassroom.web.ApiException;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Autentica el CONNECT de STOMP con el JWT y autoriza cada SUBSCRIBE:
 * solo se puede escuchar /topic/courses/{id}/chat de cursos propios.
 */
@Component
public class StompAuthInterceptor implements ChannelInterceptor {
    private static final Pattern COURSE_TOPIC = Pattern.compile("^/topic/courses/(\\d+)/(chat|typing)$");
    private static final Pattern DM_TOPIC = Pattern.compile("^/topic/users/(\\d+)/dm$");

    private final JwtService jwt;
    private final com.klassroom.security.SessionGuard guard;
    private final CourseAccess access;
    private final PresenceService presence;

    public StompAuthInterceptor(JwtService jwt, com.klassroom.security.SessionGuard guard, CourseAccess access, PresenceService presence) {
        this.jwt = jwt;
        this.guard = guard;
        this.access = access;
        this.presence = presence;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor acc = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (acc == null || acc.getCommand() == null) return message; // heartbeat

        StompCommand cmd = acc.getCommand();
        if (cmd == StompCommand.CONNECT || cmd == StompCommand.STOMP) {
            String header = acc.getFirstNativeHeader("Authorization");
            if (header == null || !header.startsWith("Bearer ")) {
                throw new MessagingException("Falta el token de autenticación");
            }
            UserPrincipal p = jwt.parse(header.substring(7)).flatMap(guard::resolve)
                .orElseThrow(() -> new MessagingException("Token no válido"));
            acc.setUser(new UsernamePasswordAuthenticationToken(
                p, null, List.of(new SimpleGrantedAuthority("ROLE_" + p.role().name()))));
            presence.connected(acc.getSessionId(), p.id());
        } else if (cmd == StompCommand.SUBSCRIBE) {
            UserPrincipal p = principal(acc);
            String dest = acc.getDestination() == null ? "" : acc.getDestination();
            Matcher course = COURSE_TOPIC.matcher(dest);
            Matcher dm = DM_TOPIC.matcher(dest);
            if (course.matches()) {
                try {
                    access.requireMember(Long.valueOf(course.group(1)), p);
                } catch (ApiException e) {
                    throw new MessagingException("No perteneces a este curso");
                }
            } else if (dm.matches()) {
                // Cada usuario solo puede escuchar su propio buzón de mensajes privados.
                if (!Long.valueOf(dm.group(1)).equals(p.id())) throw new MessagingException("Destino no permitido");
            } else {
                throw new MessagingException("Destino no permitido");
            }
        } else if (cmd == StompCommand.SEND) {
            principal(acc);
        }
        return message;
    }

    static UserPrincipal principal(StompHeaderAccessor acc) {
        if (acc.getUser() instanceof UsernamePasswordAuthenticationToken t && t.getPrincipal() instanceof UserPrincipal p) {
            return p;
        }
        throw new MessagingException("No autenticado");
    }
}
