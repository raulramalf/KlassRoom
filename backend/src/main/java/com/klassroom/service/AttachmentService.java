package com.klassroom.service;

import com.klassroom.domain.Attachment;
import com.klassroom.domain.Course;
import com.klassroom.repo.AttachmentRepository;
import com.klassroom.repo.UserRepository;
import com.klassroom.security.UserPrincipal;
import com.klassroom.web.ApiException;
import com.klassroom.web.dto.Dtos.AttachmentDto;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.*;
import java.util.function.Consumer;
import java.util.stream.Collectors;

/** Almacenamiento de archivos de curso en disco, con lista blanca de tipos y nombres aleatorios. */
@Service
public class AttachmentService {
    public static final long MAX_BYTES = 10L * 1024 * 1024;
    private static final int MAX_PER_ITEM = 10;
    private static final int MAX_PENDING = 30;

    /** Extensión → tipo MIME servido. SVG y HTML quedan fuera a propósito (riesgo de XSS). */
    private static final Map<String, String> TYPES = Map.ofEntries(
        Map.entry("pdf", "application/pdf"),
        Map.entry("doc", "application/msword"),
        Map.entry("docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
        Map.entry("xls", "application/vnd.ms-excel"),
        Map.entry("xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
        Map.entry("ppt", "application/vnd.ms-powerpoint"),
        Map.entry("pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation"),
        Map.entry("odt", "application/vnd.oasis.opendocument.text"),
        Map.entry("ods", "application/vnd.oasis.opendocument.spreadsheet"),
        Map.entry("odp", "application/vnd.oasis.opendocument.presentation"),
        Map.entry("txt", "text/plain"),
        Map.entry("csv", "text/csv"),
        Map.entry("png", "image/png"),
        Map.entry("jpg", "image/jpeg"),
        Map.entry("jpeg", "image/jpeg"),
        Map.entry("gif", "image/gif"),
        Map.entry("webp", "image/webp"),
        Map.entry("zip", "application/zip"));

    private final AttachmentRepository repo;
    private final UserRepository users;
    private final Path dir;

    public AttachmentService(AttachmentRepository repo, UserRepository users,
                             @Value("${klassroom.storage.dir}") String dir) {
        this.repo = repo;
        this.users = users;
        this.dir = Path.of(dir).toAbsolutePath().normalize();
    }

    @Transactional
    public Attachment store(MultipartFile file, Course course, UserPrincipal me) {
        if (file == null || file.isEmpty()) throw new ApiException(HttpStatus.BAD_REQUEST, "El archivo está vacío");
        if (file.getSize() > MAX_BYTES) throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "El archivo supera los 10 MB");
        String name = cleanName(file.getOriginalFilename());
        String ext = extension(name);
        String type = TYPES.get(ext);
        if (type == null) throw new ApiException(HttpStatus.BAD_REQUEST, "Tipo de archivo no permitido (.%s)".formatted(ext));
        if (repo.countByCourseIdAndUploaderIdAndPostIsNullAndAssignmentIsNullAndSubmissionIsNull(course.getId(), me.id()) >= MAX_PENDING) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Tienes demasiados archivos sin adjuntar");
        }

        String stored = UUID.randomUUID().toString().replace("-", "");
        try {
            Files.createDirectories(dir);
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, dir.resolve(stored), StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "No se pudo guardar el archivo");
        }

        Attachment a = new Attachment();
        a.setCourse(course);
        a.setUploader(users.getReferenceById(me.id()));
        a.setOriginalName(name);
        a.setContentType(type);
        a.setSize(file.getSize());
        a.setStoredName(stored);
        return repo.save(a);
    }

    public Resource load(Attachment a) {
        Path p = dir.resolve(a.getStoredName()).normalize();
        if (!p.startsWith(dir) || !Files.isReadable(p)) throw new ApiException(HttpStatus.NOT_FOUND, "Archivo no disponible");
        return new FileSystemResource(p);
    }

    /** Enlaza archivos pendientes del usuario a un elemento del curso, validando que le pertenecen. */
    @Transactional
    public List<Attachment> link(List<Long> ids, Course course, UserPrincipal me, Consumer<Attachment> linker) {
        if (ids == null || ids.isEmpty()) return List.of();
        Set<Long> unique = new LinkedHashSet<>(ids);
        if (unique.size() > MAX_PER_ITEM) throw new ApiException(HttpStatus.BAD_REQUEST, "Máximo %d archivos por elemento".formatted(MAX_PER_ITEM));
        List<Attachment> found = repo.findAllById(unique);
        if (found.size() != unique.size()) throw new ApiException(HttpStatus.BAD_REQUEST, "Archivo no válido");
        for (Attachment a : found) {
            if (!a.getCourse().getId().equals(course.getId()) || !a.getUploader().getId().equals(me.id()) || a.isLinked()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Archivo no válido");
            }
            linker.accept(a);
        }
        return repo.saveAll(found);
    }

    @Transactional
    public void delete(Attachment a) {
        try { Files.deleteIfExists(dir.resolve(a.getStoredName())); } catch (IOException ignored) { /* se reintentará en limpiezas */ }
        repo.delete(a);
    }

    public Map<Long, List<AttachmentDto>> forPosts(Collection<Long> ids) {
        return ids.isEmpty() ? Map.of() : group(repo.findByPostIdIn(ids), a -> a.getPost().getId());
    }

    public Map<Long, List<AttachmentDto>> forAssignments(Collection<Long> ids) {
        return ids.isEmpty() ? Map.of() : group(repo.findByAssignmentIdIn(ids), a -> a.getAssignment().getId());
    }

    public Map<Long, List<AttachmentDto>> forSubmissions(Collection<Long> ids) {
        return ids.isEmpty() ? Map.of() : group(repo.findBySubmissionIdIn(ids), a -> a.getSubmission().getId());
    }

    private static Map<Long, List<AttachmentDto>> group(List<Attachment> list, java.util.function.Function<Attachment, Long> key) {
        return list.stream().collect(Collectors.groupingBy(key, Collectors.mapping(AttachmentService::toDto, Collectors.toList())));
    }

    public static AttachmentDto toDto(Attachment a) {
        return new AttachmentDto(a.getId(), a.getOriginalName(), a.getSize(), a.getContentType(), a.getUploader().getId());
    }

    static String cleanName(String raw) {
        String n = raw == null ? "archivo" : raw;
        n = n.substring(Math.max(n.lastIndexOf('/'), n.lastIndexOf('\\')) + 1);       // sin rutas
        n = n.replaceAll("[\\p{Cntrl}<>:\"|?*]", "_").strip();
        if (n.isEmpty() || n.equals(".") || n.equals("..")) n = "archivo";
        return n.length() > 200 ? n.substring(n.length() - 200) : n;
    }

    static String extension(String name) {
        int i = name.lastIndexOf('.');
        return i < 0 ? "" : name.substring(i + 1).toLowerCase(Locale.ROOT);
    }
}
