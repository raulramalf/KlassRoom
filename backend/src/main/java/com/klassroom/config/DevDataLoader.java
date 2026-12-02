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

    public DevDataLoader(UserRepository users, CourseRepository courses, EnrollmentRepository enrollments,
                         CompetencyRepository competencies, AssignmentRepository assignments,
                         SubmissionRepository submissions, ChatMessageRepository chat, PasswordEncoder encoder) {
        this.users = users;
        this.courses = courses;
        this.enrollments = enrollments;
        this.competencies = competencies;
        this.assignments = assignments;
        this.submissions = submissions;
        this.chat = chat;
        this.encoder = encoder;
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
