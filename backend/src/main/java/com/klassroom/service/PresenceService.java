package com.klassroom.service;

import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/** Quién tiene una conexión de tiempo real abierta (presencia "en línea"). Solo en memoria: una instancia. */
@Component
public class PresenceService {
    private final Map<String, Long> sessions = new ConcurrentHashMap<>();

    public void connected(String sessionId, Long userId) {
        if (sessionId != null) sessions.put(sessionId, userId);
    }

    @EventListener
    public void disconnected(SessionDisconnectEvent e) {
        sessions.remove(e.getSessionId());
    }

    public Set<Long> online() {
        return new HashSet<>(sessions.values());
    }
}
