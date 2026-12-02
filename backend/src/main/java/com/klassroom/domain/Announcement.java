package com.klassroom.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/** Publicación del tablón del curso (anuncio o material). */
@Entity
@Table(indexes = @Index(columnList = "course_id, createdAt"))
@Getter @Setter @NoArgsConstructor
public class Announcement {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    private Course course;

    @ManyToOne(optional = false)
    private User author;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PostType type = PostType.ANNOUNCEMENT;

    @Column(length = 150)
    private String title;

    @Column(nullable = false, length = 4000)
    private String content;

    @Column(length = 500)
    private String linkUrl;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();
}
