package com.klassroom.web;

import com.klassroom.domain.*;
import com.klassroom.repo.*;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.CourseAccess;
import com.klassroom.web.dto.Dtos.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.*;

/** Datos agregados del panel: entregas y notas recientes, anuncios y actividad de todas las clases del usuario. */
@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {
    private final CourseAccess access;
    private final SubmissionRepository submissions;
    private final AnnouncementRepository posts;
    private final PostCommentRepository comments;
    private final AssignmentRepository assignments;
    private final ChatMessageRepository chat;
    private final EnrollmentRepository enrollments;

    public DashboardController(CourseAccess access, SubmissionRepository submissions, AnnouncementRepository posts, PostCommentRepository comments,
                               AssignmentRepository assignments, ChatMessageRepository chat, EnrollmentRepository enrollments) {
        this.access = access;
        this.submissions = submissions;
        this.posts = posts;
        this.comments = comments;
        this.assignments = assignments;
        this.chat = chat;
        this.enrollments = enrollments;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public DashboardDto get() {
        UserPrincipal me = CurrentUser.get();
        List<Course> courses = access.myCourses(me, false);
        if (courses.isEmpty()) return new DashboardDto(new DashboardStats(0, 0, 0), List.of(), List.of(), List.of(), List.of());
        List<Long> ids = courses.stream().map(Course::getId).toList();
        boolean teacher = me.isTeacher();

        DashboardStats stats = new DashboardStats(
            teacher ? enrollments.studentsOfTeacher(me.id()).size() : 0,
            (int) assignments.countByCourseIdInAndDueDateAfter(ids, Instant.now()),
            teacher ? 0 : (int) submissions.countByStudentId(me.id()));

        List<DashSubmissionDto> recentSubs = teacher
            ? submissions.findTop10ByAssignmentCourseIdInOrderBySubmittedAtDesc(ids).stream().map(DashboardController::toDto).toList() : List.of();
        List<DashGradeDto> recentGrades = teacher ? List.of()
            : submissions.findTop6ByStudentIdAndGradeIsNotNullOrderByGradedAtDesc(me.id()).stream().map(s -> new DashGradeDto(
                s.getAssignment().getId(), s.getAssignment().getTitle(), s.getAssignment().getCourse().getId(), s.getAssignment().getCourse().getTitle(),
                s.getAssignment().getCourse().getColor(), s.getGrade(), s.getAssignment().getMaxPoints(), s.getFeedback(), s.getGradedAt())).toList();

        List<Announcement> latestPosts = posts.findTop6ByCourseIdInOrderByCreatedAtDesc(ids);
        List<DashPostDto> announcements = latestPosts.stream().map(a -> new DashPostDto(a.getId(), a.getCourse().getId(), a.getCourse().getTitle(), a.getCourse().getColor(),
            a.getAuthor().getId(), a.getAuthor().getName(), a.getType(), a.getTitle(), a.getContent(), a.getCreatedAt())).toList();

        // Actividad reciente: publicaciones, comentarios, entregas (profesor) o notas (alumno) y mensajes del chat, de más nuevo a más antiguo.
        List<ActivityDto> activity = new ArrayList<>();
        for (Announcement a : latestPosts) {
            activity.add(new ActivityDto("POST", a.getAuthor().getId(), a.getAuthor().getName(),
                (a.getType() == PostType.MATERIAL ? "compartió material" : "publicó un anuncio") + (a.getTitle() != null && !a.getTitle().isBlank() ? ": " + a.getTitle() : ""),
                a.getCourse().getId(), a.getCourse().getTitle(), a.getCourse().getColor(), a.getCreatedAt(), "/courses/" + a.getCourse().getId() + "/stream"));
        }
        for (PostComment c : comments.findTop6ByPostCourseIdInOrderByCreatedAtDesc(ids)) {
            Course co = c.getPost().getCourse();
            activity.add(new ActivityDto("COMMENT", c.getAuthor().getId(), c.getAuthor().getName(), "comentó en el tablón", co.getId(), co.getTitle(), co.getColor(), c.getCreatedAt(), "/courses/" + co.getId() + "/stream"));
        }
        if (teacher) {
            for (Submission s : submissions.findTop10ByAssignmentCourseIdInOrderBySubmittedAtDesc(ids).stream().limit(6).toList()) {
                Course co = s.getAssignment().getCourse();
                activity.add(new ActivityDto("SUBMISSION", s.getStudent().getId(), s.getStudent().getName(), "entregó «" + s.getAssignment().getTitle() + "»", co.getId(), co.getTitle(), co.getColor(), s.getSubmittedAt(), "/courses/" + co.getId() + "/assignments?tarea=" + s.getAssignment().getId()));
            }
        } else {
            for (DashGradeDto g : recentGrades) {
                activity.add(new ActivityDto("GRADE", null, "Tu profesor", "calificó «" + g.title() + "»: " + g.grade() + "/" + g.maxPoints(), g.courseId(), g.courseTitle(), g.courseColor(), g.gradedAt(), "/courses/" + g.courseId() + "/grades"));
            }
        }
        for (ChatMessage m : chat.findTop6ByCourseIdInAndDeletedFalseOrderByCreatedAtDesc(ids)) {
            if (m.getSender().getId().equals(me.id())) continue;
            Course co = m.getCourse();
            activity.add(new ActivityDto("MESSAGE", m.getSender().getId(), m.getSender().getName(), "escribió en el chat", co.getId(), co.getTitle(), co.getColor(), m.getCreatedAt(), "/courses/" + co.getId() + "/chat"));
        }
        activity.sort(Comparator.comparing(ActivityDto::at, Comparator.nullsLast(Comparator.reverseOrder())));
        return new DashboardDto(stats, recentSubs, recentGrades, announcements, activity.stream().limit(12).toList());
    }

    private static DashSubmissionDto toDto(Submission s) {
        Assignment a = s.getAssignment();
        return new DashSubmissionDto(s.getId(), a.getId(), a.getTitle(), a.getCourse().getId(), a.getCourse().getTitle(), a.getCourse().getColor(),
            s.getStudent().getId(), s.getStudent().getName(), s.getSubmittedAt(), s.getGrade(), a.getMaxPoints());
    }
}
