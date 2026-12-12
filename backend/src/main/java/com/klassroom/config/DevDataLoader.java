package com.klassroom.config;

import com.klassroom.domain.*;
import com.klassroom.repo.*;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;

/** Datos de demostración. Solo si klassroom.seed.enabled=true (perfil dev). */
@Component
@ConditionalOnProperty(name = "klassroom.seed.enabled", havingValue = "true")
public class DevDataLoader implements ApplicationRunner {
    public static final String DEMO_PASSWORD = "klassroom123";

    private final UserRepository users;
    private final CourseRepository courses;
    private final EnrollmentRepository enrollments;
    private final CompetencyRepository competencies;
    private final AssignmentRepository assignments;
    private final SubmissionRepository submissions;
    private final ChatMessageRepository chat;
    private final PasswordEncoder encoder;
    private final AnnouncementRepository announcements;
    private final PostCommentRepository postComments;
    private final CalendarEventRepository events;
    private final AttendanceRepository attendance;
    private final NotificationRepository notifications;

    public DevDataLoader(UserRepository users, CourseRepository courses, EnrollmentRepository enrollments,
                         CompetencyRepository competencies, AssignmentRepository assignments,
                         SubmissionRepository submissions, ChatMessageRepository chat, PasswordEncoder encoder,
                         AnnouncementRepository announcements, PostCommentRepository postComments,
                         CalendarEventRepository events, AttendanceRepository attendance,
                         NotificationRepository notifications) {
        this.users = users;
        this.courses = courses;
        this.enrollments = enrollments;
        this.competencies = competencies;
        this.assignments = assignments;
        this.submissions = submissions;
        this.chat = chat;
        this.encoder = encoder;
        this.announcements = announcements;
        this.postComments = postComments;
        this.events = events;
        this.attendance = attendance;
        this.notifications = notifications;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (users.count() > 0) return;
        String pw = encoder.encode(DEMO_PASSWORD);
        User teacher = users.save(new User("Elena Ruiz", "profe@klassroom.dev", pw, Role.TEACHER));
        User ana = users.save(new User("Ana Torres", "ana@klassroom.dev", pw, Role.STUDENT));
        User marta = users.save(new User("Marta Gil", "marta@klassroom.dev", pw, Role.STUDENT));
        User luis = users.save(new User("Luis Vega", "luis@klassroom.dev", pw, Role.STUDENT));
        users.save(new User("Carmen Soler", "admin@klassroom.dev", pw, Role.ADMIN));

        Course course = new Course();
        course.setTitle("Matemáticas 3º ESO");
        course.setDescription("Álgebra y funciones con ruta adaptativa por competencias.");
        course.setTeacher(teacher);
        course.setJoinCode("MATH3A");
        course = courses.save(course);

        for (User s : new User[]{ana, marta, luis}) {
            Enrollment e = new Enrollment(course, s);
            e.setEnrolledAt(Instant.now().minus(Duration.ofDays(30)));
            enrollments.save(e);
        }

        Competency c1 = comp(course, "Álgebra básica", "Expresiones, monomios y polinomios", 0);
        Competency c2 = comp(course, "Ecuaciones lineales", "Resolución de ecuaciones de primer grado", 1);
        Competency c3 = comp(course, "Sistemas de ecuaciones", "Sustitución, igualación y reducción", 2);

        Competency c4 = comp(course, "Funciones", "Función lineal y su gráfica", 3);

        Assignment a1 = asg(course, c1, "Polinomios: ficha 1", -20);
        Assignment a2 = asg(course, c1, "Quiz de álgebra", -14);
        Assignment a3 = asg(course, c2, "Ecuaciones: ejercicios", -8);
        Assignment a4 = asg(course, c3, "Sistemas: problemas", -3);
        asg(course, c4, "Proyecto: gráficas de funciones", 10);

        // Ana: va muy bien (domina c1, c2 y c3)
        sub(a1, ana, 95, 25); sub(a2, ana, 90, 18); sub(a3, ana, 85, 2); sub(a4, ana, 88, 1);
        // Marta: irregular (c1 dominada, no entregó el quiz, c2 en refuerzo)
        sub(a1, marta, 80, 24); sub(a3, marta, 40, 11);
        // Luis: en riesgo (nota baja, tareas sin entregar, inactivo)
        sub(a1, luis, 30, 26);

        ChatMessage m = new ChatMessage();
        m.setCourse(course);
        m.setSender(teacher);
        m.setContent("¡Bienvenidos a la clase! Aquí podéis preguntar dudas en tiempo real.");
        chat.save(m);

        seedExtras(teacher, ana, marta, luis, course);
    }

