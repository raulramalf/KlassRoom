package com.klassroom.web.dto;

import com.klassroom.domain.AttendanceStatus;
import com.klassroom.domain.EventKind;
import com.klassroom.domain.PostType;
import com.klassroom.domain.Role;
import com.klassroom.service.PathService.StepStatus;
import com.klassroom.service.RiskService.RiskLevel;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class Dtos {
    private Dtos() {}

    // ---- Auth ----
    public record RegisterRequest(
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Email @Size(max = 200) String email,
        @NotBlank @Size(min = 8, max = 100) String password,
        @NotNull Role role) {}

    public record LoginRequest(@NotBlank String email, @NotBlank String password) {}
    public record UserDto(Long id, String name, String email, Role role) {}
    public record AuthResponse(String token, UserDto user) {}

    // ---- Cursos ----
    public record CourseRequest(
        @NotBlank @Size(max = 150) String title,
        @Size(max = 2000) String description,
        @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "debe ser un color #RRGGBB") String color,
        @Size(max = 80) String section) {}
    public record JoinRequest(@NotBlank String joinCode) {}
    public record CourseDto(Long id, String title, String description, String teacherName,
                            String joinCode, long studentCount, String color, String section,
                            boolean archived) {}

    // ---- Ruta de aprendizaje ----
    public record CompetencyRequest(
        @NotBlank @Size(max = 150) String title,
        @Size(max = 2000) String description,
        @Min(1) @Max(100) Integer masteryThreshold) {}

    public record PathStepDto(Long id, String title, String description, int position,
                              int masteryThreshold, StepStatus status,
                              Integer scorePercent, int assignmentCount) {}

    // ---- Tareas ----
    public record AssignmentRequest(
        @NotBlank @Size(max = 150) String title,
        @Size(max = 4000) String description,
        @NotNull Instant dueDate,
        @Min(1) @Max(1000) Integer maxPoints,
        Long competencyId) {}

    public record AssignmentDto(Long id, String title, String description, Instant dueDate,
                                int maxPoints, Long competencyId, String competencyTitle,
                                boolean locked, SubmissionDto submission) {}

    public record SubmissionRequest(@NotBlank @Size(max = 10000) String content) {}

    public record GradeRequest(@NotNull @Min(0) Integer grade, @Size(max = 2000) String feedback) {}

    public record SubmissionDto(Long id, Long assignmentId, Long studentId, String studentName,
                                String content, Instant submittedAt, Integer grade,
                                String feedback, Instant gradedAt) {}

    // ---- Analítica ----
    public record RiskDto(Long studentId, String studentName, int riskScore, RiskLevel level,
                          Integer avgGradePercent, int overdueCount, int missingCount,
                          long daysSinceActivity, List<String> factors) {}

    // ---- Chat ----
    public record ChatInput(@NotBlank @Size(max = 2000) String content) {}
    public record ChatMessageDto(Long id, Long courseId, Long senderId, String senderName,
                                 String content, Instant createdAt) {}

    // ---- Tablón ----
    public record PostRequest(
        @NotNull PostType type,
        @Size(max = 150) String title,
        @NotBlank @Size(max = 4000) String content,
        @Size(max = 500) String linkUrl) {}
    public record CommentRequest(@NotBlank @Size(max = 1000) String content) {}
    public record CommentDto(Long id, Long authorId, String authorName, String content, Instant createdAt) {}
    public record PostDto(Long id, PostType type, String title, String content, String linkUrl,
                          Long authorId, String authorName, Instant createdAt, List<CommentDto> comments) {}

    // ---- Personas ----
    public record PeopleDto(UserDto teacher, List<UserDto> students) {}

    // ---- Calificaciones ----
    public enum CellStatus { GRADED, SUBMITTED, MISSING, PENDING }
    public record GradebookColumn(Long assignmentId, String title, int maxPoints, Instant dueDate) {}
    public record GradebookCell(Long assignmentId, Long submissionId, Integer grade, CellStatus status) {}
    public record GradebookRow(Long studentId, String studentName, Integer averagePercent, List<GradebookCell> cells) {}
    public record GradebookDto(List<GradebookColumn> columns, List<GradebookRow> rows, Integer classAveragePercent) {}
    public record MyGradeItem(Long assignmentId, String title, int maxPoints, Instant dueDate,
                              String competencyTitle, CellStatus status, Integer grade, String feedback) {}
    public record MyGradesDto(Integer averagePercent, List<MyGradeItem> items) {}

    // ---- Asistencia ----
    public record AttendanceRow(Long studentId, String studentName, AttendanceStatus status, String note) {}
    public record AttendanceSheetDto(LocalDate date, List<AttendanceRow> rows) {}
    public record AttendanceEntry(@NotNull Long studentId, @NotNull AttendanceStatus status, @Size(max = 200) String note) {}
    public record AttendanceRequest(@NotNull LocalDate date, @NotEmpty @Valid List<AttendanceEntry> entries) {}
    public record AttendanceSummaryRow(Long studentId, String studentName, int present, int late, int absent,
                                       int excused, int sessions, Integer attendancePercent) {}
    public record MyAttendanceItem(LocalDate date, AttendanceStatus status, String note) {}
    public record MyAttendanceDto(int present, int late, int absent, int excused, int sessions,
                                  Integer attendancePercent, List<MyAttendanceItem> items) {}

    // ---- Calendario y pendientes ----
    public record EventRequest(
        @NotBlank @Size(max = 150) String title,
        @Size(max = 1000) String description,
        @NotNull Instant startsAt,
        Instant endsAt,
        @NotNull EventKind kind) {}
    /** source: ASSIGNMENT | EVENT */
    public record CalendarItemDto(String id, String source, Long courseId, String courseTitle, String courseColor,
                                  String title, String detail, Instant at, EventKind eventKind, Long refId) {}
    /** kind: SUBMIT (alumno) | GRADE (profesor) */
    public record TodoItemDto(String kind, Long courseId, String courseTitle, String courseColor, Long assignmentId,
                              String title, Instant dueDate, boolean overdue, int pendingCount) {}

    // ---- Notificaciones ----
    public record NotificationDto(Long id, Long courseId, String title, String body, String link,
                                  Instant createdAt, boolean read) {}
    public record NotificationsDto(long unread, List<NotificationDto> items) {}
}
