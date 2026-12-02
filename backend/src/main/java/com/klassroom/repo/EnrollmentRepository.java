package com.klassroom.repo;

import com.klassroom.domain.Course;
import com.klassroom.domain.Enrollment;
import com.klassroom.domain.User;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {
    boolean existsByCourseIdAndStudentId(Long courseId, Long studentId);
    List<Enrollment> findByCourseId(Long courseId);
    long countByCourseId(Long courseId);
    long deleteByCourseIdAndStudentId(Long courseId, Long studentId);

    @Query("select e.course from Enrollment e where e.student.id = :studentId order by e.enrolledAt desc")
    List<Course> findCoursesByStudentId(Long studentId);

    boolean existsByCourseTeacherIdAndStudentId(Long teacherId, Long studentId);

    @Query("select distinct e.student from Enrollment e where e.course.teacher.id = :teacherId")
    List<User> studentsOfTeacher(Long teacherId);

    @Query("select distinct e.course.teacher from Enrollment e where e.student.id = :studentId")
    List<User> teachersOfStudent(Long studentId);

    @Query("select e from Enrollment e where e.course.id in :ids and lower(e.student.name) like :q escape '!'")
    List<Enrollment> searchStudents(Collection<Long> ids, String q, Pageable page);
}
