package com.klassroom.web;

import com.klassroom.domain.Notification;
import com.klassroom.repo.NotificationRepository;
import com.klassroom.security.CurrentUser;
import com.klassroom.web.dto.Dtos.NotificationDto;
import com.klassroom.web.dto.Dtos.NotificationsDto;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationRepository repo;

    public NotificationController(NotificationRepository repo) { this.repo = repo; }

    @GetMapping
    @Transactional(readOnly = true)
    public NotificationsDto list() {
        Long me = CurrentUser.get().id();
        return new NotificationsDto(repo.countByUserIdAndReadFalse(me),
            repo.findTop50ByUserIdOrderByCreatedAtDesc(me).stream().map(NotificationController::toDto).toList());
    }

    @PostMapping("/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void readAll() { repo.markAllRead(CurrentUser.get().id()); }

    @PostMapping("/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void read(@PathVariable Long id) {
        Notification n = repo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No encontrada"));
        if (!n.getUser().getId().equals(CurrentUser.get().id())) throw new ApiException(HttpStatus.NOT_FOUND, "No encontrada");
        n.setRead(true);
    }

    private static NotificationDto toDto(Notification n) {
        return new NotificationDto(n.getId(), n.getCourse() == null ? null : n.getCourse().getId(),
            n.getTitle(), n.getBody(), n.getLink(), n.getCreatedAt(), n.isRead());
    }
}
