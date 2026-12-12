package com.klassroom.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/** Ajustes de la institución. Una sola fila (id = 1). */
@Entity
@Table(name = "platform_settings")
@Getter @Setter
public class PlatformSettings {
    @Id
    private Long id = 1L;

    @Column(nullable = false, length = 100)
    private String institutionName = "KlassRoom";

    /** Si es falso, el registro público está cerrado y las cuentas las crea la administración. */
    @Column(nullable = false, columnDefinition = "boolean default true")
    private boolean allowRegistration = true;

    /** Si es falso, solo la administración puede crear cuentas de profesor. */
    @Column(nullable = false, columnDefinition = "boolean default true")
    private boolean allowTeacherSignup = true;

    /** Si no es nulo, solo se admiten correos de este dominio en el registro público. */
    @Column(length = 120)
    private String allowedEmailDomain;
}
