package com.klassroom.config;

import com.klassroom.domain.Role;
import com.klassroom.domain.User;
import com.klassroom.repo.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Crea el primer administrador a partir de ADMIN_EMAIL y ADMIN_PASSWORD (por ejemplo, en producción).
 * Nunca ascende una cuenta que ya existe y nunca usa una contraseña por defecto.
 */
@Component
public class AdminBootstrap implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final String email, password, name;

    public AdminBootstrap(UserRepository users, PasswordEncoder encoder,
                          @Value("${klassroom.admin.email:}") String email,
                          @Value("${klassroom.admin.password:}") String password,
                          @Value("${klassroom.admin.name:Administración}") String name) {
        this.users = users;
        this.encoder = encoder;
        this.email = email.trim().toLowerCase();
        this.password = password;
        this.name = name.isBlank() ? "Administración" : name.trim();
    }

    @Override
    public void run(ApplicationArguments args) {
        if (email.isEmpty() && password.isEmpty()) return;
        if (email.isEmpty() || password.length() < 12) {
            log.warn("ADMIN_EMAIL/ADMIN_PASSWORD ignorados: hacen falta un email y una contraseña de al menos 12 caracteres.");
            return;
        }
        var existing = users.findByEmailIgnoreCase(email);
        if (existing.isPresent()) {
            if (existing.get().getRole() != Role.ADMIN) {
                log.warn("ADMIN_EMAIL ya pertenece a una cuenta que no es de administrador: no se modifica.");
            }
            return;
        }
        users.save(new User(name, email, encoder.encode(password), Role.ADMIN));
        log.info("Administrador inicial creado: {}", email);
    }
}
