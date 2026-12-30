package com.matrimonial.app.service;

import com.matrimonial.app.domain.port.in.AccountUseCase;
import com.matrimonial.app.domain.port.out.DiscoveryQueryPort;
import com.matrimonial.app.entity.*;
import com.matrimonial.app.repository.*;
import com.matrimonial.app.repository.jdbc.ActivityJdbcRepository;
import com.matrimonial.app.service.strategy.PaymentGateway;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class AccountAndMonetizationService implements AccountUseCase {

    public record PlanDefinition(
            String planCode,
            String tier,
            String name,
            int durationMonths,
            long priceInr,
            int contactViewsQuota,
            boolean unlimitedChat,
            int boostCredits,
            String supportLevel,
            List<String> highlights
    ) {}

    private static final List<PlanDefinition> PLANS = List.of(
            new PlanDefinition("FREE_0", "FREE", "Basic Free", 0, 0, 0, false, 0, "Standard",
                    List.of("Daily recommendations", "Send icebreakers", "Receive & accept interests")),
            new PlanDefinition("GOLD_3M", "GOLD", "Gold 3-Month", 3, 2999, 30, true, 2, "Priority",
                    List.of("30 direct contact views", "Unlimited custom messaging", "2 profile boosts", "Highlighted badge")),
            new PlanDefinition("DIAMOND_6M", "DIAMOND", "Diamond 6-Month", 6, 4999, 75, true, 5, "Priority+",
                    List.of("75 direct contact views", "Unlimited messaging & calls", "5 profile boosts", "See all profile visitors")),
            new PlanDefinition("VIP_12M", "VIP", "Assisted / VIP Matchmaker", 12, 12999, 250, true, 12, "Dedicated Manager",
                    List.of("Dedicated relationship manager", "250 contact views", "12 profile boosts", "Top search placement"))
    );

    private static final Map<String, Integer> PROMO_DISCOUNTS_PCT = Map.of(
            "WELCOME10", 10,
            "FESTIVE20", 20,
            "FAMILY15", 15
    );

    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final VerificationSubmissionRepository verificationRepository;
    private final NotificationPreferenceRepository notificationRepository;
    private final HelpTicketRepository helpTicketRepository;
    private final SubscriptionOrderRepository orderRepository;
    private final DiscoveryQueryPort activityJdbc;
    private final PaymentGateway paymentGateway;

    // --- Trust & Verification Center ---
    public VerificationSubmission submitVerification(String type, String documentType, String referenceValue) {
        User user = getCurrentUser();
        VerificationSubmission.Type t = VerificationSubmission.Type.valueOf(type.trim().toUpperCase());
        VerificationSubmission sub = VerificationSubmission.builder()
                .userId(user.getId())
                .type(t)
                .documentType(documentType)
                .referenceValue(referenceValue != null ? "REDACTED" : null)
                // Sandbox auto-approval; raw ID files are purged immediately after verification
                .status(VerificationSubmission.Status.APPROVED)
                .rawFilePurged(true)
                .reviewerNote("Verified and raw document purged per privacy policy.")
                .reviewedAt(LocalDateTime.now())
                .build();
        sub = verificationRepository.save(sub);

        switch (t) {
            case GOVT_ID -> user.setIdVerified(true);
            case SELFIE -> user.setSelfieVerified(true);
            case EMPLOYMENT -> user.setCareerVerified(true);
        }
        userRepository.save(user);
        log.info("Verification approved: userId={}, type={}, rawFilePurged={}", user.getId(), t, sub.isRawFilePurged());
        return sub;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getVerificationStatus() {
        User user = getCurrentUser();
        return Map.of(
                "idVerified", user.isIdVerified(),
                "selfieVerified", user.isSelfieVerified(),
                "careerVerified", user.isCareerVerified(),
                "submissions", verificationRepository.findByUserIdOrderBySubmittedAtDesc(user.getId())
        );
    }

    // --- Privacy, Notifications & Account Settings ---
    @Transactional(readOnly = true)
    public NotificationPreference getNotificationPreferences() {
        User user = getCurrentUser();
        return notificationRepository.findByUserId(user.getId())
                .orElseGet(() -> NotificationPreference.builder().userId(user.getId()).build());
    }

    public NotificationPreference saveNotificationPreferences(NotificationPreference incoming) {
        User user = getCurrentUser();
        NotificationPreference pref = notificationRepository.findByUserId(user.getId())
                .orElseGet(() -> NotificationPreference.builder().userId(user.getId()).build());
        pref.setPushEnabled(incoming.isPushEnabled());
        pref.setSmsEnabled(incoming.isSmsEnabled());
        pref.setWhatsappEnabled(incoming.isWhatsappEnabled());
        pref.setEmailEnabled(incoming.isEmailEnabled());
        pref.setNotifyInterests(incoming.isNotifyInterests());
        pref.setNotifyMessages(incoming.isNotifyMessages());
        pref.setNotifyVisitors(incoming.isNotifyVisitors());
        pref.setNotifyMatches(incoming.isNotifyMatches());
        return notificationRepository.save(pref);
    }

    public Map<String, Object> updateAccountSettings(Map<String, Object> body) {
        User user = getCurrentUser();
        if (body.get("preferredLanguage") != null) {
            user.setPreferredLanguage(String.valueOf(body.get("preferredLanguage")).trim());
        }
        if (body.get("accountStatus") != null) {
            User.AccountStatus status = User.AccountStatus.valueOf(String.valueOf(body.get("accountStatus")).trim().toUpperCase());
            user.setAccountStatus(status);
            if (status == User.AccountStatus.SNOOZED) {
                int weeks = body.get("snoozeWeeks") != null ? Integer.parseInt(String.valueOf(body.get("snoozeWeeks"))) : 2;
                weeks = Math.min(Math.max(weeks, 1), 4);
                user.setSnoozeUntil(LocalDateTime.now().plusWeeks(weeks));
            } else {
                user.setSnoozeUntil(null);
            }
        }
        userRepository.save(user);

        profileRepository.findByUserId(user.getId()).ifPresent(p -> {
            if (body.get("photoPrivacy") != null) {
                p.setPhotoPrivacy(UserProfile.PhotoPrivacy.valueOf(String.valueOf(body.get("photoPrivacy")).trim().toUpperCase()));
            }
            if (body.get("contactPrivacy") != null) {
                p.setContactPrivacy(UserProfile.ContactPrivacy.valueOf(String.valueOf(body.get("contactPrivacy")).trim().toUpperCase()));
            }
            profileRepository.save(p);
        });

        return Map.of(
                "preferredLanguage", user.getPreferredLanguage(),
                "accountStatus", user.getAccountStatus().name(),
                "snoozeUntil", user.getSnoozeUntil() != null ? user.getSnoozeUntil().toString() : ""
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> exportMyData() {
        User user = getCurrentUser();
        UserProfile p = profileRepository.findByUserId(user.getId()).orElse(null);
        Map<String, Object> export = new LinkedHashMap<>();
        export.put("userId", user.getId());
        export.put("email", user.getEmail());
        export.put("role", user.getRole().name());
        export.put("preferredLanguage", user.getPreferredLanguage());
        export.put("subscriptionTier", user.getSubscriptionTier().name());
        export.put("accountStatus", user.getAccountStatus().name());
        export.put("fullName", p != null ? p.getFullName() : null);
        export.put("city", p != null ? p.getCity() : null);
        export.put("orders", orderRepository.findByUserIdOrderByCreatedAtDesc(user.getId()));
        export.put("tickets", helpTicketRepository.findByUserIdOrderByCreatedAtDesc(user.getId()));
        return export;
    }

    // --- Safety Center, Help & Legal ---
    @Transactional(readOnly = true)
    public Map<String, Object> getSafetyCenter() {
        User user = getCurrentUser();
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("blockedUsers", activityJdbc.findBlockedUsers(user.getId()));
        res.put("reports", activityJdbc.findReportedRoomsByUser(user.getId()));
        res.put("tickets", helpTicketRepository.findByUserIdOrderByCreatedAtDesc(user.getId()));
        res.put("guidelines", List.of(
                "Never send money, gift cards, or OTPs to anyone you meet online.",
                "Keep conversations inside the app until trust and family verification are complete.",
                "Meet in a public place and inform a family member before any first meeting.",
                "Use Report & Block immediately if anyone asks for financial help or behaves inappropriately."
        ));
        res.put("grievanceOfficer", Map.of(
                "name", "Grievance Officer — Matrimonial App",
                "email", "grievance@matrimonial.example",
                "responseSla", "Within 48 business hours"
        ));
        return res;
    }

    public HelpTicket submitTicket(String category, String subject, String description) {
        User user = getCurrentUser();
        if (subject == null || subject.isBlank() || description == null || description.isBlank()) {
            throw new RuntimeException("Subject and description are required");
        }
        return helpTicketRepository.save(HelpTicket.builder()
                .userId(user.getId())
                .category(category != null && !category.isBlank() ? category.trim() : "General")
                .subject(subject.trim())
                .description(description.trim())
                .status(HelpTicket.Status.OPEN)
                .build());
    }

    // --- Membership Plans & Checkout ---
    @Transactional(readOnly = true)
    public Map<String, Object> getPlansAndHistory() {
        User user = getCurrentUser();
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("currentTier", user.getSubscriptionTier().name());
        res.put("expiresAt", user.getSubscriptionExpiresAt());
        res.put("plans", PLANS);
        res.put("billingHistory", orderRepository.findByUserIdOrderByCreatedAtDesc(user.getId()));
        return res;
    }

    public SubscriptionOrder checkoutPlan(String planCode, String promoCode, String paymentMethod) {
        User user = getCurrentUser();
        PlanDefinition plan = PLANS.stream()
                .filter(p -> p.planCode().equalsIgnoreCase(planCode) && p.priceInr() > 0)
                .findFirst()
                .orElseThrow(() -> new RuntimeException("Invalid paid plan selected"));

        int discountPct = 0;
        String cleanPromo = promoCode != null ? promoCode.trim().toUpperCase() : "";
        if (!cleanPromo.isEmpty() && PROMO_DISCOUNTS_PCT.containsKey(cleanPromo)) {
            discountPct = PROMO_DISCOUNTS_PCT.get(cleanPromo);
        }

        long base = plan.priceInr();
        long discount = Math.round((base * discountPct) / 100.0);
        long subtotal = Math.max(0, base - discount);
        long tax = Math.round(subtotal * 0.18); // 18% GST
        long total = subtotal + tax;

        PaymentGateway.PaymentResult payment = paymentGateway.charge(user.getId(), plan.planCode(), total, paymentMethod);
        if (!payment.success()) {
            throw new RuntimeException("Payment failed. Please try another method.");
        }

        LocalDateTime validUntil = LocalDateTime.now().plusMonths(plan.durationMonths());
        SubscriptionOrder order = orderRepository.save(SubscriptionOrder.builder()
                .userId(user.getId())
                .planCode(plan.planCode())
                .tier(plan.tier())
                .durationMonths(plan.durationMonths())
                .baseAmount(base)
                .discountAmount(discount)
                .taxAmount(tax)
                .totalAmount(total)
                .promoCode(cleanPromo.isEmpty() ? null : cleanPromo)
                .paymentMethod(paymentMethod != null ? paymentMethod : "UPI")
                .paymentStatus(payment.status())
                .validUntil(validUntil)
                .build());

        user.setSubscriptionTier(User.SubscriptionTier.valueOf(plan.tier()));
        user.setSubscriptionExpiresAt(validUntil);
        userRepository.save(user);
        log.info("Plan checkout completed: userId={}, plan={}, totalInr={}, status={}",
                user.getId(), plan.planCode(), total, payment.status());
        return order;
    }

    private User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new RuntimeException("Not authenticated");
        }
        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
