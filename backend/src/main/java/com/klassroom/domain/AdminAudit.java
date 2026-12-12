package com.klassroom.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

/** Registro de las acciones administrativas (quién hizo qué y sobre qué). */
@Entity
@Table(name = "admin_audit", indexes = @Index(columnList = "createdAt"))
@Getter @NoArgsConstructor
public class AdminAudit {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long actorId;

    @Column(nullable = false, length = 100)
    private String actorName;

    /** Código de la acción, por ejemplo USER_DEACTIVATED. */
    @Column(nullable = false, length = 40)
    private String action;

    @Column(length = 200)
    private String targetLabel;

    @Column(length = 300)
    private String detail;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public AdminAudit(Long actorId, String actorName, String action, String targetLabel, String detail) {
        this.actorId = actorId;
        this.actorName = actorName;
        this.action = action;
        this.targetLabel = targetLabel;
        this.detail = detail;
    }
}
