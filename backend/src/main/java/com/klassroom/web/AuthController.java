package com.klassroom.web;

import com.klassroom.domain.PlatformSettings;
import com.klassroom.domain.Role;
import com.klassroom.domain.User;
import com.klassroom.service.PlatformSettingsService;
import com.klassroom.repo.UserRepository;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.JwtService;
import com.klassroom.web.dto.Dtos.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AuthController {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final PlatformSettingsService settings;

    public AuthController(UserRepository users, PasswordEncoder encoder, JwtService jwt, PlatformSettingsService settings) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
        this.settings = settings;
    }

    /** Datos públicos de la institución: la pantalla de acceso los usa para adaptar el registro. */
    @GetMapping("/auth/institution")
    public InstitutionDto institution() {
        PlatformSettings s = settings.get();
        return new InstitutionDto(s.getInstitutionName(), s.isAllowRegistration(), s.isAllowTeacherSignup(), s.getAllowedEmailDomain());
    }

    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        // El rol de administrador jamás se concede desde el registro público.
        if (req.role() == Role.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Las cuentas de administrador las crea la administración");
        }
        PlatformSettings cfg = settings.get();
        if (!cfg.isAllowRegistration()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "El registro está cerrado. Pide tu cuenta a la administración");
        }
        if (req.role() == Role.TEACHER && !cfg.isAllowTeacherSignup()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Las cuentas de profesor las crea la administración");
        }
        String domain = cfg.getAllowedEmailDomain();
        if (domain != null && !domain.isBlank() && !email.endsWith("@" + domain.toLowerCase())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Solo se admiten correos @" + domain.toLowerCase());
        }
        if (users.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe una cuenta con ese email");
        }
        User u = users.save(new User(req.name().trim(), email, encoder.encode(req.password()), req.role()));
        return new AuthResponse(jwt.generate(u), toDto(u));
    }

    @PostMapping("/auth/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        User u = users.findByEmailIgnoreCase(req.email().trim())
            .filter(x -> encoder.matches(req.password(), x.getPasswordHash()))
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Email o contraseña incorrectos"));
        // Se comprueba después de la contraseña para no revelar a un tercero qué cuentas están desactivadas.
        if (!u.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Tu cuenta está desactivada. Contacta con la administración");
        }
        u.setLastSeenAt(java.time.Instant.now());
        users.save(u);
        return new AuthResponse(jwt.generate(u), toDto(u));
    }

    @GetMapping("/me")
    public UserDto me() {
        var p = CurrentUser.get();
        return new UserDto(p.id(), p.name(), p.email(), p.role());
    }

    @PutMapping("/me")
    public AuthResponse updateProfile(@Valid @RequestBody UpdateProfileRequest req) {
        User u = users.findById(CurrentUser.get().id()).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado"));
        u.setName(req.name().trim());
        users.save(u);
        return new AuthResponse(jwt.generate(u), toDto(u)); // token nuevo con el nombre actualizado
    }

    @PutMapping("/me/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@Valid @RequestBody PasswordRequest req) {
        User u = users.findById(CurrentUser.get().id()).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado"));
        if (!encoder.matches(req.currentPassword(), u.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "La contraseña actual no es correcta");
        }
        u.setPasswordHash(encoder.encode(req.newPassword()));
        users.save(u);
    }

    private static UserDto toDto(User u) {
        return new UserDto(u.getId(), u.getName(), u.getEmail(), u.getRole());
    }
}
