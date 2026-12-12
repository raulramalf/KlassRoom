package com.klassroom.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"assignment_id", "student_id"}))
@Getter @Setter @NoArgsConstructor
public class Submission {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    private Assignment assignment;

    @ManyToOne(optional = false)
    private User student;

    @Column(nullable = false, length = 10000)
    private String content;

    @Column(nullable = false)
    private Instant submittedAt = Instant.now();

    private Integer grade;

    @Column(length = 2000)
    private String feedback;

    private Instant gradedAt;

    /** Puntos por criterio de la rúbrica (JSON, en el orden de los criterios); nulo si se calificó sin rúbrica. */
    @Column(length = 1000)
    private String rubricScores;
}
