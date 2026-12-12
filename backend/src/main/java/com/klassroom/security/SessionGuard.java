package com.klassroom.security;

import com.klassroom.domain.User;
import com.klassroom.repo.UserRepository;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

/**
 * Valida un token contra la base de datos en cada petición: una cuenta desactivada o borrada deja de tener
 * acceso al instante, y el rol y el nombre vigentes son los de la base, no los que lleva el token.
 */
@Service
public class SessionGuard {
    private static final Duration TOUCH_EVERY = Duration.ofMinutes(15);
    private final UserRepository users;

    public SessionGuard(UserRepository users) { this.users = users; }

    public Optional<UserPrincipal> resolve(UserPrincipal claims) {
        return users.findById(claims.id()).filter(User::isActive).map(u -> {
            Instant now = Instant.now();
            if (u.getLastSeenAt() == null || u.getLastSeenAt().isBefore(now.minus(TOUCH_EVERY))) users.touch(u.getId(), now);
            return new UserPrincipal(u.getId(), u.getEmail(), u.getName(), u.getRole());
        });
    }
}
