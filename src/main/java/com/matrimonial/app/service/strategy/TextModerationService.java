package com.matrimonial.app.service.strategy;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.regex.Pattern;

/**
 * Filters profanity and masks phone numbers / emails / social handles for free-tier users.
 */
@Component
public class TextModerationService implements ContentModerator {

    private static final Pattern PHONE_PATTERN = Pattern.compile("\\b(?:\\+?\\d[\\s-]?){8,13}\\b");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}");
    private static final Pattern SOCIAL_PATTERN = Pattern.compile("(?i)(@\\w{3,}|instagram\\.com/\\S+|wa\\.me/\\S+|t\\.me/\\S+|facebook\\.com/\\S+)");
    private static final List<String> PROFANITY_LIST = List.of("idiot", "scam", "fraud", "abuse");

    @Override
    public ModerationResult moderate(String text, boolean isPremium) {
        if (text == null || text.isBlank()) {
            return new ModerationResult(text, false, null);
        }
        String sanitized = text;
        boolean flagged = false;
        StringBuilder reasons = new StringBuilder();

        String lower = sanitized.toLowerCase();
        for (String badWord : PROFANITY_LIST) {
            if (lower.contains(badWord)) {
                sanitized = sanitized.replaceAll("(?i)" + Pattern.quote(badWord), "***");
                flagged = true;
                reasons.append("Profanity filtered. ");
            }
        }

        if (!isPremium) {
            if (PHONE_PATTERN.matcher(sanitized).find()) {
                sanitized = PHONE_PATTERN.matcher(sanitized).replaceAll("[phone hidden]");
                flagged = true;
                reasons.append("Contact number hidden on free tier. ");
            }
            if (EMAIL_PATTERN.matcher(sanitized).find()) {
                sanitized = EMAIL_PATTERN.matcher(sanitized).replaceAll("[email hidden]");
                flagged = true;
                reasons.append("Email hidden on free tier. ");
            }
            if (SOCIAL_PATTERN.matcher(sanitized).find()) {
                sanitized = SOCIAL_PATTERN.matcher(sanitized).replaceAll("[handle hidden]");
                flagged = true;
                reasons.append("Social handle hidden on free tier. ");
            }
        }

        return new ModerationResult(sanitized, flagged, flagged ? reasons.toString().trim() : null);
    }
}
