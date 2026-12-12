package com.klassroom.web.dto;

import com.klassroom.domain.Role;
import jakarta.validation.constraints.*;

import java.time.Instant;
import java.util.List;

/** DTOs del espacio de administración. */
public final class AdminDtos {
    private AdminDtos() {}

    public record PageDto<T>(List<T> items, int page, int size, long total, int totalPages) {}

    public record AdminUserDto(Long id, String name, String email, Role role, boolean active,
                               Instant createdAt, Instant lastSeenAt, long courses) {}
    public record CreateUserRequest(@NotBlank @Size(max = 100) String name, @NotBlank @Email @Size(max = 200) String email,
                                    @NotBlank @Size(min = 8, max = 100) String password, @NotNull Role role) {}
    public record RoleRequest(@NotNull Role role) {}
    public record StatusRequest(@NotNull Boolean active) {}
    public enum BulkAction { ACTIVATE, DEACTIVATE }
    public record BulkRequest(@NotEmpty @Size(max = 200) List<Long> ids, @NotNull BulkAction action) {}
    public record BulkResult(int updated, int skipped) {}

    public record AdminCourseDto(Long id, String title, String section, String color, Long teacherId, String teacherName,
                                 long students, boolean archived, Instant createdAt) {}
    public record ArchiveRequest(@NotNull Boolean archived) {}

    public record AdminStats(long students, long teachers, long admins, long inactive, long activeLast7, long activeLast30,
                             long courses, long archivedCourses) {}
    public record DayCount(String day, long posts, long comments, long submissions, long messages) {}
    public record NamedCount(String label, long value, String color) {}
    public record AdminAnalytics(List<DayCount> activity, List<NamedCount> roles, List<NamedCount> topCourses,
                                 long submissions, long graded, Double averageGradePercent, double studentsPerCourse) {}

    public record AuditDto(Long id, String actorName, String action, String targetLabel, String detail, Instant createdAt) {}

    public record SettingsDto(@NotBlank @Size(max = 100) String institutionName, @NotNull Boolean allowRegistration,
                              @NotNull Boolean allowTeacherSignup, @Size(max = 120) String allowedEmailDomain) {}
}
