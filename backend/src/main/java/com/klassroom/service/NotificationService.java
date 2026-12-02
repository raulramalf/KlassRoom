package com.klassroom.service;

import com.klassroom.domain.Course;
import com.klassroom.domain.Notification;
import com.klassroom.domain.User;
import com.klassroom.repo.EnrollmentRepository;
import com.klassroom.repo.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Notificaciones dentro de la app (tipo "campana"). */
@Service
public class NotificationService {
    private final NotificationRepository repo;
    private final EnrollmentRepository enrollments;

    public NotificationService(NotificationRepository repo, EnrollmentRepository enrollments) {
        this.repo = repo;
        this.enrollments = enrollments;
    }

    @Transactional
    public void toStudents(Course course, String title, String body, String link) {
        List<Notification> list = enrollments.findByCourseId(course.getId()).stream()
            .map(e -> build(e.getStudent(), course, title, body, link)).toList();
        repo.saveAll(list);
    }

    @Transactional
    public void toUser(User user, Course course, String title, String body, String link) {
        repo.save(build(user, course, title, body, link));
    }

    private static Notification build(User user, Course course, String title, String body, String link) {
        Notification n = new Notification();
        n.setUser(user);
        n.setCourse(course);
        n.setTitle(cut(title, 200));
        n.setBody(cut(body, 500));
        n.setLink(link);
        return n;
    }

    private static String cut(String s, int max) {
        return s == null ? null : s.length() <= max ? s : s.substring(0, max - 1) + "…";
    }
}
