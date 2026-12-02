package com.klassroom.repo;

import com.klassroom.domain.Announcement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AnnouncementRepository extends JpaRepository<Announcement, Long> {
    List<Announcement> findTop50ByCourseIdOrderByCreatedAtDesc(Long courseId);
}
