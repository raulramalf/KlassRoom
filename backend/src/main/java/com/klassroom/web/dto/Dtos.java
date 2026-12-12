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
    public record InstitutionDto(String name, boolean registrationOpen, boolean teacherSignup, String emailDomain) {}

    // ---- Cursos ----
    public record CourseRequest(
        @NotBlank @Size(max = 150) String title,
        @Size(max = 2000) String description,
        @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "debe ser un color #RRGGBB") String color,
        @Size(max = 80) String section,
        /** Opcional: si los alumnos pueden proponer archivos a la biblioteca (nulo = no cambia). */
        Boolean studentUploads) {}
    public record JoinRequest(@NotBlank String joinCode) {}
    public record CourseDto(Long id, String title, String description, String teacherName,
                            String joinCode, long studentCount, String color, String section,
                            boolean archived, Long coverVersion, boolean studentUploads) {}
    /** Versión de la portada (nula si no hay): cambia con cada imagen nueva. */
    public record CoverDto(Long coverVersion) {}
    /** folderId nulo = raíz. approved=false: propuesto por un alumno y pendiente de aprobar. */
    public record LibraryFileDto(Long id, String name, long size, String contentType, Long uploaderId, String uploaderName,
                                 Instant createdAt, Long folderId, boolean approved) {}
    public record FolderDto(Long id, Long parentId, String name) {}
    public record FolderRequest(@NotBlank @Size(max = 80) String name, Long parentId) {}
    public record RenameFolderRequest(@NotBlank @Size(max = 80) String name) {}
    public record MoveFileRequest(Long folderId) {}
    /** Mapa idUsuario → versión de su foto, solo de las personas con foto que puedo ver. */
    public record AvatarVersionDto(Long avatarVersion) {}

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
        Long competencyId,
        List<Long> attachmentIds,
        Boolean allowLate,
        @Valid @Size(max = 10) List<RubricCriterion> rubric) {}

    /** Criterio de rúbrica: nombre y puntos máximos. La suma de los criterios debe igualar los puntos de la tarea. */
    public record RubricCriterion(@NotBlank @Size(max = 100) String title, @Min(1) @Max(1000) int points) {}

    public record AssignmentDto(Long id, String title, String description, Instant dueDate,
                                int maxPoints, Long competencyId, String competencyTitle,
                                boolean locked, SubmissionDto submission, List<AttachmentDto> attachments,
                                boolean allowLate, List<RubricCriterion> rubric) {}

    public record SubmissionRequest(@Size(max = 10000) String content, List<Long> attachmentIds) {}

    /** Con rúbrica: rubricScores (un valor por criterio) y la nota se calcula como su suma; sin rúbrica: grade. */
    public record GradeRequest(@Min(0) Integer grade, @Size(max = 2000) String feedback, @Size(max = 10) List<@Min(0) Integer> rubricScores) {}

    public record SubmissionDto(Long id, Long assignmentId, Long studentId, String studentName,
                                String content, Instant submittedAt, Integer grade,
                                String feedback, Instant gradedAt, List<AttachmentDto> attachments,
                                List<Integer> rubricScores) {}

    // ---- Analítica ----
    public record RiskDto(Long studentId, String studentName, int riskScore, RiskLevel level,
                          Integer avgGradePercent, int overdueCount, int missingCount,
                          long daysSinceActivity, List<String> factors) {}

    // ---- Chat ----
    /** El texto puede ir vacío si hay adjuntos (se comprueba en el servicio). */
    public record ChatInput(@Size(max = 2000) String content, Long replyToId, List<Long> attachmentIds) {}
    public record ReplyDto(Long id, String senderName, String preview) {}
    public record ReactionDto(String emoji, List<Long> userIds) {}
    public record ChatMessageDto(Long id, Long courseId, Long senderId, String senderName,
                                 String content, Instant createdAt, Instant editedAt, boolean deleted,
                                 ReplyDto replyTo, List<ReactionDto> reactions, List<AttachmentDto> attachments) {}
    /** type: CREATED | UPDATED (edición, borrado o reacciones). */
    public record ChatEvent(String type, ChatMessageDto message) {}
    public record EditMessageRequest(@NotBlank @Size(max = 2000) String content) {}
    public record ReactionRequest(@NotBlank @Size(max = 16) String emoji) {}
    public record TypingDto(Long userId, String name) {}

    // ---- Archivos ----
    public record AttachmentDto(Long id, String name, long size, String contentType, Long uploaderId) {}

    // ---- Mensajes privados ----
    public record DmRequest(@NotBlank @Size(max = 2000) String content) {}
    /** readAt: cuándo lo abrió el destinatario (confirmación de lectura); nulo si aún no. */
    public record DmDto(Long id, Long senderId, Long recipientId, String content, Instant createdAt, Instant readAt) {}
    public record ConversationDto(UserDto user, String lastMessage, Instant lastAt, long unread) {}
    public record UnreadDto(long count) {}

    // ---- Búsqueda, reuniones, cuenta, importación ----
    /** type: COURSE | POST | ASSIGNMENT | PERSON */
    public record SearchResultDto(String type, String title, String subtitle, String link, String color) {}
    /** url: enlace guardado (o null). createUrl: dirección que abre Google Meet para crear una reunión nueva. */
    public record MeetingDto(String url, String provider, String createUrl) {}
    public record MeetingRequest(@NotBlank @Size(max = 200) String url) {}
    public record UpdateProfileRequest(@NotBlank @Size(max = 100) String name) {}
    public record PasswordRequest(@NotBlank String currentPassword, @NotBlank @Size(min = 8, max = 100) String newPassword) {}
    public record ImportRequest(@NotEmpty @Size(max = 200) List<@NotBlank String> emails) {}
    public record ImportResultDto(List<String> enrolled, int alreadyIn, List<String> notFound) {}

    // ---- Tablón ----
    public record PostRequest(
        @NotNull PostType type,
        @Size(max = 150) String title,
        @NotBlank @Size(max = 4000) String content,
        @Size(max = 500) String linkUrl,
        List<Long> attachmentIds) {}
    public record CommentRequest(@NotBlank @Size(max = 1000) String content) {}
    public record CommentDto(Long id, Long authorId, String authorName, String content, Instant createdAt) {}
    public record PostDto(Long id, PostType type, String title, String content, String linkUrl,
                          Long authorId, String authorName, Instant createdAt, List<CommentDto> comments,
                          List<AttachmentDto> attachments) {}

    // ---- Panel ----
    public record DashboardStats(int students, int upcoming, int completed) {}
    public record DashSubmissionDto(Long submissionId, Long assignmentId, String assignmentTitle, Long courseId, String courseTitle, String courseColor,
                                    Long studentId, String studentName, Instant submittedAt, Integer grade, int maxPoints) {}
    public record DashGradeDto(Long assignmentId, String title, Long courseId, String courseTitle, String courseColor, int grade, int maxPoints, String feedback, Instant gradedAt) {}
    public record DashPostDto(Long id, Long courseId, String courseTitle, String courseColor, Long authorId, String authorName, PostType type, String title, String content, Instant createdAt) {}
    /** kind: POST | COMMENT | SUBMISSION | GRADE | MESSAGE */
    public record ActivityDto(String kind, Long actorId, String actorName, String text, Long courseId, String courseTitle, String courseColor, Instant at, String link) {}
    public record DashboardDto(DashboardStats stats, List<DashSubmissionDto> recentSubmissions, List<DashGradeDto> recentGrades, List<DashPostDto> announcements, List<ActivityDto> activity) {}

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

    // ---- Resumen por curso (inicio) ----
    /** Profesor: students, averagePercent y attendancePercent son de la clase. Alumno: son propios. */
    public record CourseOverviewDto(Long courseId, String title, String color, String section, int students,
                                    Integer averagePercent, Integer attendancePercent, int atRisk, int toGrade,
                                    int pending, Instant nextDue) {}

    // ---- Notificaciones ----
    public record NotificationDto(Long id, Long courseId, String title, String body, String link,
                                  Instant createdAt, boolean read) {}
    public record NotificationsDto(long unread, List<NotificationDto> items) {}
}
