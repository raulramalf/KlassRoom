package com.klassroom.web;

import com.klassroom.domain.Course;
import com.klassroom.repo.CourseRepository;
import com.klassroom.security.CurrentUser;
import com.klassroom.service.CourseAccess;
import com.klassroom.service.NotificationService;
import com.klassroom.web.dto.Dtos.MeetingDto;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;

/**
 * Reuniones por videollamada mediante Jitsi Meet. KlassRoom no procesa audio ni vídeo:
 * solo da a los miembros del curso el enlace de una sala con nombre secreto.
 */
@RestController
@RequestMapping("/api/courses/{courseId}/meeting")
public class MeetingController {
    private static final String ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final CourseAccess access;
    private final CourseRepository courses;
    private final NotificationService notifications;
    private final String baseUrl;

    public MeetingController(CourseAccess access, CourseRepository courses, NotificationService notifications,
                             @Value("${klassroom.meetings.base-url}") String baseUrl) {
        this.access = access;
        this.courses = courses;
        this.notifications = notifications;
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
    }

    @GetMapping
    @Transactional
    public MeetingDto get(@PathVariable Long courseId) {
        Course c = access.requireMember(courseId, CurrentUser.get());
        if (c.getMeetingToken() == null) {
            StringBuilder sb = new StringBuilder(24);
            for (int i = 0; i < 24; i++) sb.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
            c.setMeetingToken(sb.toString());
            courses.save(c);
        }
        return new MeetingDto(baseUrl + "/klassroom-" + c.getMeetingToken(), "Jitsi Meet");
    }

    /** El profesor avisa a la clase de que la reunión ha empezado. */
    @PostMapping("/announce")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void announce(@PathVariable Long courseId) {
        Course c = access.requireTeacher(courseId, CurrentUser.get());
        notifications.toStudents(c, "Reunión en curso: " + c.getTitle(), "Tu profesor te espera en la videollamada.",
            "/courses/" + c.getId() + "/meeting");
    }
}
