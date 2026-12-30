package com.matrimonial.app.service.strategy;

/**
 * Strategy interface for moderating user-submitted bio and message text.
 */
public interface ContentModerator {

    ModerationResult moderate(String text, boolean isPremium);

    record ModerationResult(String sanitizedText, boolean flagged, String reason) {}
}
