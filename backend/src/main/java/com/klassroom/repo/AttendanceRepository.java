package com.klassroom.repo;

import com.klassroom.domain.AttendanceRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface AttendanceRepository extends JpaRepository<AttendanceRecord, Long> {
    List<AttendanceRecord> findByCourseIdAndDate(Long courseId, LocalDate date);
    List<AttendanceRecord> findByCourseId(Long courseId);
    List<AttendanceRecord> findByCourseIdAndStudentIdOrderByDateDesc(Long courseId, Long studentId);
}
