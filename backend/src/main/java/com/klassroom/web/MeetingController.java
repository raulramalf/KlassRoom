package com.klassroom.web;

import com.klassroom.domain.Course;
import com.klassroom.repo.CourseRepository;
import com.klassroom.security.CurrentUser;
import com.klassroom.service.CourseAccess;
import com.klassroom.service.NotificationService;
import com.klassroom.web.dto.Dtos.MeetingDto;
import com.klassroom.web.dto.Dtos.MeetingRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/**
 * Reuniones con Google Meet. KlassRoom no procesa audio ni vídeo y no se conecta a Google:
 * el profesor crea la reunión en Meet y guarda aquí su enlace; los alumnos del curso lo abren desde la plataforma.
 */
@RestController
@RequestMapping("/api/courses/{courseId}/meeting")
public class MeetingController {
    static final String CREATE_URL = "https://meet.google.com/new";

    private final CourseAccess access;
    private final CourseRepository courses;
    private final NotificationService notifications;

    public MeetingController(CourseAccess access, CourseRepository courses, NotificationService notifications) {
        this.access = access;
        this.courses = courses;
        this.notifications = notifications;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public MeetingDto get(@PathVariable Long courseId) {
        return dto(access.requireMember(courseId, CurrentUser.get()));
    }

    @PutMapping
    @Transactional
    public MeetingDto set(@PathVariable Long courseId, @Valid @RequestBody MeetingRequest req) {
        Course c = access.requireTeacher(courseId, CurrentUser.get());
        c.setMeetingUrl(MeetLinks.normalize(req.url()));
        return dto(courses.save(c));
    }

    @DeleteMapping
    @Transactional
    public MeetingDto clear(@PathVariable Long courseId) {
        Course c = access.requireTeacher(courseId, CurrentUser.get());
        c.setMeetingUrl(null);
        return dto(courses.save(c));
    }

    /** El profesor avisa a la clase de que la reunión ha empezado. */
    @PostMapping("/announce")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void announce(@PathVariable Long courseId) {
        Course c = access.requireTeacher(courseId, CurrentUser.get());
        if (c.getMeetingUrl() == null) throw new ApiException(HttpStatus.CONFLICT, "Primero guarda el enlace de Google Meet");
        notifications.toStudents(c, "Reunión en curso: " + c.getTitle(), "Tu profesor te espera en Google Meet.",
            "/courses/" + c.getId() + "/meeting");
    }

    private static MeetingDto dto(Course c) { return new MeetingDto(c.getMeetingUrl(), "Google Meet", CREATE_URL); }
}
