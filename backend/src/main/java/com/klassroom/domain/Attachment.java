package com.klassroom.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/** Archivo subido a un curso. Nace "pendiente" y se enlaza a una publicación, tarea o entrega. */
@Entity
@Getter @Setter @NoArgsConstructor
public class Attachment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    private Course course;

    @ManyToOne(optional = false)
    private User uploader;

    @Column(nullable = false, length = 200)
    private String originalName;

    @Column(nullable = false, length = 100)
    private String contentType;

    @Column(nullable = false)
    private long size;

    /** Nombre en disco: UUID aleatorio, nunca derivado del nombre original. */
    @Column(nullable = false, length = 64)
    private String storedName;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    @ManyToOne
    private Announcement post;

    @ManyToOne
    private Assignment assignment;

    @ManyToOne
    private Submission submission;

    /** Archivo de la biblioteca del curso: lo sube el profesor y lo ven todos los miembros. */
    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean library = false;

    /** "Enlazado" = ya no es un borrador del autor (publicación, tarea, entrega o biblioteca). */
    public boolean isLinked() { return library || post != null || assignment != null || submission != null; }
}
