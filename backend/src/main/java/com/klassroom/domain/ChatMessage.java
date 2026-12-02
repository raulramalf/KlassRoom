package com.klassroom.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(indexes = @Index(columnList = "course_id, createdAt"))
@Getter @Setter @NoArgsConstructor
public class ChatMessage {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    private Course course;

    @ManyToOne(optional = false)
    private User sender;

    @Column(nullable = false, length = 2000)
    private String content;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    private Instant editedAt;

    /** Borrado lógico: el mensaje se conserva pero su contenido ya no se muestra. */
    @Column(nullable = false)
    private boolean deleted = false;

    @ManyToOne
    private ChatMessage replyTo;
}
