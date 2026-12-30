package com.matrimonial.app.security;

import com.matrimonial.app.entity.User;
import com.matrimonial.app.repository.UserRepository;
import com.matrimonial.app.repository.jdbc.ChatJdbcRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/**
 * Facade for resolving the currently authenticated user from Spring Security context.
 * Centralizes authentication checks that were previously duplicated across services and controllers.
 */
@Component
@RequiredArgsConstructor
public class CurrentUserProvider {

    private final UserRepository userRepository;
    private final ChatJdbcRepository chatJdbcRepository;

    public String getCurrentEmail() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new RuntimeException("Not authenticated");
        }
        return auth.getName();
    }

    public User getCurrentUser() {
        return userRepository.findByEmail(getCurrentEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    /**
     * Lightweight ID lookup via JDBC to avoid hydrating the full User entity when only the ID is needed.
     */
    public Long getCurrentUserId() {
        return chatJdbcRepository.findUserIdByEmail(getCurrentEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
