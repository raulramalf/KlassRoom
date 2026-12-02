package com.klassroom.web;

import com.klassroom.domain.*;
import com.klassroom.repo.AnnouncementRepository;
import com.klassroom.repo.PostCommentRepository;
import com.klassroom.repo.UserRepository;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.AttachmentService;
import com.klassroom.service.CourseAccess;
import com.klassroom.service.NotificationService;
import com.klassroom.web.dto.Dtos.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Tablón del curso: anuncios y materiales del profesor, con comentarios de todos los miembros. */
@RestController
@RequestMapping("/api")
public class StreamController {
    private final AnnouncementRepository posts;
    private final PostCommentRepository comments;
    private final UserRepository users;
    private final CourseAccess access;
    private final NotificationService notifications;
    private final AttachmentService files;
    private final com.klassroom.repo.AttachmentRepository attachmentRepo;

    public StreamController(AnnouncementRepository posts, PostCommentRepository comments, UserRepository users,
                            CourseAccess access, NotificationService notifications,
                            AttachmentService files, com.klassroom.repo.AttachmentRepository attachmentRepo) {
        this.posts = posts;
        this.comments = comments;
        this.users = users;
        this.access = access;
        this.notifications = notifications;
        this.files = files;
        this.attachmentRepo = attachmentRepo;
    }

    @GetMapping("/courses/{courseId}/stream")
    @Transactional(readOnly = true)
    public List<PostDto> stream(@PathVariable Long courseId) {
        access.requireMember(courseId, CurrentUser.get());
        List<Announcement> list = posts.findTop50ByCourseIdOrderByCreatedAtDesc(courseId);
        Map<Long, List<CommentDto>> byPost = list.isEmpty() ? Map.of()
            : comments.findByPostIdInOrderByCreatedAtAsc(list.stream().map(Announcement::getId).toList()).stream()
                .collect(Collectors.groupingBy(c -> c.getPost().getId(),
                    Collectors.mapping(StreamController::toDto, Collectors.toList())));
        Map<Long, List<AttachmentDto>> atts = files.forPosts(list.stream().map(Announcement::getId).toList());
        return list.stream().map(p -> toDto(p, byPost.getOrDefault(p.getId(), List.of()), atts.getOrDefault(p.getId(), List.of()))).toList();
    }

    @PostMapping("/courses/{courseId}/stream")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public PostDto publish(@PathVariable Long courseId, @Valid @RequestBody PostRequest req) {
        UserPrincipal me = CurrentUser.get();
        Course course = access.requireTeacher(courseId, me);
        Announcement a = new Announcement();
        a.setCourse(course);
        a.setAuthor(users.getReferenceById(me.id()));
        a.setType(req.type());
        a.setTitle(req.title() == null || req.title().isBlank() ? null : req.title().trim());
        a.setContent(req.content().strip());
        a.setLinkUrl(Links.requireHttp(req.linkUrl()));
        a = posts.save(a);
        final Announcement saved = a;
        List<AttachmentDto> atts = files.link(req.attachmentIds(), course, me, att -> att.setPost(saved)).stream().map(AttachmentService::toDto).toList();

        String label = a.getType() == PostType.MATERIAL ? "Nuevo material" : "Nuevo anuncio";
        notifications.toStudents(course, label + " en " + course.getTitle(),
            a.getTitle() != null ? a.getTitle() : a.getContent(), "/courses/" + courseId + "/stream");
        return toDto(a, List.of(), atts);
    }

    @DeleteMapping("/posts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deletePost(@PathVariable Long id) {
        Announcement a = posts.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Publicación no encontrada"));
        access.requireTeacher(a.getCourse().getId(), CurrentUser.get());
        comments.deleteByPostId(id);
        attachmentRepo.findByPostId(id).forEach(files::delete);
        posts.delete(a);
    }

    @PostMapping("/posts/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public CommentDto comment(@PathVariable Long id, @Valid @RequestBody CommentRequest req) {
        UserPrincipal me = CurrentUser.get();
        Announcement post = posts.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Publicación no encontrada"));
        Course course = access.requireMember(post.getCourse().getId(), me);
        PostComment c = new PostComment();
        c.setPost(post);
        c.setAuthor(users.getReferenceById(me.id()));
        c.setContent(req.content().strip());
        c = comments.save(c);
        if (!post.getAuthor().getId().equals(me.id())) {
            notifications.toUser(post.getAuthor(), course, me.name() + " comentó en tu publicación",
                c.getContent(), "/courses/" + course.getId() + "/stream");
        }
        return toDto(c);
    }

    @DeleteMapping("/comments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteComment(@PathVariable Long id) {
        UserPrincipal me = CurrentUser.get();
        PostComment c = comments.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Comentario no encontrado"));
        Course course = access.requireMember(c.getPost().getCourse().getId(), me);
        boolean owner = c.getAuthor().getId().equals(me.id());
        boolean teacher = course.getTeacher().getId().equals(me.id());
        if (!owner && !teacher) throw new ApiException(HttpStatus.FORBIDDEN, "No puedes borrar este comentario");
        comments.delete(c);
    }

    private static CommentDto toDto(PostComment c) {
        return new CommentDto(c.getId(), c.getAuthor().getId(), c.getAuthor().getName(), c.getContent(), c.getCreatedAt());
    }

    private static PostDto toDto(Announcement a, List<CommentDto> cs, List<AttachmentDto> atts) {
        return new PostDto(a.getId(), a.getType(), a.getTitle(), a.getContent(), a.getLinkUrl(),
            a.getAuthor().getId(), a.getAuthor().getName(), a.getCreatedAt(), cs, atts);
    }
}
