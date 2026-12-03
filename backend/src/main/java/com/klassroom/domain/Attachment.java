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

    @ManyToOne
    private ChatMessage message;

    /** Archivo de la biblioteca del curso: lo ven todos los miembros una vez aprobado. */
    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean library = false;

    /** Solo biblioteca: los archivos que propone un alumno nacen sin aprobar (los ven él y el profesor). */
    @Column(nullable = false, columnDefinition = "boolean default true")
    private boolean approved = true;

    /** Solo biblioteca: carpeta que lo contiene (nulo = raíz). */
    @ManyToOne
    private LibraryFolder folder;

    /** "Enlazado" = ya no es un borrador del autor (publicación, tarea, entrega, mensaje de chat o biblioteca). */
    public boolean isLinked() { return library || post != null || assignment != null || submission != null || message != null; }

    public boolean isPendingApproval() { return library && !approved; }
}
