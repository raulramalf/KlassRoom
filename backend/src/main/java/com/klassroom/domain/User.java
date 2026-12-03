package com.klassroom.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "users")
@Getter @Setter @NoArgsConstructor
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    /** Foto de perfil: nombre en disco (UUID) y tipo servido. Nulos si no hay foto. */
    @Column(length = 64)
    private String avatarName;

    @Column(length = 100)
    private String avatarType;

    /** Cambia con cada foto nueva: el cliente lo usa para refrescar su caché. */
    private java.time.Instant avatarUpdatedAt;

    public boolean hasAvatar() { return avatarName != null; }

    public User(String name, String email, String passwordHash, Role role) {
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
    }
}
