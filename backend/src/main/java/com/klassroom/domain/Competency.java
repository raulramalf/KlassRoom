package com.klassroom.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Un hito de la ruta de aprendizaje. Se desbloquea al dominar el anterior. */
@Entity
@Getter @Setter @NoArgsConstructor
public class Competency {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    private Course course;

    @Column(nullable = false)
    private String title;

    @Column(length = 2000)
    private String description;

    /** Orden dentro de la ruta (0 = primera). */
    @Column(nullable = false)
    private int position;

    /** Porcentaje medio (0-100) necesario para dar la competencia por dominada. */
    @Column(nullable = false)
    private int masteryThreshold = 70;
}
