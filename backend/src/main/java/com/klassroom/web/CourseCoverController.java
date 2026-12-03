package com.klassroom.web;

import com.klassroom.domain.Course;
import com.klassroom.repo.CourseRepository;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.AttachmentService;
import com.klassroom.service.AttachmentService.StoredImage;
import com.klassroom.service.CourseAccess;
import com.klassroom.web.dto.Dtos.CoverDto;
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

/** Imagen de portada del curso: la sube y quita el profesor; la ven los miembros. */
@RestController
@RequestMapping("/api/courses/{id}/cover")
public class CourseCoverController {
    private final CourseRepository courses;
    private final AttachmentService files;
    private final CourseAccess access;

    public CourseCoverController(CourseRepository courses, AttachmentService files, CourseAccess access) {
        this.courses = courses;
        this.files = files;
        this.access = access;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public CoverDto upload(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
        UserPrincipal me = CurrentUser.get();
        Course c = access.requireTeacher(id, me);
        StoredImage img = files.storeImage(file);
        String old = c.getCoverName();
        c.setCoverName(img.name());
        c.setCoverType(img.type());
        c.setCoverUpdatedAt(Instant.now());
        courses.save(c);
        files.deleteStored(old);
        return new CoverDto(c.getCoverUpdatedAt().toEpochMilli());
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void remove(@PathVariable Long id) {
        UserPrincipal me = CurrentUser.get();
        Course c = access.requireTeacher(id, me);
        String old = c.getCoverName();
        c.setCoverName(null);
        c.setCoverType(null);
        c.setCoverUpdatedAt(null);
        courses.save(c);
        files.deleteStored(old);
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<Resource> get(@PathVariable Long id) {
        UserPrincipal me = CurrentUser.get();
        Course c = access.requireMember(id, me);
        if (!c.hasCover()) throw new ApiException(HttpStatus.NOT_FOUND, "El curso no tiene portada");
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(c.getCoverType()))
            .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
            .header("X-Content-Type-Options", "nosniff")
            // La URL del cliente incluye la versión (?v=), así que puede cachearse un día sin servir una portada vieja.
            .cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePrivate())
            .body(files.loadStored(c.getCoverName()));
    }
}
