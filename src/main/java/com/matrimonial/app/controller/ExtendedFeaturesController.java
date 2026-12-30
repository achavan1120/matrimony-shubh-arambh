package com.matrimonial.app.controller;

import com.matrimonial.app.entity.*;
import com.matrimonial.app.repository.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@SecurityRequirement(name = "bearerAuth")
public class ExtendedFeaturesController {

    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final ContactViewLogRepository contactViewLogRepository;
    private final SuccessStoryRepository successStoryRepository;
    private final ConsentLogRepository consentLogRepository;
    private final com.matrimonial.app.repository.jdbc.ChatJdbcRepository chatJdbcRepository;
    private final com.matrimonial.app.repository.jdbc.ConnectionJdbcRepository connectionJdbcRepository;

    private static int contactQuotaFor(User.SubscriptionTier tier) {
        return switch (tier) {
            case GOLD -> 30;
            case DIAMOND -> 75;
            case VIP -> 250;
            default -> 0;
        };
    }

    @Tag(name = "Discovery & Matchmaking")
    @Operation(summary = "Reveal contact number (consumes 1 contact view credit unless already revealed)")
    @PostMapping("/api/discovery/profile/{targetUserId}/reveal-contact")
    @Transactional
    public ResponseEntity<Map<String, Object>> revealContact(@PathVariable Long targetUserId) {
        User viewer = getCurrentUser();
        UserProfile targetProfile = profileRepository.findByUserId(targetUserId)
                .orElseThrow(() -> new RuntimeException("Profile not found"));

        if (!viewer.getId().equals(targetUserId)) {
            if (chatJdbcRepository.existsBlockedBetween(viewer.getId(), targetUserId)) {
                throw new RuntimeException("Users are blocked");
            }
            if (targetProfile.getContactPrivacy() == UserProfile.ContactPrivacy.HIDE_UNTIL_APPROVED
                    && !connectionJdbcRepository.isConnected(viewer.getId(), targetUserId)) {
                throw new RuntimeException("Contact number is hidden until the connection request is accepted.");
            }
        }

        int totalQuota = contactQuotaFor(viewer.getSubscriptionTier());
        boolean alreadyViewed = contactViewLogRepository
                .findByViewerUserIdAndTargetUserId(viewer.getId(), targetUserId)
                .isPresent();

        long used = contactViewLogRepository.countByViewerUserId(viewer.getId());
        if (!alreadyViewed) {
            if (totalQuota <= 0 || used >= totalQuota) {
                throw new RuntimeException("No contact view credits remaining. Please upgrade your membership plan.");
            }
            contactViewLogRepository.save(ContactViewLog.builder()
                    .viewerUserId(viewer.getId())
                    .targetUserId(targetUserId)
                    .build());
            used += 1;
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("phone", targetProfile.getPhone() != null ? targetProfile.getPhone() : "Not shared");
        res.put("creditConsumed", !alreadyViewed);
        res.put("creditsUsed", used);
        res.put("creditsTotal", totalQuota);
        res.put("creditsRemaining", Math.max(0, totalQuota - used));
        return ResponseEntity.ok(res);
    }

    @Tag(name = "Discovery & Matchmaking")
    @Operation(summary = "Generate a formatted printable Biodata HTML/text summary for PDF/WhatsApp export")
    @GetMapping("/api/discovery/profile/{targetUserId}/biodata")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> generateBiodata(
            @PathVariable Long targetUserId,
            @RequestParam(defaultValue = "true") boolean maskContact) {
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        UserProfile p = profileRepository.findByUserId(targetUserId)
                .orElseThrow(() -> new RuntimeException("Profile not found"));

        String contactLine = maskContact
                ? "Protected (Available on Matrimonial App)"
                : (p.getPhone() != null ? p.getPhone() : "Not shared");

        String text = String.join("\n",
                "=== MATRIMONIAL BIODATA (Matrimonial App) ===",
                "Name: " + p.getFullName(),
                "Age / Height: " + p.getAge() + " yrs / " + (p.getHeightCm() != null ? p.getHeightCm() + " cm" : "N/A"),
                "Marital Status: " + orNA(p.getMaritalStatus()),
                "Religion / Caste: " + orNA(p.getReligion()) + " / " + (p.isCasteNoBar() ? "Caste No Bar" : orNA(p.getCaste())),
                "Mother Tongue: " + orNA(p.getMotherTongue()),
                "Education: " + orNA(p.getEducation()) + (p.getCollege() != null ? " (" + p.getCollege() + ")" : ""),
                "Profession: " + orNA(p.getOccupation()) + " | Income: " + orNA(p.getAnnualIncomeLabel()),
                "Location: " + orNA(p.getCity()) + ", " + orNA(p.getState()),
                "Family: " + orNA(p.getFamilyType()) + " / " + orNA(p.getFamilyValues()),
                "Father: " + orNA(p.getFatherOccupation()) + " | Mother: " + orNA(p.getMotherOccupation()),
                "Lifestyle: " + orNA(p.getDiet()),
                "About: " + orNA(p.getBio()),
                "Contact: " + contactLine,
                "Watermark: Verified Profile ID #" + target.getId() + " • Shared via Matrimonial App"
        );

        return ResponseEntity.ok(Map.of(
                "fileName", "biodata_" + target.getId() + ".pdf",
                "watermark", "Matrimonial App • ID #" + target.getId(),
                "contactMasked", maskContact,
                "biodataText", text
        ));
    }

    @Tag(name = "Trust, Settings, Safety & Plans")
    @Operation(summary = "Found My Match / Churn capture deactivation flow with optional voucher")
    @PostMapping("/api/account/deactivate-with-feedback")
    @Transactional
    public ResponseEntity<Map<String, Object>> deactivateWithFeedback(@RequestBody Map<String, Object> body) {
        User user = getCurrentUser();
        String reason = body.get("reason") != null ? String.valueOf(body.get("reason")).trim() : "OTHER";
        boolean metOnApp = Boolean.TRUE.equals(body.get("metOnApp")) || "FOUND_MATCH_APP".equalsIgnoreCase(reason);
        String partnerName = body.get("partnerName") != null ? String.valueOf(body.get("partnerName")).trim() : null;
        String storyText = body.get("storyText") != null ? String.valueOf(body.get("storyText")).trim() : null;
        String voucher = metOnApp ? "MATCH-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase() : null;

        SuccessStory story = successStoryRepository.save(SuccessStory.builder()
                .userId(user.getId())
                .reason(reason)
                .metOnApp(metOnApp)
                .partnerName(partnerName)
                .storyText(storyText)
                .voucherCode(voucher)
                .build());

        user.setAccountStatus(User.AccountStatus.DEACTIVATED);
        userRepository.save(user);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("accountStatus", user.getAccountStatus().name());
        res.put("storyId", story.getId());
        res.put("metOnApp", metOnApp);
        res.put("voucherCode", voucher != null ? voucher : "");
        return ResponseEntity.ok(res);
    }

    @Tag(name = "Trust, Settings, Safety & Plans")
    @Operation(summary = "List DPDP Act consent logs for the current user")
    @GetMapping("/api/account/consents")
    @Transactional(readOnly = true)
    public ResponseEntity<List<ConsentLog>> getConsents() {
        return ResponseEntity.ok(consentLogRepository.findByUserIdOrderByRecordedAtDesc(getCurrentUser().getId()));
    }

    @Tag(name = "Trust, Settings, Safety & Plans")
    @Operation(summary = "Record explicit DPDP Act consent for sensitive personal data")
    @PostMapping("/api/account/consents")
    @Transactional
    public ResponseEntity<ConsentLog> recordConsent(@RequestBody Map<String, Object> body) {
        User user = getCurrentUser();
        String purpose = body.get("purpose") != null ? String.valueOf(body.get("purpose")).trim() : "SENSITIVE_RELIGION_CASTE";
        boolean granted = !Boolean.FALSE.equals(body.get("granted"));
        return ResponseEntity.ok(consentLogRepository.save(ConsentLog.builder()
                .userId(user.getId())
                .purpose(purpose)
                .granted(granted)
                .policyVersion("DPDP-v1.0")
                .erasureSlaDays(30)
                .recordedAt(LocalDateTime.now())
                .build()));
    }

    @Tag(name = "Trust, Settings, Safety & Plans")
    @Operation(summary = "Request permanent DPDP data erasure (30-day SLA)")
    @PostMapping("/api/account/request-erasure")
    @Transactional
    public ResponseEntity<Map<String, Object>> requestErasure() {
        User user = getCurrentUser();
        ConsentLog log = consentLogRepository.save(ConsentLog.builder()
                .userId(user.getId())
                .purpose("DATA_ERASURE_REQUEST")
                .granted(true)
                .policyVersion("DPDP-v1.0")
                .erasureSlaDays(30)
                .recordedAt(LocalDateTime.now())
                .build());
        user.setAccountStatus(User.AccountStatus.DEACTIVATED);
        userRepository.save(user);
        return ResponseEntity.ok(Map.of(
                "requestId", log.getId(),
                "erasureSlaDays", 30,
                "status", "SCHEDULED_FOR_ERASURE"
        ));
    }

    private User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) throw new RuntimeException("Not authenticated");
        return userRepository.findByEmail(auth.getName()).orElseThrow(() -> new RuntimeException("User not found"));
    }

    private static String orNA(String s) {
        return (s == null || s.isBlank()) ? "Not specified" : s;
    }
}
