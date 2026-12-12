package com.klassroom;

import com.klassroom.config.AdminBootstrap;
import com.klassroom.domain.Role;
import com.klassroom.domain.User;
import com.klassroom.repo.UserRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/** El administrador inicial: sin contraseñas por defecto y sin ascender cuentas existentes. */
class AdminBootstrapTest {
    private final BCryptPasswordEncoder enc = new BCryptPasswordEncoder();

    @Test
    void createsOnlyWithAStrongPasswordAndNeverPromotesAnExistingAccount() throws Exception {
        UserRepository repo = mock(UserRepository.class);
        new AdminBootstrap(repo, enc, "", "", "").run(null);
        new AdminBootstrap(repo, enc, "dir@colegio.es", "corta", "").run(null);
        verify(repo, never()).save(any());

        when(repo.findByEmailIgnoreCase("dir@colegio.es")).thenReturn(Optional.empty());
        new AdminBootstrap(repo, enc, "Dir@Colegio.es", "una-clave-bastante-larga", "Dirección").run(null);
        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(repo).save(saved.capture());
        org.junit.jupiter.api.Assertions.assertEquals(Role.ADMIN, saved.getValue().getRole());
        org.junit.jupiter.api.Assertions.assertEquals("dir@colegio.es", saved.getValue().getEmail());
        org.junit.jupiter.api.Assertions.assertTrue(enc.matches("una-clave-bastante-larga", saved.getValue().getPasswordHash()));

        UserRepository other = mock(UserRepository.class);
        when(other.findByEmailIgnoreCase("alumno@colegio.es")).thenReturn(Optional.of(new User("Alumno", "alumno@colegio.es", "x", Role.STUDENT)));
        new AdminBootstrap(other, enc, "alumno@colegio.es", "una-clave-bastante-larga", "").run(null);
        verify(other, never()).save(any());
    }
}
