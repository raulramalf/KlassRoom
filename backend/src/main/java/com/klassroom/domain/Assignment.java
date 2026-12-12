package com.klassroom.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Getter @Setter @NoArgsConstructor
public class Assignment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    private Course course;

    /** Competencia a la que contribuye (opcional). */
    @ManyToOne
    private Competency competency;

    @Column(nullable = false)
    private String title;

    @Column(length = 4000)
    private String description;

    @Column(nullable = false)
    private Instant dueDate;

    @Column(nullable = false)
    private int maxPoints = 100;

    /** Si es falso, no se admiten entregas pasado el plazo. */
    @Column(nullable = false, columnDefinition = "boolean default true")
    private boolean allowLate = true;

    /** Rúbrica: JSON con la lista de criterios {title, points}; nulo si la tarea no usa rúbrica. */
    @Column(length = 4000)
    private String rubricJson;
}
