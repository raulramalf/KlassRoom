package com.klassroom.repo;

import com.klassroom.domain.CalendarEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

public interface CalendarEventRepository extends JpaRepository<CalendarEvent, Long> {
    List<CalendarEvent> findByCourseIdInAndStartsAtBetweenOrderByStartsAtAsc(Collection<Long> courseIds, Instant from, Instant to);
}
