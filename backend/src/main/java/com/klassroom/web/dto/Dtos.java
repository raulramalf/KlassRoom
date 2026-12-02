package com.klassroom.web.dto;

import com.klassroom.domain.Role;
import com.klassroom.service.PathService.StepStatus;
import com.klassroom.service.RiskService.RiskLevel;
import jakarta.validation.constraints.*;

import java.time.Instant;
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
    public record CourseRequest(@NotBlank @Size(max = 150) String title, @Size(max = 2000) String description) {}
    public record JoinRequest(@NotBlank String joinCode) {}
    public record CourseDto(Long id, String title, String description, String teacherName,
                            String joinCode, long studentCount) {}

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
}
