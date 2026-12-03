package com.klassroom.service;

import com.klassroom.domain.ChatMessage;
import com.klassroom.domain.Course;
import com.klassroom.domain.MessageReaction;
import com.klassroom.repo.AttachmentRepository;
import com.klassroom.repo.ChatMessageRepository;
import com.klassroom.repo.MessageReactionRepository;
import com.klassroom.repo.UserRepository;
import com.klassroom.security.UserPrincipal;
import com.klassroom.web.ApiException;
import com.klassroom.web.dto.Dtos.*;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

/** Chat del curso: mensajes, respuestas, edición, borrado lógico y reacciones. Difunde cada cambio por STOMP. */
@Service
public class ChatService {
    /** Reacciones permitidas (lista cerrada, como en Teams). */
    public static final Set<String> EMOJI = Set.of("👍", "❤️", "😂", "🎉", "👀", "✅", "🙏", "😮");

    private final ChatMessageRepository messages;
    private final MessageReactionRepository reactions;
    private final UserRepository users;
    private final CourseAccess access;
    private final SimpMessagingTemplate template;
    private final AttachmentService files;
    private final AttachmentRepository attachments;

    /** Máximo de archivos o imágenes por mensaje. */
    static final int MAX_ATTACHMENTS = 4;

    public ChatService(ChatMessageRepository messages, MessageReactionRepository reactions, UserRepository users,
                       CourseAccess access, SimpMessagingTemplate template, AttachmentService files, AttachmentRepository attachments) {
        this.messages = messages;
        this.reactions = reactions;
        this.users = users;
        this.access = access;
        this.template = template;
        this.files = files;
        this.attachments = attachments;
    }

    @Transactional(readOnly = true)
    public List<ChatMessageDto> history(Long courseId, UserPrincipal user) {
        access.requireMember(courseId, user);
        List<ChatMessage> latest = new ArrayList<>(messages.findTop100ByCourseIdOrderByCreatedAtDesc(courseId));
        Collections.reverse(latest);
        Map<Long, List<MessageReaction>> rx = latest.isEmpty() ? Map.of()
            : reactions.findByMessageIdIn(latest.stream().map(ChatMessage::getId).toList()).stream()
                .collect(Collectors.groupingBy(r -> r.getMessage().getId()));
        Map<Long, List<AttachmentDto>> att = files.forMessages(latest.stream().map(ChatMessage::getId).toList());
        return latest.stream().map(m -> dto(m, rx.getOrDefault(m.getId(), List.of()), att.getOrDefault(m.getId(), List.of()))).toList();
    }

