package com.klassroom.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/** Mensaje privado entre un profesor y un alumno que comparten curso. */
@Entity
@Table(indexes = {@Index(columnList = "sender_id, createdAt"), @Index(columnList = "recipient_id, createdAt")})
@Getter @Setter @NoArgsConstructor
public class DirectMessage {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    private User sender;

    @ManyToOne(optional = false)
    private User recipient;

    @Column(nullable = false, length = 2000)
    private String content;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    private Instant readAt;
}
