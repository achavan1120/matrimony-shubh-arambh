package com.matrimonial.app.service;

import com.matrimonial.app.domain.port.out.ChatPersistencePort;
import com.matrimonial.app.domain.port.out.PresencePort;
import com.matrimonial.app.dto.PresenceEvent;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Service;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.security.Principal;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Thread-safe in-memory WebSocket presence tracker (multi-tab/multi-device aware).
 * For horizontally scaled clusters, back the session map with Redis Pub/Sub.
 */
@Service
@Slf4j
public class PresenceService implements PresencePort {

    private final ConcurrentHashMap<String, Set<String>> activeSessionsByEmail = new ConcurrentHashMap<>();
    private final SimpMessagingTemplate messagingTemplate;
    private final ChatPersistencePort chatPersistencePort;

    public PresenceService(SimpMessagingTemplate messagingTemplate, ChatPersistencePort chatPersistencePort) {
        this.messagingTemplate = messagingTemplate;
        this.chatPersistencePort = chatPersistencePort;
    }

    public boolean isOnline(String email) {
        if (email == null) {
            return false;
        }
        Set<String> sessions = activeSessionsByEmail.get(email);
        return sessions != null && !sessions.isEmpty();
    }

    public Set<String> getOnlineEmails() {
        return Collections.unmodifiableSet(activeSessionsByEmail.keySet());
    }

    @EventListener
    public void handleSessionConnected(SessionConnectedEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
        Principal user = accessor.getUser();
        String sessionId = accessor.getSessionId();
        if (user == null || sessionId == null) {
            return;
        }
        String email = user.getName();
        boolean[] transitionedOnline = {false};
        activeSessionsByEmail.compute(email, (key, sessions) -> {
            if (sessions == null || sessions.isEmpty()) {
                transitionedOnline[0] = true;
                Set<String> next = ConcurrentHashMap.newKeySet();
                next.add(sessionId);
                return next;
            }
            sessions.add(sessionId);
            return sessions;
        });

        if (transitionedOnline[0]) {
            log.debug("User online: {}", email);
            broadcastPresence(email, true);
        }
    }

    @EventListener
    public void handleSessionDisconnect(SessionDisconnectEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
        Principal user = accessor.getUser();
        String sessionId = accessor.getSessionId();
        if (user == null || sessionId == null) {
            return;
        }
        String email = user.getName();
        boolean[] transitionedOffline = {false};
        activeSessionsByEmail.computeIfPresent(email, (key, sessions) -> {
            sessions.remove(sessionId);
            if (sessions.isEmpty()) {
                transitionedOffline[0] = true;
                return null;
            }
            return sessions;
        });

        if (transitionedOffline[0]) {
            log.debug("User offline: {}", email);
            broadcastPresence(email, false);
        }
    }

    private void broadcastPresence(String email, boolean online) {
        Long userId = chatPersistencePort.findUserIdByEmail(email).orElse(null);
        PresenceEvent payload = PresenceEvent.builder()
                .userId(userId)
                .email(email)
                .online(online)
                .timestamp(LocalDateTime.now())
                .build();
        messagingTemplate.convertAndSend("/topic/presence", payload);
    }
}
