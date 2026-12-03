package com.klassroom.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/** Carpeta de la biblioteca de un curso. Admite subcarpetas (hasta {@link #MAX_DEPTH} niveles). */
@Entity
@Table(indexes = @Index(columnList = "course_id"))
@Getter @Setter @NoArgsConstructor
public class LibraryFolder {
    public static final int MAX_DEPTH = 3;

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    private Course course;

    /** Carpeta madre; nulo = está en la raíz. */
    @ManyToOne
    private LibraryFolder parent;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();
}
