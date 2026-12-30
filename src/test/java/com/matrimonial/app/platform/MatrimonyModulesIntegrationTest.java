package com.matrimonial.app.platform;

import com.matrimonial.app.entity.PartnerPreference;
import com.matrimonial.app.entity.SubscriptionOrder;
import com.matrimonial.app.entity.User;
import com.matrimonial.app.entity.VerificationSubmission;
import com.matrimonial.app.service.*;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MatrimonyModulesIntegrationTest {

    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private OtpService otpService;
    @Autowired private ExtendedProfileService extendedProfileService;
    @Autowired private DiscoveryService discoveryService;
    @Autowired private AccountAndMonetizationService accountService;
    @Autowired private ConnectionService connectionService;

    @BeforeEach
    void setUp() {
        cleanDb();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        cleanDb();
    }

    @Test
    void otpAuthWizardDiscoveryTrustSettingsAndPlansEndToEnd() {
        // Module A: OTP signup + underage check
        Map<String, Object> otpRes = otpService.sendOtp("alice@matrimony.test");
        String code = String.valueOf(otpRes.get("devOtp"));
        assertEquals(6, code.length());

        // Underage DOB blocked
        assertThrows(RuntimeException.class, () ->
                otpService.verifyOtpAndAuthenticate("alice@matrimony.test", code, "DAUGHTER", true, LocalDate.now().minusYears(16), "hi"));

        // Valid signup succeeds (CO_MANAGER role for DAUGHTER)
        var aliceAuth = otpService.verifyOtpAndAuthenticate("alice@matrimony.test", code, "DAUGHTER", true, LocalDate.of(1996, 5, 10), "hi");
        assertEquals("CO_MANAGER", aliceAuth.getRole());

        // Register Bob via OTP
        String bobCode = String.valueOf(otpService.sendOtp("bob@matrimony.test").get("devOtp"));
        var bobAuth = otpService.verifyOtpAndAuthenticate("bob@matrimony.test", bobCode, "SELF", true, LocalDate.of(1994, 8, 20), "en");

        // Wizard save with bio contact-info moderation on FREE tier
        authenticateAs(aliceAuth.getEmail());
        Map<String, Object> aliceWizard = new HashMap<>();
        aliceWizard.put("fullName", "Alice Sharma");
        aliceWizard.put("gender", "Female");
        aliceWizard.put("heightCm", 165);
        aliceWizard.put("maritalStatus", "Never Married");
        aliceWizard.put("religion", "Hindu");
        aliceWizard.put("city", "Pune");
        aliceWizard.put("education", "B.Tech");
        aliceWizard.put("occupation", "Engineer");
        aliceWizard.put("bio", "Call me at 9876543210 or email alice@gmail.com");
        aliceWizard.put("photoPrivacy", "ACCEPTED_ONLY");
        Map<String, Object> savedAlice = extendedProfileService.saveWizardStep(aliceWizard);
        assertTrue(String.valueOf(savedAlice.get("bio")).contains("[phone hidden]"));
        assertTrue(String.valueOf(savedAlice.get("bio")).contains("[email hidden]"));

        // Partner preferences for Alice
        PartnerPreference pref = PartnerPreference.builder()
                .minAge(25).maxAge(36).religions("Hindu").locations("Pune").strictFilter(false).build();
        extendedProfileService.savePartnerPreferences(pref);

        // Save Bob's profile
        authenticateAs(bobAuth.getEmail());
        Map<String, Object> bobWizard = new HashMap<>();
        bobWizard.put("fullName", "Bob Verma");
        bobWizard.put("gender", "Male");
        bobWizard.put("heightCm", 178);
        bobWizard.put("maritalStatus", "Never Married");
        bobWizard.put("religion", "Hindu");
        bobWizard.put("city", "Pune");
        bobWizard.put("education", "MBA");
        bobWizard.put("occupation", "Product Manager");
        bobWizard.put("photoUrl", "https://example.com/bob.jpg");
        extendedProfileService.saveWizardStep(bobWizard);

        // Module B: Home Feed + Search + Detail + Shortlist + Photo Request
        authenticateAs(aliceAuth.getEmail());
        Map<String, Object> feed = discoveryService.getHomeFeed();
        assertNotNull(feed.get("summary"));
        assertFalse(((List<?>) feed.get("dailyTopPicks")).isEmpty());

        var searchHits = discoveryService.search(Map.of("city", "Pune", "religion", "Hindu"), 0, 10);
        assertEquals(1, searchHits.size());

        Map<String, Object> bobDetail = discoveryService.getFullProfileDetail(bobAuth.getUserId());
        assertEquals("Bob Verma", bobDetail.get("displayName"));
        assertTrue(((Integer) bobDetail.get("matchScore")) >= 70);

        var shortlistRes = discoveryService.toggleShortlist(bobAuth.getUserId(), "Very compatible family values");
        assertEquals(true, shortlistRes.get("shortlisted"));

        // Module C: Interest + Activity Hub
        var interest = connectionService.sendInterestRequest(bobAuth.getUserId());
        authenticateAs(bobAuth.getEmail());
        Map<String, Object> bobHub = discoveryService.getActivityHub();
        assertEquals(1, ((List<?>) bobHub.get("received")).size());
        connectionService.acceptRequest(interest.getId());

        // Module D: Trust & Verification + Settings + Export + Safety Tickets
        VerificationSubmission v = accountService.submitVerification("GOVT_ID", "Passport", "P1234567");
        assertEquals(VerificationSubmission.Status.APPROVED, v.getStatus());
        assertTrue(v.isRawFilePurged());
        assertEquals(true, accountService.getVerificationStatus().get("idVerified"));

        accountService.updateAccountSettings(Map.of("accountStatus", "SNOOZED", "snoozeWeeks", 2));
        Map<String, Object> exported = accountService.exportMyData();
        assertEquals("SNOOZED", exported.get("accountStatus"));

        var ticket = accountService.submitTicket("Safety", "Test ticket", "Need help with privacy settings");
        assertNotNull(ticket.getId());
        assertEquals(1, ((List<?>) accountService.getSafetyCenter().get("tickets")).size());

        // Module E: Membership Plan Checkout with Promo & GST
        SubscriptionOrder order = accountService.checkoutPlan("GOLD_3M", "WELCOME10", "UPI");
        assertEquals("GOLD", order.getTier());
        assertEquals("PAID", order.getPaymentStatus());
        assertTrue(order.getDiscountAmount() > 0);
        assertTrue(order.getTaxAmount() > 0);
        assertEquals("GOLD", accountService.getPlansAndHistory().get("currentTier"));
    }

    private void authenticateAs(String email) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(email, null, List.of()));
    }

    private void cleanDb() {
        jdbcTemplate.execute("DELETE FROM subscription_orders");
        jdbcTemplate.execute("DELETE FROM help_tickets");
        jdbcTemplate.execute("DELETE FROM notification_preferences");
        jdbcTemplate.execute("DELETE FROM verification_submissions");
        jdbcTemplate.execute("DELETE FROM photo_access_requests");
        jdbcTemplate.execute("DELETE FROM saved_searches");
        jdbcTemplate.execute("DELETE FROM hidden_profiles");
        jdbcTemplate.execute("DELETE FROM profile_views");
        jdbcTemplate.execute("DELETE FROM shortlists");
        jdbcTemplate.execute("DELETE FROM profile_photos");
        jdbcTemplate.execute("DELETE FROM otp_codes");
        jdbcTemplate.execute("DELETE FROM partner_preferences");
        jdbcTemplate.execute("DELETE FROM connection_requests");
        jdbcTemplate.execute("DELETE FROM blocked_users");
        jdbcTemplate.execute("DELETE FROM messages");
        jdbcTemplate.execute("DELETE FROM chat_rooms");
        jdbcTemplate.execute("DELETE FROM user_profiles");
        jdbcTemplate.execute("DELETE FROM users");
    }
}
