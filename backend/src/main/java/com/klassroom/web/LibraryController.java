package com.klassroom.web;

import com.klassroom.domain.Attachment;
import com.klassroom.domain.Course;
import com.klassroom.domain.LibraryFolder;
import com.klassroom.repo.AttachmentRepository;
import com.klassroom.repo.LibraryFolderRepository;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.AttachmentService;
import com.klassroom.service.CourseAccess;
import com.klassroom.service.NotificationService;
import com.klassroom.web.dto.Dtos.FolderDto;
import com.klassroom.web.dto.Dtos.FolderRequest;
import com.klassroom.web.dto.Dtos.LibraryFileDto;
import com.klassroom.web.dto.Dtos.MoveFileRequest;
import com.klassroom.web.dto.Dtos.RenameFolderRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Biblioteca de archivos del curso, con carpetas. El profesor sube y organiza; los alumnos pueden proponer archivos
 * (si el curso lo permite) y el profesor los aprueba antes de que los vea el resto.
 */
@RestController
@RequestMapping("/api")
public class LibraryController {
    private static final int MAX_STUDENT_PENDING = 10;
    private static final int MAX_FOLDERS = 100;

    private final AttachmentRepository repo;
    private final LibraryFolderRepository folders;
    private final AttachmentService files;
    private final CourseAccess access;
    private final NotificationService notifications;

    public LibraryController(AttachmentRepository repo, LibraryFolderRepository folders, AttachmentService files,
                             CourseAccess access, NotificationService notifications) {
        this.repo = repo;
        this.folders = folders;
        this.files = files;
        this.access = access;
        this.notifications = notifications;
    }

    // ---------- archivos ----------

    /** Archivos de la biblioteca: los aprobados, más los propios pendientes (el profesor ve todos). */
    @GetMapping("/courses/{id}/library")
    @Transactional(readOnly = true)
    public List<LibraryFileDto> list(@PathVariable Long id) {
        UserPrincipal me = CurrentUser.get();
        Course course = access.requireMember(id, me);
        boolean teacher = isTeacher(course, me);
        return repo.findByCourseIdAndLibraryTrueOrderByCreatedAtDesc(id).stream()
            .filter(a -> teacher || a.isApproved() || a.getUploader().getId().equals(me.id()))
            .map(LibraryController::toDto).toList();
    }