    private void seedExtras(User teacher, User ana, User marta, User luis, Course math) {
        math.setSection("3ºA · Aula 12");
        courses.save(math);

        // Segundo curso, para que Inicio, Pendientes y Calendario tengan variedad.
        Course hist = new Course();
        hist.setTitle("Historia 3º ESO");
        hist.setDescription("De la Edad Moderna a la Revolución Industrial.");
        hist.setSection("3ºA · Aula 4");
        hist.setColor("#BE185D");
        hist.setTeacher(teacher);
        hist.setJoinCode("HIST3A");
        hist = courses.save(hist);
        for (User st : new User[]{ana, luis}) {
            Enrollment e = new Enrollment(hist, st);
            e.setEnrolledAt(Instant.now().minus(Duration.ofDays(30)));
            enrollments.save(e);
        }
        asg(hist, null, "Comentario de texto: la Ilustración", 3);
        Assignment h2 = asg(hist, null, "Línea del tiempo: Revolución Industrial", 12);
        h2.setMaxPoints(50);
        assignments.save(h2);

        // Tablón
        post(math, teacher, PostType.ANNOUNCEMENT, null, "¡Bienvenidos al curso! Aquí publicaré avisos y materiales. Recordad: la ruta se desbloquea según vuestro dominio de cada competencia.", null, 20);
        Announcement mat = post(math, teacher, PostType.MATERIAL, "Apuntes: ecuaciones lineales", "Resumen con ejemplos resueltos. Mirad el apartado 3 antes de la tarea.", "https://es.khanacademy.org/math/algebra", 9);
        Announcement exam = post(math, teacher, PostType.ANNOUNCEMENT, null, "El examen del tema de sistemas será la próxima semana. Se podrá usar calculadora.", null, 1);
        comment(mat, ana, "¿El apartado 3 incluye ecuaciones con paréntesis?", 8);
        comment(mat, teacher, "Sí, y también con denominadores. Los veremos en clase.", 8);
        comment(exam, marta, "¿Entra también la parte de problemas?", 0);
        post(hist, teacher, PostType.ANNOUNCEMENT, null, "Esta semana trabajamos el comentario de texto. Subid vuestra entrega antes del plazo.", null, 2);

        // Eventos de calendario
        event(math, "Examen: sistemas de ecuaciones", EventKind.EXAM, 6, 10);
        event(math, "Tutoría de refuerzo", EventKind.MEETING, 2, 15);
        event(hist, "Visita al museo", EventKind.OTHER, 14, 9);

        // Asistencia de los últimos días lectivos
        LocalDate today = LocalDate.now();
        for (int i = 1; i <= 8; i++) {
            LocalDate d = today.minusDays(i);
            if (d.getDayOfWeek().getValue() > 5) continue;
            att(math, ana, d, AttendanceStatus.PRESENT, null);
            att(math, marta, d, i % 4 == 0 ? AttendanceStatus.LATE : AttendanceStatus.PRESENT, null);
            att(math, luis, d, i % 3 == 0 ? AttendanceStatus.PRESENT : i == 2 ? AttendanceStatus.EXCUSED : AttendanceStatus.ABSENT,
                i == 2 ? "Cita médica" : null);
        }

        // Notificaciones de ejemplo
        notify(ana, math, "Tarea calificada: Sistemas: problemas", "Nota 88/100 · Buen trabajo.", "/courses/" + math.getId() + "/grades");
        notify(ana, math, "Nuevo anuncio en Matemáticas 3º ESO", "El examen del tema de sistemas será la próxima semana.", "/courses/" + math.getId() + "/stream");
        notify(luis, math, "Falta registrada en Matemáticas 3º ESO", today.minusDays(1).toString(), "/courses/" + math.getId() + "/attendance");
        notify(teacher, math, "Marta Gil comentó en tu publicación", "¿Entra también la parte de problemas?", "/courses/" + math.getId() + "/stream");
    }

    private Announcement post(Course c, User author, PostType type, String title, String content, String link, int daysAgo) {
        Announcement a = new Announcement();
        a.setCourse(c);
        a.setAuthor(author);
        a.setType(type);
        a.setTitle(title);
        a.setContent(content);
        a.setLinkUrl(link);
        a.setCreatedAt(Instant.now().minus(Duration.ofDays(daysAgo)).minus(Duration.ofMinutes(5)));
        return announcements.save(a);
    }

    private void comment(Announcement post, User author, String content, int daysAgo) {
        PostComment pc = new PostComment();
        pc.setPost(post);
        pc.setAuthor(author);
        pc.setContent(content);
        pc.setCreatedAt(Instant.now().minus(Duration.ofDays(daysAgo)));
        postComments.save(pc);
    }

    private void event(Course c, String title, EventKind kind, int inDays, int hour) {
        CalendarEvent e = new CalendarEvent();
        e.setCourse(c);
        e.setTitle(title);
        e.setKind(kind);
        e.setStartsAt(LocalDate.now().plusDays(inDays).atTime(hour, 0).toInstant(java.time.ZoneOffset.UTC));
        events.save(e);
    }

    private void att(Course c, User student, LocalDate date, AttendanceStatus status, String note) {
        AttendanceRecord r = new AttendanceRecord();
        r.setCourse(c);
        r.setStudent(student);
        r.setDate(date);
        r.setStatus(status);
        r.setNote(note);
        attendance.save(r);
    }

    private void notify(User user, Course c, String title, String body, String link) {
        Notification n = new Notification();
        n.setUser(user);
        n.setCourse(c);
        n.setTitle(title);
        n.setBody(body);
        n.setLink(link);
        notifications.save(n);
    }

    private Competency comp(Course course, String title, String desc, int pos) {
        Competency c = new Competency();
        c.setCourse(course);
        c.setTitle(title);
        c.setDescription(desc);
        c.setPosition(pos);
        return competencies.save(c);
    }

    private Assignment asg(Course course, Competency comp, String title, int dueInDays) {
        Assignment a = new Assignment();
        a.setCourse(course);
        a.setCompetency(comp);
        a.setTitle(title);
        a.setDescription("Entrega tu resolución con el procedimiento completo.");
        a.setDueDate(Instant.now().plus(Duration.ofDays(dueInDays)));
        a.setMaxPoints(100);
        return assignments.save(a);
    }

    private void sub(Assignment a, User student, int grade, int daysAgo) {
        Submission s = new Submission();
        s.setAssignment(a);
        s.setStudent(student);
        s.setContent("Resolución adjunta.");
        s.setSubmittedAt(Instant.now().minus(Duration.ofDays(daysAgo)));
        s.setGrade(grade);
        s.setFeedback(grade >= 70 ? "Buen trabajo." : "Revisa el procedimiento paso a paso.");
        s.setGradedAt(Instant.now().minus(Duration.ofDays(Math.max(0, daysAgo - 1))));
        submissions.save(s);
    }
}
