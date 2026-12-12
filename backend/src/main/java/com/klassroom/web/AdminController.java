package com.klassroom.web;

import com.klassroom.domain.*;
import com.klassroom.repo.*;
import com.klassroom.security.CurrentUser;
import com.klassroom.security.UserPrincipal;
import com.klassroom.service.PlatformSettingsService;
import com.klassroom.web.dto.AdminDtos.*;
import jakarta.persistence.criteria.Predicate;
import jakarta.validation.Valid;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.*;
import java.util.*;
import java.util.stream.Collectors;

/** Espacio de administración. Solo accesible con rol ADMIN (SecurityConfig lo exige, y aquí se vuelve a comprobar). */
@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private static final Map<String, String> USER_SORT = Map.of("name", "name", "email", "email", "role", "role",
        "status", "active", "created", "createdAt", "seen", "lastSeenAt");
    private static final Map<String, String> COURSE_SORT = Map.of("title", "title", "teacher", "teacher.name",
        "created", "createdAt", "status", "archived");

    private final UserRepository users;
    private final CourseRepository courses;
    private final EnrollmentRepository enrollments;
    private final AnnouncementRepository posts;
    private final PostCommentRepository comments;
    private final SubmissionRepository submissions;
    private final ChatMessageRepository chat;
    private final AdminAuditRepository audit;
    private final PlatformSettingsService settings;
    private final PasswordEncoder encoder;

    public AdminController(UserRepository users, CourseRepository courses, EnrollmentRepository enrollments,
                           AnnouncementRepository posts, PostCommentRepository comments, SubmissionRepository submissions,
                           ChatMessageRepository chat, AdminAuditRepository audit, PlatformSettingsService settings,
                           PasswordEncoder encoder) {
        this.users = users; this.courses = courses; this.enrollments = enrollments; this.posts = posts;
        this.comments = comments; this.submissions = submissions; this.chat = chat; this.audit = audit;
        this.settings = settings; this.encoder = encoder;
    }

    private static UserPrincipal admin() {
        UserPrincipal p = CurrentUser.get();
        if (p.role() != Role.ADMIN) throw new ApiException(HttpStatus.FORBIDDEN, "Solo la administración puede hacer esto");
        return p;
    }

    private void log(UserPrincipal actor, String action, String target, String detail) {
        audit.save(new AdminAudit(actor.id(), actor.name(), action, target, detail));
    }

    private static String like(String text) {
        String t = text.trim().toLowerCase().replace("!", "!!").replace("%", "!%").replace("_", "!_");
        return "%" + t + "%";
    }

    private static Pageable page(int page, int size, String sort, String dir, Map<String, String> allowed, String fallback) {
        String prop = allowed.getOrDefault(sort == null ? "" : sort, fallback);
        Sort.Direction d = "asc".equalsIgnoreCase(dir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        return PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)), Sort.by(d, prop).and(Sort.by(Sort.Direction.DESC, "id")));
    }

    private static <T> PageDto<T> dto(Page<?> src, List<T> items) {
        return new PageDto<>(items, src.getNumber(), src.getSize(), src.getTotalElements(), src.getTotalPages());
    }

    // ---------- Resumen ----------

    @GetMapping("/stats")
    public AdminStats stats() {
        admin();
        Instant now = Instant.now();
        return new AdminStats(users.countByRole(Role.STUDENT), users.countByRole(Role.TEACHER), users.countByRole(Role.ADMIN),
            users.countByActiveFalse(), users.countByActiveTrueAndLastSeenAtAfter(now.minus(Duration.ofDays(7))),
            users.countByActiveTrueAndLastSeenAtAfter(now.minus(Duration.ofDays(30))), courses.count(), courses.countByArchivedTrue());
    }

    @GetMapping("/analytics")
    public AdminAnalytics analytics() {
        admin();
        int days = 14;
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        LocalDate first = today.minusDays(days - 1);
        Instant since = first.atStartOfDay(ZoneOffset.UTC).toInstant();
        Map<LocalDate, long[]> buckets = new LinkedHashMap<>();
        for (int i = 0; i < days; i++) buckets.put(first.plusDays(i), new long[4]);
        count(posts.postTimes(since), buckets, 0);
        count(comments.commentTimes(since), buckets, 1);
        count(submissions.submissionTimes(since), buckets, 2);
        count(chat.messageTimes(since), buckets, 3);
        List<DayCount> activity = buckets.entrySet().stream()
            .map(e -> new DayCount(e.getKey().toString(), e.getValue()[0], e.getValue()[1], e.getValue()[2], e.getValue()[3])).toList();
        List<NamedCount> roles = List.of(new NamedCount("Alumnos", users.countByRole(Role.STUDENT), "#4F46E5"),
            new NamedCount("Profesores", users.countByRole(Role.TEACHER), "#06B6D4"), new NamedCount("Administradores", users.countByRole(Role.ADMIN), "#B45309"));
        List<NamedCount> top = enrollments.topCourses(PageRequest.of(0, 6)).stream()
            .map(r -> new NamedCount((String) r[1], (Long) r[3], (String) r[2])).toList();
        long courseCount = courses.count();
        Double avg = submissions.averageGradePercent();
        return new AdminAnalytics(activity, roles, top, submissions.count(), submissions.countByGradeIsNotNull(),
            avg == null ? null : Math.round(avg * 10) / 10.0, courseCount == 0 ? 0 : Math.round(enrollments.count() * 10.0 / courseCount) / 10.0);
    }

    private static void count(List<Instant> times, Map<LocalDate, long[]> buckets, int idx) {
        for (Instant t : times) {
            long[] b = buckets.get(t.atZone(ZoneOffset.UTC).toLocalDate());
            if (b != null) b[idx]++;
        }
    }

    // ---------- Usuarios ----------

    @GetMapping("/users")
    public PageDto<AdminUserDto> listUsers(@RequestParam(required = false) String q, @RequestParam(required = false) Role role,
                                           @RequestParam(required = false) String status, @RequestParam(required = false) String sort,
                                           @RequestParam(required = false) String dir, @RequestParam(defaultValue = "0") int page,
                                           @RequestParam(defaultValue = "20") int size) {
        admin();
        Specification<User> spec = (root, query, cb) -> {
            List<Predicate> ps = new ArrayList<>();
            if (q != null && !q.isBlank()) {
                String l = like(q);
                ps.add(cb.or(cb.like(cb.lower(root.get("name")), l, '!'), cb.like(cb.lower(root.get("email")), l, '!')));
            }
            if (role != null) ps.add(cb.equal(root.get("role"), role));
            if ("active".equals(status)) ps.add(cb.isTrue(root.get("active")));
            if ("inactive".equals(status)) ps.add(cb.isFalse(root.get("active")));
            return cb.and(ps.toArray(new Predicate[0]));
        };
        Page<User> res = users.findAll(spec, page(page, size, sort, dir, USER_SORT, "createdAt"));
        List<Long> ids = res.getContent().stream().map(User::getId).toList();
        Map<Long, Long> counts = new HashMap<>();
        if (!ids.isEmpty()) {
            courses.countByTeachers(ids).forEach(r -> counts.merge((Long) r[0], (Long) r[1], Long::sum));
            enrollments.countByStudents(ids).forEach(r -> counts.merge((Long) r[0], (Long) r[1], Long::sum));
        }
        return dto(res, res.getContent().stream().map(u -> toDto(u, counts.getOrDefault(u.getId(), 0L))).toList());
    }

    private static AdminUserDto toDto(User u, long courseCount) {
        return new AdminUserDto(u.getId(), u.getName(), u.getEmail(), u.getRole(), u.isActive(), u.getCreatedAt(), u.getLastSeenAt(), courseCount);
    }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public AdminUserDto createUser(@Valid @RequestBody CreateUserRequest req) {
        UserPrincipal me = admin();
        String email = req.email().trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(email)) throw new ApiException(HttpStatus.CONFLICT, "Ya existe una cuenta con ese email");
        User u = users.save(new User(req.name().trim(), email, encoder.encode(req.password()), req.role()));
        log(me, "USER_CREATED", u.getName() + " <" + u.getEmail() + ">", "Rol: " + u.getRole());
        return toDto(u, 0);
    }

    private User target(Long id) {
        return users.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
    }

    @PutMapping("/users/{id}/role")
    @Transactional
    public AdminUserDto changeRole(@PathVariable Long id, @Valid @RequestBody RoleRequest req) {
        UserPrincipal me = admin();
        if (me.id().equals(id)) throw new ApiException(HttpStatus.CONFLICT, "No puedes cambiar tu propio rol");
        User u = target(id);
        if (u.getRole() == req.role()) return toDto(u, 0);
        if (u.getRole() == Role.TEACHER && courses.existsByTeacherId(id)) {
            throw new ApiException(HttpStatus.CONFLICT, "Este profesor tiene clases a su cargo. Archívalas o reasígnalas antes de cambiar su rol");
        }
        if (u.getRole() == Role.STUDENT && enrollments.existsByStudentId(id)) {
            throw new ApiException(HttpStatus.CONFLICT, "Este alumno está inscrito en clases. Dalo de baja antes de cambiar su rol");
        }
        Role before = u.getRole();
        u.setRole(req.role());
        users.save(u);
        log(me, "USER_ROLE_CHANGED", u.getName() + " <" + u.getEmail() + ">", before + " → " + req.role());
        return toDto(u, 0);
    }

    @PutMapping("/users/{id}/status")
    @Transactional
    public AdminUserDto changeStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest req) {
        UserPrincipal me = admin();
        if (me.id().equals(id)) throw new ApiException(HttpStatus.CONFLICT, "No puedes desactivar tu propia cuenta");
        User u = target(id);
        if (u.isActive() != req.active()) {
            u.setActive(req.active());
            users.save(u);
            log(me, req.active() ? "USER_ACTIVATED" : "USER_DEACTIVATED", u.getName() + " <" + u.getEmail() + ">", null);
        }
        return toDto(u, 0);
    }

    @PostMapping("/users/bulk")
    @Transactional
    public BulkResult bulk(@Valid @RequestBody BulkRequest req) {
        UserPrincipal me = admin();
        boolean activate = req.action() == BulkAction.ACTIVATE;
        int updated = 0;
        for (User u : users.findByIdIn(new HashSet<>(req.ids()))) {
            if (u.getId().equals(me.id()) || u.isActive() == activate) continue;
            u.setActive(activate);
            users.save(u);
            updated++;
        }
        if (updated > 0) log(me, activate ? "BULK_ACTIVATED" : "BULK_DEACTIVATED", updated + " cuentas", null);
        return new BulkResult(updated, new HashSet<>(req.ids()).size() - updated);
    }

    // ---------- Clases ----------

    @GetMapping("/courses")
    public PageDto<AdminCourseDto> listCourses(@RequestParam(required = false) String q, @RequestParam(required = false) String status,
                                               @RequestParam(required = false) String sort, @RequestParam(required = false) String dir,
                                               @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        admin();
        Specification<Course> spec = (root, query, cb) -> {
            List<Predicate> ps = new ArrayList<>();
            if (q != null && !q.isBlank()) {
                String l = like(q);
                ps.add(cb.or(cb.like(cb.lower(root.get("title")), l, '!'), cb.like(cb.lower(root.get("teacher").get("name")), l, '!')));
            }
            if ("active".equals(status)) ps.add(cb.isFalse(root.get("archived")));
            if ("archived".equals(status)) ps.add(cb.isTrue(root.get("archived")));
            return cb.and(ps.toArray(new Predicate[0]));
        };
        Page<Course> res = courses.findAll(spec, page(page, size, sort, dir, COURSE_SORT, "createdAt"));
        List<Long> ids = res.getContent().stream().map(Course::getId).toList();
        Map<Long, Long> students = new HashMap<>();
        if (!ids.isEmpty()) enrollments.countByCourses(ids).forEach(r -> students.put((Long) r[0], (Long) r[1]));
        return dto(res, res.getContent().stream().map(c -> toDto(c, students.getOrDefault(c.getId(), 0L))).toList());
    }

    private static AdminCourseDto toDto(Course c, long students) {
        return new AdminCourseDto(c.getId(), c.getTitle(), c.getSection(), c.getColor(), c.getTeacher().getId(), c.getTeacher().getName(),
            students, c.isArchived(), c.getCreatedAt());
    }

    @PutMapping("/courses/{id}/archived")
    @Transactional
    public AdminCourseDto archive(@PathVariable Long id, @Valid @RequestBody ArchiveRequest req) {
        UserPrincipal me = admin();
        Course c = courses.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Clase no encontrada"));
        if (c.isArchived() != req.archived()) {
            c.setArchived(req.archived());
            courses.save(c);
            log(me, req.archived() ? "COURSE_ARCHIVED" : "COURSE_RESTORED", c.getTitle(), "Profesor: " + c.getTeacher().getName());
        }
        return toDto(c, enrollments.countByCourseId(id));
    }

    // ---------- Auditoría y ajustes ----------

    @GetMapping("/audit")
    public PageDto<AuditDto> audit(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        admin();
        Page<AdminAudit> res = audit.findAllByOrderByCreatedAtDesc(PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size))));
        return dto(res, res.getContent().stream()
            .map(a -> new AuditDto(a.getId(), a.getActorName(), a.getAction(), a.getTargetLabel(), a.getDetail(), a.getCreatedAt())).toList());
    }

    @GetMapping("/settings")
    public SettingsDto getSettings() {
        admin();
        return toDto(settings.get());
    }

    @PutMapping("/settings")
    @Transactional
    public SettingsDto saveSettings(@Valid @RequestBody SettingsDto req) {
        UserPrincipal me = admin();
        PlatformSettings s = settings.get();
        String domain = req.allowedEmailDomain() == null ? "" : req.allowedEmailDomain().trim().toLowerCase().replaceFirst("^@", "");
        if (!domain.isEmpty() && !domain.matches("[a-z0-9]([a-z0-9.-]*[a-z0-9])?\\.[a-z]{2,}")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "El dominio no es válido (por ejemplo, colegio.es)");
        }
        s.setInstitutionName(req.institutionName().trim());
        s.setAllowRegistration(req.allowRegistration());
        s.setAllowTeacherSignup(req.allowTeacherSignup());
        s.setAllowedEmailDomain(domain.isEmpty() ? null : domain);
        settings.save(s);
        log(me, "SETTINGS_UPDATED", s.getInstitutionName(), null);
        return toDto(s);
    }

    private static SettingsDto toDto(PlatformSettings s) {
        return new SettingsDto(s.getInstitutionName(), s.isAllowRegistration(), s.isAllowTeacherSignup(), s.getAllowedEmailDomain());
    }
}
