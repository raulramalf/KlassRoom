package com.klassroom.repo;

import com.klassroom.domain.Announcement;
import org.springframework.data.jpa.repository.JpaRepository;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;

public interface AnnouncementRepository extends JpaRepository<Announcement, Long> {
    List<Announcement> findTop50ByCourseIdOrderByCreatedAtDesc(Long courseId);
    List<Announcement> findTop6ByCourseIdInOrderByCreatedAtDesc(java.util.Collection<Long> courseIds);

    @Query("select a from Announcement a where a.course.id in :ids and (lower(a.content) like :q escape '!' or lower(coalesce(a.title, '')) like :q escape '!') order by a.createdAt desc")
    List<Announcement> search(Collection<Long> ids, String q, Pageable page);
    @Query("select x.createdAt from Announcement x where x.createdAt >= :since")
    java.util.List<java.time.Instant> postTimes(java.time.Instant since);
}