    @PostMapping(value = "/courses/{id}/library", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public LibraryFileDto upload(@PathVariable Long id, @RequestParam("file") MultipartFile file,
                                 @RequestParam(value = "folderId", required = false) Long folderId) {
        UserPrincipal me = CurrentUser.get();
        Course course = access.requireMember(id, me);
        boolean teacher = isTeacher(course, me);
        if (!teacher) {
            if (!course.isStudentUploads()) throw new ApiException(HttpStatus.FORBIDDEN, "El profesor no permite subidas de alumnos en este curso");
            if (repo.countByCourseIdAndUploaderIdAndLibraryTrueAndApprovedFalse(id, me.id()) >= MAX_STUDENT_PENDING) {
                throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Tienes demasiados archivos pendientes de aprobar (máx. %d)".formatted(MAX_STUDENT_PENDING));
            }
        }
        LibraryFolder folder = folderId == null ? null : requireFolder(folderId, course);  // antes de escribir en disco
        Attachment a = files.store(file, course, me, true);
        a.setFolder(folder);
        a.setApproved(teacher);
        repo.save(a);
        String link = "/courses/" + id + "/files";
        if (teacher) notifications.toStudents(course, "Nuevo archivo en " + course.getTitle(), a.getOriginalName(), link);
        else notifications.toUser(course.getTeacher(), course, "Archivo pendiente de aprobar", me.name() + " propone «" + a.getOriginalName() + "» en " + course.getTitle(), link);
        return toDto(a);
    }

    /** El profesor aprueba un archivo propuesto por un alumno: pasa a verlo todo el curso. (Rechazarlo = borrarlo.) */
    @PostMapping("/files/{id}/approve")
    @Transactional
    public LibraryFileDto approve(@PathVariable Long id) {
        UserPrincipal me = CurrentUser.get();
        Attachment a = repo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Archivo no encontrado"));
        Course course = access.requireTeacher(a.getCourse().getId(), me);
        if (!a.isLibrary()) throw new ApiException(HttpStatus.BAD_REQUEST, "Solo los archivos de la biblioteca se aprueban");
        if (!a.isApproved()) {
            a.setApproved(true);
            repo.save(a);
            String link = "/courses/" + course.getId() + "/files";
            notifications.toStudents(course, "Nuevo archivo en " + course.getTitle(), a.getOriginalName(), link);
            if (!a.getUploader().getId().equals(me.id())) {
                notifications.toUser(a.getUploader(), course, "Tu archivo fue aprobado", a.getOriginalName(), link);
            }
        }
        return toDto(a);
    }

    /** Mueve un archivo de la biblioteca a otra carpeta (folderId nulo = raíz). Solo el profesor. */
    @PutMapping("/files/{id}/folder")
    @Transactional
    public LibraryFileDto move(@PathVariable Long id, @RequestBody MoveFileRequest req) {
        UserPrincipal me = CurrentUser.get();
        Attachment a = repo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Archivo no encontrado"));
        Course course = access.requireTeacher(a.getCourse().getId(), me);
        if (!a.isLibrary()) throw new ApiException(HttpStatus.BAD_REQUEST, "Solo los archivos de la biblioteca se mueven");
        a.setFolder(req.folderId() == null ? null : requireFolder(req.folderId(), course));
        return toDto(repo.save(a));
    }

    // ---------- carpetas ----------

    @GetMapping("/courses/{id}/library/folders")
    @Transactional(readOnly = true)
    public List<FolderDto> listFolders(@PathVariable Long id) {
        access.requireMember(id, CurrentUser.get());
        return folders.findByCourseIdOrderByNameAsc(id).stream().map(LibraryController::toDto).toList();
    }

    @PostMapping("/courses/{id}/library/folders")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public FolderDto createFolder(@PathVariable Long id, @Valid @RequestBody FolderRequest req) {
        Course course = access.requireTeacher(id, CurrentUser.get());
        String name = cleanFolderName(req.name());
        LibraryFolder parent = req.parentId() == null ? null : requireFolder(req.parentId(), course);
        if (depth(parent) >= LibraryFolder.MAX_DEPTH) throw new ApiException(HttpStatus.BAD_REQUEST, "Máximo %d niveles de carpetas".formatted(LibraryFolder.MAX_DEPTH));
        if (folders.countByCourseId(id) >= MAX_FOLDERS) throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Demasiadas carpetas (máx. %d)".formatted(MAX_FOLDERS));
        if (folders.nameTaken(id, parent == null ? null : parent.getId(), name, null)) throw new ApiException(HttpStatus.CONFLICT, "Ya existe una carpeta con ese nombre aquí");
        LibraryFolder f = new LibraryFolder();
        f.setCourse(course);
        f.setParent(parent);
        f.setName(name);
        return toDto(folders.save(f));
    }

    @PutMapping("/library/folders/{id}")
    @Transactional
    public FolderDto rename(@PathVariable Long id, @Valid @RequestBody RenameFolderRequest req) {
        LibraryFolder f = folders.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Carpeta no encontrada"));
        access.requireTeacher(f.getCourse().getId(), CurrentUser.get());
        String name = cleanFolderName(req.name());
        Long parentId = f.getParent() == null ? null : f.getParent().getId();
        if (folders.nameTaken(f.getCourse().getId(), parentId, name, f.getId())) throw new ApiException(HttpStatus.CONFLICT, "Ya existe una carpeta con ese nombre aquí");
        f.setName(name);
        return toDto(folders.save(f));
    }

    /** Solo se borran carpetas vacías: así nunca se pierde un archivo por accidente. */
    @DeleteMapping("/library/folders/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteFolder(@PathVariable Long id) {
        LibraryFolder f = folders.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Carpeta no encontrada"));
        access.requireTeacher(f.getCourse().getId(), CurrentUser.get());
        if (folders.countByParentId(id) > 0 || repo.countByFolderId(id) > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "La carpeta no está vacía: mueve o elimina antes su contenido");
        }
        folders.delete(f);
    }

    // ---------- helpers ----------

    private LibraryFolder requireFolder(Long folderId, Course course) {
        LibraryFolder f = folders.findById(folderId).orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "La carpeta no existe"));
        if (!f.getCourse().getId().equals(course.getId())) throw new ApiException(HttpStatus.BAD_REQUEST, "La carpeta no existe");
        return f;
    }

    /** Nivel de una carpeta (la raíz es 0; una carpeta de primer nivel, 1). */
    private static int depth(LibraryFolder f) {
        int d = 0;
        for (LibraryFolder c = f; c != null; c = c.getParent()) d++;
        return d;
    }

    private static String cleanFolderName(String raw) {
        String n = raw.replaceAll("\\s+", " ").strip();
        if (n.isEmpty()) throw new ApiException(HttpStatus.BAD_REQUEST, "El nombre de la carpeta está vacío");
        if (n.matches(".*[/\\\\\\p{Cntrl}].*")) throw new ApiException(HttpStatus.BAD_REQUEST, "El nombre no puede contener / ni \\");
        return n;
    }

    private static boolean isTeacher(Course c, UserPrincipal me) { return c.getTeacher().getId().equals(me.id()); }

    private static LibraryFileDto toDto(Attachment a) {
        return new LibraryFileDto(a.getId(), a.getOriginalName(), a.getSize(), a.getContentType(), a.getUploader().getId(), a.getUploader().getName(),
            a.getCreatedAt(), a.getFolder() == null ? null : a.getFolder().getId(), a.isApproved());
    }

    private static FolderDto toDto(LibraryFolder f) {
        return new FolderDto(f.getId(), f.getParent() == null ? null : f.getParent().getId(), f.getName());
    }
}
