package com.klassroom.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Getter @Setter @NoArgsConstructor
public class Course {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(length = 2000)
    private String description;

    @Column(nullable = false, unique = true, length = 12)
    private String joinCode;

    @ManyToOne(optional = false)
    private User teacher;

    /** Color de cabecera del curso (#RRGGBB). */
    @Column(nullable = false, length = 7)
    private String color = "#8C1C13";

    /** Grupo/aula, p. ej. "3ºA · Aula 12". */
    @Column(length = 80)
    private String section;

    @Column(nullable = false)
    private boolean archived = false;

    /** Sufijo secreto de la sala de reunión (no adivinable). Se genera la primera vez que se pide. */
    @Column(length = 40)
    private String meetingToken;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();
}
