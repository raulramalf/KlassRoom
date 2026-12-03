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
    private String color = "#2B3A9E";

    /** Grupo/aula, p. ej. "3ºA · Aula 12". */
    @Column(length = 80)
    private String section;

    @Column(nullable = false)
    private boolean archived = false;

    /** Enlace de Google Meet del curso (lo guarda el profesor). */
    @Column(length = 200)
    private String meetingUrl;

    /** Si los alumnos pueden proponer archivos a la biblioteca (el profesor los aprueba antes de que los vea el resto). */
    @Column(nullable = false, columnDefinition = "boolean default true")
    private boolean studentUploads = true;

    /** Imagen de portada: nombre en disco (UUID) y tipo servido. Nulos si el curso no tiene portada. */
    @Column(length = 64)
    private String coverName;

    @Column(length = 100)
    private String coverType;

    /** Cambia con cada nueva portada: el cliente lo usa para refrescar su caché. */
    private Instant coverUpdatedAt;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public boolean hasCover() { return coverName != null; }
}
