package com.klassroom.web;

import com.klassroom.domain.Attachment;
import com.klassroom.domain.Course;
import com.klassroom.repo.AttachmentRepository;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.AttachmentService;
import com.klassroom.service.CourseAccess;
import com.klassroom.service.NotificationService;
import com.klassroom.web.dto.Dtos.AttachmentDto;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api")
public class FileController {
    private final AttachmentRepository repo;
    private final AttachmentService files;
    private final CourseAccess access;
    private final NotificationService notifications;

    public FileController(AttachmentRepository repo, AttachmentService files, CourseAccess access, NotificationService notifications) {
        this.repo = repo;
        this.files = files;
        this.access = access;
        this.notifications = notifications;
    }

    /** Sube un archivo al curso. Queda pendiente hasta enlazarlo a una publicación, tarea o entrega. */
    @PostMapping(value = "/courses/{courseId}/files", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public AttachmentDto upload(@PathVariable Long courseId, @RequestParam("file") MultipartFile file) {
        UserPrincipal me = CurrentUser.get();
        Course course = access.requireMember(courseId, me);
        return AttachmentService.toDto(files.store(file, course, me));
    }

    @GetMapping("/files/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<Resource> download(@PathVariable Long id) {
        UserPrincipal me = CurrentUser.get();
        Attachment a = repo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Archivo no encontrado"));
        Course course = access.requireMember(a.getCourse().getId(), me);
        boolean teacher = course.getTeacher().getId().equals(me.id());

        if (a.getSubmission() != null) {
            // Las entregas son privadas: solo su autor y el profesor.
            if (!teacher && !a.getSubmission().getStudent().getId().equals(me.id())) {
                throw new ApiException(HttpStatus.NOT_FOUND, "Archivo no encontrado");
            }
        } else if (a.isPendingApproval()) {
            // Archivo propuesto por un alumno y aún sin aprobar: solo él y el profesor.
            if (!teacher && !a.getUploader().getId().equals(me.id())) throw new ApiException(HttpStatus.NOT_FOUND, "Archivo no encontrado");
        } else if (!a.isLinked() && !a.getUploader().getId().equals(me.id())) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Archivo no encontrado");
        }

        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(a.getContentType()))
            .contentLength(a.getSize())
            .header(HttpHeaders.CONTENT_DISPOSITION,
                ContentDisposition.attachment().filename(a.getOriginalName(), StandardCharsets.UTF_8).build().toString())
            .header("X-Content-Type-Options", "nosniff")
            .header(HttpHeaders.CACHE_CONTROL, "private, max-age=300")
            .body(files.load(a));
    }

    @DeleteMapping("/files/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(@PathVariable Long id) {
        UserPrincipal me = CurrentUser.get();
        Attachment a = repo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Archivo no encontrado"));
        Course course = access.requireMember(a.getCourse().getId(), me);
        boolean teacher = course.getTeacher().getId().equals(me.id());
        boolean owner = a.getUploader().getId().equals(me.id());
        // Un alumno solo puede quitar sus archivos pendientes (borradores o propuestas sin aprobar); entregados ya no.
        if (!(teacher || (owner && (!a.isLinked() || a.isPendingApproval())))) throw new ApiException(HttpStatus.FORBIDDEN, "No puedes borrar este archivo");
        // Rechazar una propuesta de un alumno = borrarla: se le avisa.
        if (a.isPendingApproval() && teacher && !owner) {
            notifications.toUser(a.getUploader(), course, "Archivo no aprobado", "«" + a.getOriginalName() + "» no se publicó en " + course.getTitle(), "/courses/" + course.getId() + "/files");
        }
        files.delete(a);
    }
}