    @Transactional
    public ChatMessageDto post(Long courseId, UserPrincipal user, String content, Long replyToId, List<Long> attachmentIds) {
        Course course = access.requireMember(courseId, user);
        String text = content == null ? "" : content.strip();
        List<Long> ids = attachmentIds == null ? List.of() : attachmentIds;
        if (text.isEmpty() && ids.isEmpty()) throw new ApiException(HttpStatus.BAD_REQUEST, "El mensaje está vacío");
        if (ids.size() > MAX_ATTACHMENTS) throw new ApiException(HttpStatus.BAD_REQUEST, "Máximo %d archivos por mensaje".formatted(MAX_ATTACHMENTS));
        ChatMessage m = new ChatMessage();
        m.setCourse(course);
        m.setSender(users.getReferenceById(user.id()));
        m.setContent(text);
        if (replyToId != null) {
            ChatMessage parent = messages.findById(replyToId)
                .filter(p -> p.getCourse().getId().equals(courseId))
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "El mensaje al que respondes no existe"));
            m.setReplyTo(parent);
        }
        ChatMessage saved = messages.save(m);
        // Los archivos subidos antes (pendientes, del propio usuario y de este curso) pasan a ser del mensaje.
        List<AttachmentDto> atts = files.link(ids, course, user, a -> a.setMessage(saved)).stream().map(AttachmentService::toDto).toList();
        ChatMessageDto out = dto(saved, List.of(), atts);
        publish("CREATED", out);
        return out;
    }

    @Transactional
    public ChatMessageDto edit(Long id, UserPrincipal user, String content) {
        ChatMessage m = find(id, user);
        if (m.isDeleted()) throw new ApiException(HttpStatus.CONFLICT, "El mensaje fue eliminado");
        if (!m.getSender().getId().equals(user.id())) throw new ApiException(HttpStatus.FORBIDDEN, "Solo puedes editar tus mensajes");
        m.setContent(content.strip());
        m.setEditedAt(Instant.now());
        return changed(m);
    }

    @Transactional
    public ChatMessageDto delete(Long id, UserPrincipal user) {
        ChatMessage m = find(id, user);
        boolean owner = m.getSender().getId().equals(user.id());
        boolean teacher = m.getCourse().getTeacher().getId().equals(user.id());
        if (!owner && !teacher) throw new ApiException(HttpStatus.FORBIDDEN, "No puedes borrar este mensaje");
        m.setDeleted(true);
        m.setContent("");
        // Un mensaje borrado no debe conservar sus archivos en el disco.
        attachments.findByMessageId(m.getId()).forEach(files::delete);
        return changed(m);
    }

    /** Añade la reacción o la quita si ya estaba (alternar). */
    @Transactional
    public ChatMessageDto react(Long id, UserPrincipal user, String emoji) {
        if (!EMOJI.contains(emoji)) throw new ApiException(HttpStatus.BAD_REQUEST, "Reacción no permitida");
        ChatMessage m = find(id, user);
        if (m.isDeleted()) throw new ApiException(HttpStatus.CONFLICT, "El mensaje fue eliminado");
        reactions.findByMessageIdAndUserIdAndEmoji(id, user.id(), emoji).ifPresentOrElse(reactions::delete, () -> {
            MessageReaction r = new MessageReaction();
            r.setMessage(m);
            r.setUser(users.getReferenceById(user.id()));
            r.setEmoji(emoji);
            reactions.save(r);
        });
        reactions.flush();
        return changed(m);
    }

    private ChatMessage find(Long id, UserPrincipal user) {
        ChatMessage m = messages.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Mensaje no encontrado"));
        access.requireMember(m.getCourse().getId(), user);
        return m;
    }

    private ChatMessageDto changed(ChatMessage m) {
        ChatMessage saved = messages.save(m);
        ChatMessageDto out = dto(saved, reactions.findByMessageId(m.getId()), files.forMessages(List.of(m.getId())).getOrDefault(m.getId(), List.of()));
        publish("UPDATED", out);
        return out;
    }

    private void publish(String type, ChatMessageDto m) {
        template.convertAndSend("/topic/courses/" + m.courseId() + "/chat", new ChatEvent(type, m));
    }

    private static ChatMessageDto dto(ChatMessage m, List<MessageReaction> rx, List<AttachmentDto> atts) {
        ReplyDto reply = null;
        if (m.getReplyTo() != null) {
            ChatMessage p = m.getReplyTo();
            String preview = p.isDeleted() ? "Mensaje eliminado" : p.getContent().length() > 90 ? p.getContent().substring(0, 89) + "…" : p.getContent();
            reply = new ReplyDto(p.getId(), p.getSender().getName(), preview);
        }
        Map<String, List<Long>> byEmoji = new LinkedHashMap<>();
        for (MessageReaction r : rx) byEmoji.computeIfAbsent(r.getEmoji(), k -> new ArrayList<>()).add(r.getUser().getId());
        List<ReactionDto> reactionDtos = byEmoji.entrySet().stream().map(e -> new ReactionDto(e.getKey(), e.getValue())).toList();
        return new ChatMessageDto(m.getId(), m.getCourse().getId(), m.getSender().getId(), m.getSender().getName(),
            m.isDeleted() ? "" : m.getContent(), m.getCreatedAt(), m.getEditedAt(), m.isDeleted(), reply, reactionDtos,
            m.isDeleted() ? List.of() : atts);
    }
}
