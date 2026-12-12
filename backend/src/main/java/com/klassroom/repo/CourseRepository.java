package com.klassroom.repo;

import com.klassroom.domain.Course;
import org.springframework.data.jpa.repository.JpaRepository;

import com.klassroom.domain.User;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CourseRepository extends JpaRepository<Course, Long>, org.springframework.data.jpa.repository.JpaSpecificationExecutor<Course> {
    long countByArchivedTrue();
    boolean existsByTeacherId(Long teacherId);
    @Query("select c.teacher.id, count(c) from Course c where c.teacher.id in :ids group by c.teacher.id")
    List<Object[]> countByTeachers(Collection<Long> ids);
    Optional<Course> findByJoinCode(String joinCode);
    boolean existsByJoinCode(String joinCode);
    List<Course> findByTeacherIdOrderByCreatedAtDesc(Long teacherId);

    @Query("select distinct c.teacher from Course c where c.id in :ids and lower(c.teacher.name) like :q escape '!'")
    List<User> searchTeachers(Collection<Long> ids, String q);
}
