package com.klassroom.web;

import com.klassroom.domain.User;
import com.klassroom.repo.EnrollmentRepository;
import com.klassroom.repo.UserRepository;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.AttachmentService;
import com.klassroom.service.AttachmentService.StoredImage;
import com.klassroom.web.dto.Dtos.AvatarVersionDto;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;

/**
 * Fotos de perfil. Las ve cada persona y quienes comparten algún curso con ella (profesor ↔ alumno y entre compañeros);
 * para cualquier otra persona la foto "no existe" (404), igual que ocurre con los cursos ajenos.
 */
@RestController
@RequestMapping("/api")
public class AvatarController {
    private static final long MAX_BYTES = 2L * 1024 * 1024;

    private final UserRepository users;
    private final EnrollmentRepository enrollments;
    private final AttachmentService files;

    public AvatarController(UserRepository users, EnrollmentRepository enrollments, AttachmentService files) {
        this.users = users;
        this.enrollments = enrollments;
        this.files = files;
    }

    @PostMapping(value = "/me/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public AvatarVersionDto upload(@RequestParam("file") MultipartFile file) {
        User u = users.findById(CurrentUser.get().id()).orElseThrow();
        StoredImage img = files.storeImage(file, MAX_BYTES);
        String old = u.getAvatarName();
        u.setAvatarName(img.name());
        u.setAvatarType(img.type());
        u.setAvatarUpdatedAt(Instant.now());
        users.save(u);
        files.deleteStored(old);
        return new AvatarVersionDto(u.getAvatarUpdatedAt().toEpochMilli());
    }

    @DeleteMapping("/me/avatar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void remove() {
        User u = users.findById(CurrentUser.get().id()).orElseThrow();
        String old = u.getAvatarName();
        u.setAvatarName(null);
        u.setAvatarType(null);
        u.setAvatarUpdatedAt(null);
        users.save(u);
        files.deleteStored(old);
    }

    /** Versión de la foto de cada persona con foto que puedo ver (yo incluido). El cliente la usa para cachear y para saber a quién pedírsela. */
    @GetMapping("/avatars")
    @Transactional(readOnly = true)
    public Map<Long, Long> directory() {
        UserPrincipal me = CurrentUser.get();
        Set<User> visible = new LinkedHashSet<>();
        visible.add(users.getReferenceById(me.id()));
        if (me.isTeacher()) visible.addAll(enrollments.studentsOfTeacher(me.id()));
        else { visible.addAll(enrollments.teachersOfStudent(me.id())); visible.addAll(enrollments.classmatesOf(me.id())); }
        Map<Long, Long> out = new LinkedHashMap<>();
        for (User u : visible) if (u.hasAvatar() && u.getAvatarUpdatedAt() != null) out.put(u.getId(), u.getAvatarUpdatedAt().toEpochMilli());
        return out;
    }

    @GetMapping("/users/{id}/avatar")
    @Transactional(readOnly = true)
    public ResponseEntity<Resource> get(@PathVariable Long id) {
        UserPrincipal me = CurrentUser.get();
        User u = users.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Sin foto"));
        if (!u.hasAvatar() || !canSee(me, id)) throw new ApiException(HttpStatus.NOT_FOUND, "Sin foto");
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(u.getAvatarType()))
            .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
            .header("X-Content-Type-Options", "nosniff")
            .cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePrivate())
            .body(files.loadStored(u.getAvatarName()));
    }

    private boolean canSee(UserPrincipal me, Long otherId) {
        if (me.id().equals(otherId)) return true;
        return enrollments.existsByCourseTeacherIdAndStudentId(me.id(), otherId)
            || enrollments.existsByCourseTeacherIdAndStudentId(otherId, me.id())
            || enrollments.areClassmates(me.id(), otherId);
    }
}
