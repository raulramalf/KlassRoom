package com.klassroom.web;

import com.klassroom.domain.DirectMessage;
import com.klassroom.domain.Role;
import com.klassroom.domain.User;
import com.klassroom.repo.DirectMessageRepository;
import com.klassroom.repo.EnrollmentRepository;
import com.klassroom.repo.UserRepository;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.web.dto.Dtos.*;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

/**
 * Mensajes privados. Solo entre un profesor y un alumno que comparten un curso
 * (no hay mensajes alumno-alumno: decisión de seguridad infantil por defecto).
 */
@RestController
@RequestMapping("/api/dm")
public class DmController {
    private final DirectMessageRepository dms;
    private final UserRepository users;
    private final EnrollmentRepository enrollments;
    private final SimpMessagingTemplate template;

    public DmController(DirectMessageRepository dms, UserRepository users, EnrollmentRepository enrollments,
                        SimpMessagingTemplate template) {
        this.dms = dms;
        this.users = users;
        this.enrollments = enrollments;
        this.template = template;
    }

    @GetMapping("/conversations")
    @Transactional(readOnly = true)
    public List<ConversationDto> conversations() {
        UserPrincipal me = CurrentUser.get();
        List<User> contacts = me.isTeacher() ? enrollments.studentsOfTeacher(me.id()) : enrollments.teachersOfStudent(me.id());

        Map<Long, DirectMessage> last = new HashMap<>();
        for (DirectMessage m : dms.recent(me.id(), PageRequest.of(0, 500))) { // vienen de más nuevo a más antiguo
            Long other = m.getSender().getId().equals(me.id()) ? m.getRecipient().getId() : m.getSender().getId();
            last.putIfAbsent(other, m);
        }
        Map<Long, Long> unread = new HashMap<>();
        for (Object[] row : dms.unreadBySender(me.id())) unread.put((Long) row[0], (Long) row[1]);

        return contacts.stream()
            .map(u -> {
                DirectMessage m = last.get(u.getId());
                return new ConversationDto(toDto(u), m == null ? null : preview(m.getContent()),
                    m == null ? null : m.getCreatedAt(), unread.getOrDefault(u.getId(), 0L));
            })
            .sorted(Comparator.comparing(ConversationDto::lastAt, Comparator.nullsLast(Comparator.reverseOrder()))
                .thenComparing(c -> c.user().name().toLowerCase()))
            .toList();
    }

    @GetMapping("/unread")
    @Transactional(readOnly = true)
    public UnreadDto unread() {
        return new UnreadDto(dms.countByRecipientIdAndReadAtIsNull(CurrentUser.get().id()));
    }

    /** Hilo con otra persona; al abrirlo se marcan como leídos sus mensajes. */
    @GetMapping("/{userId}")
    @Transactional
    public List<DmDto> thread(@PathVariable Long userId) {
        UserPrincipal me = CurrentUser.get();
        requireContact(me, userId);
        dms.markRead(me.id(), userId, Instant.now());
        List<DirectMessage> list = new ArrayList<>(dms.thread(me.id(), userId, PageRequest.of(0, 100)));
        Collections.reverse(list);
        return list.stream().map(DmController::toDto).toList();
    }

    @PostMapping("/{userId}")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public DmDto send(@PathVariable Long userId, @Valid @RequestBody DmRequest req) {
        UserPrincipal me = CurrentUser.get();
        User other = requireContact(me, userId);
        DirectMessage m = new DirectMessage();
        m.setSender(users.getReferenceById(me.id()));
        m.setRecipient(other);
        m.setContent(req.content().strip());
        DmDto out = toDto(dms.save(m));
        template.convertAndSend("/topic/users/" + userId + "/dm", out);
        template.convertAndSend("/topic/users/" + me.id() + "/dm", out); // otras pestañas del remitente
        return out;
    }

    private User requireContact(UserPrincipal me, Long otherId) {
        User other = users.findById(otherId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
        boolean differentRoles = (other.getRole() == Role.TEACHER) != me.isTeacher();
        Long teacherId = me.isTeacher() ? me.id() : otherId;
        Long studentId = me.isTeacher() ? otherId : me.id();
        if (!differentRoles || !enrollments.existsByCourseTeacherIdAndStudentId(teacherId, studentId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Solo puedes escribir a profesores y alumnos con los que compartes un curso");
        }
        return other;
    }

    private static String preview(String s) { return s.length() > 80 ? s.substring(0, 79) + "…" : s; }

    private static UserDto toDto(User u) { return new UserDto(u.getId(), u.getName(), u.getEmail(), u.getRole()); }

    private static DmDto toDto(DirectMessage m) {
        return new DmDto(m.getId(), m.getSender().getId(), m.getRecipient().getId(), m.getContent(), m.getCreatedAt(), m.getReadAt());
    }
}
