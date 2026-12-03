package com.klassroom.web;

import com.klassroom.domain.Attachment;
import com.klassroom.domain.Course;
import com.klassroom.repo.AttachmentRepository;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.AttachmentService;
import com.klassroom.service.CourseAccess;
import com.klassroom.service.NotificationService;
import com.klassroom.web.dto.Dtos.LibraryFileDto;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/** Biblioteca de archivos del curso: la alimenta el profesor y la ven todos los miembros. */
@RestController
@RequestMapping("/api/courses/{id}/library")
public class LibraryController {
    private final AttachmentRepository repo;
    private final AttachmentService files;
    private final CourseAccess access;
    private final NotificationService notifications;

    public LibraryController(AttachmentRepository repo, AttachmentService files, CourseAccess access, NotificationService notifications) {
        this.repo = repo;
        this.files = files;
        this.access = access;
        this.notifications = notifications;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<LibraryFileDto> list(@PathVariable Long id) {
        UserPrincipal me = CurrentUser.get();
        access.requireMember(id, me);
        return repo.findByCourseIdAndLibraryTrueOrderByCreatedAtDesc(id).stream().map(LibraryController::toDto).toList();
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public LibraryFileDto upload(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
        UserPrincipal me = CurrentUser.get();
        Course course = access.requireTeacher(id, me);
        Attachment a = files.store(file, course, me, true);
        notifications.toStudents(course, "Nuevo archivo en " + course.getTitle(), a.getOriginalName(), "/courses/" + id + "/files");
        return toDto(a);
    }

    private static LibraryFileDto toDto(Attachment a) {
        return new LibraryFileDto(a.getId(), a.getOriginalName(), a.getSize(), a.getContentType(), a.getUploader().getName(), a.getCreatedAt());
    }
}
