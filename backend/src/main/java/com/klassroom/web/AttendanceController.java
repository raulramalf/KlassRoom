package com.klassroom.web;

import com.klassroom.domain.*;
import com.klassroom.repo.AttendanceRepository;
import com.klassroom.repo.EnrollmentRepository;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.CourseAccess;
import com.klassroom.service.NotificationService;
import com.klassroom.web.dto.Dtos.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

/** Control de asistencia (faltas, retrasos y justificaciones), al estilo de las apps de centros escolares. */
@RestController
@RequestMapping("/api/courses/{courseId}")
public class AttendanceController {
    private final AttendanceRepository records;
    private final EnrollmentRepository enrollments;
    private final CourseAccess access;
    private final NotificationService notifications;

    public AttendanceController(AttendanceRepository records, EnrollmentRepository enrollments,
                                CourseAccess access, NotificationService notifications) {
        this.records = records;
        this.enrollments = enrollments;
        this.access = access;
        this.notifications = notifications;
    }

    @GetMapping("/attendance")
    @Transactional(readOnly = true)
    public AttendanceSheetDto sheet(@PathVariable Long courseId, @RequestParam(required = false) LocalDate date) {
        access.requireTeacher(courseId, CurrentUser.get());
        return buildSheet(courseId, date == null ? LocalDate.now() : date);
    }

    @PutMapping("/attendance")
    @Transactional
    public AttendanceSheetDto save(@PathVariable Long courseId, @Valid @RequestBody AttendanceRequest req) {
        Course course = access.requireTeacher(courseId, CurrentUser.get());
        if (req.date().isAfter(LocalDate.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "No se puede pasar lista en una fecha futura");
        }
        Map<Long, User> roster = enrollments.findByCourseId(courseId).stream()
            .collect(Collectors.toMap(e -> e.getStudent().getId(), Enrollment::getStudent));
        Map<Long, AttendanceRecord> existing = records.findByCourseIdAndDate(courseId, req.date()).stream()
            .collect(Collectors.toMap(r -> r.getStudent().getId(), r -> r));

        for (AttendanceEntry e : req.entries()) {
            User student = roster.get(e.studentId());
            if (student == null) throw new ApiException(HttpStatus.BAD_REQUEST, "El alumno " + e.studentId() + " no está en el curso");
            AttendanceRecord r = existing.get(e.studentId());
            AttendanceStatus previous = r == null ? null : r.getStatus();
            if (r == null) {
                r = new AttendanceRecord();
                r.setCourse(course);
                r.setStudent(student);
                r.setDate(req.date());
            }
            r.setStatus(e.status());
            r.setNote(e.note() == null || e.note().isBlank() ? null : e.note().trim());
            records.save(r);
            boolean notable = e.status() == AttendanceStatus.ABSENT || e.status() == AttendanceStatus.LATE;
            if (notable && previous != e.status()) {
                notifications.toUser(student, course,
                    (e.status() == AttendanceStatus.ABSENT ? "Falta registrada" : "Retraso registrado") + " en " + course.getTitle(),
                    req.date().toString(), "/courses/" + courseId + "/attendance");
            }
        }
        return buildSheet(courseId, req.date());
    }

    @GetMapping("/attendance/summary")
    @Transactional(readOnly = true)
    public List<AttendanceSummaryRow> summary(@PathVariable Long courseId) {
        access.requireTeacher(courseId, CurrentUser.get());
        Map<Long, List<AttendanceRecord>> byStudent = records.findByCourseId(courseId).stream()
            .collect(Collectors.groupingBy(r -> r.getStudent().getId()));
        return enrollments.findByCourseId(courseId).stream().map(e -> {
            Counts c = Counts.of(byStudent.getOrDefault(e.getStudent().getId(), List.of()));
            return new AttendanceSummaryRow(e.getStudent().getId(), e.getStudent().getName(),
                c.present, c.late, c.absent, c.excused, c.total(), c.percent());
        }).sorted(Comparator.comparing(r -> r.studentName().toLowerCase())).toList();
    }

    @GetMapping("/my-attendance")
    @Transactional(readOnly = true)
    public MyAttendanceDto mine(@PathVariable Long courseId) {
        UserPrincipal me = CurrentUser.get();
        access.requireMember(courseId, me);
        if (me.isTeacher()) throw new ApiException(HttpStatus.FORBIDDEN, "Solo los alumnos tienen asistencia propia");
        List<AttendanceRecord> list = records.findByCourseIdAndStudentIdOrderByDateDesc(courseId, me.id());
        Counts c = Counts.of(list);
        return new MyAttendanceDto(c.present, c.late, c.absent, c.excused, c.total(), c.percent(),
            list.stream().map(r -> new MyAttendanceItem(r.getDate(), r.getStatus(), r.getNote())).toList());
    }

    private AttendanceSheetDto buildSheet(Long courseId, LocalDate date) {
        Map<Long, AttendanceRecord> byStudent = records.findByCourseIdAndDate(courseId, date).stream()
            .collect(Collectors.toMap(r -> r.getStudent().getId(), r -> r));
        List<AttendanceRow> rows = enrollments.findByCourseId(courseId).stream().map(e -> {
            AttendanceRecord r = byStudent.get(e.getStudent().getId());
            return new AttendanceRow(e.getStudent().getId(), e.getStudent().getName(),
                r == null ? null : r.getStatus(), r == null ? null : r.getNote());
        }).sorted(Comparator.comparing(r -> r.studentName().toLowerCase())).toList();
        return new AttendanceSheetDto(date, rows);
    }

    /** Asistencia % = (presentes + retrasos + justificadas) / sesiones: solo penalizan las faltas sin justificar. */
    private static final class Counts {
        int present, late, absent, excused;
        static Counts of(List<AttendanceRecord> list) {
            Counts c = new Counts();
            for (AttendanceRecord r : list) {
                switch (r.getStatus()) {
                    case PRESENT -> c.present++;
                    case LATE -> c.late++;
                    case ABSENT -> c.absent++;
                    case EXCUSED -> c.excused++;
                }
            }
            return c;
        }
        int total() { return present + late + absent + excused; }
        Integer percent() { return total() == 0 ? null : (int) Math.round(100.0 * (total() - absent) / total()); }
    }
}
