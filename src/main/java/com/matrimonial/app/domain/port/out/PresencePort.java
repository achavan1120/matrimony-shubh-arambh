package com.matrimonial.app.domain.port.out;

import java.util.Set;

/**
 * Outbound Port (Driven Port) for live user online/offline presence tracking.
 */
public interface PresencePort {
    boolean isOnline(String email);
    Set<String> getOnlineEmails();
}
