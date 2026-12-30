package com.matrimonial.app.platform;

import com.matrimonial.app.controller.ExtendedFeaturesController;
import com.matrimonial.app.entity.CoManagerLink;
import com.matrimonial.app.entity.ConsentLog;
import com.matrimonial.app.entity.User;
import com.matrimonial.app.entity.UserProfile;
import com.matrimonial.app.repository.UserProfileRepository;
import com.matrimonial.app.repository.UserRepository;
import com.matrimonial.app.service.CoManagerService;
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

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ExtendedFeaturesIntegrationTest {

    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private UserRepository userRepository;
    @Autowired private UserProfileRepository profileRepository;
    @Autowired private CoManagerService coManagerService;
    @Autowired private ExtendedFeaturesController extendedController;

    private User alice;
    private User parent;

    @BeforeEach
    void setUp() {
        cleanDb();
        alice = userRepository.save(User.builder()
                .email("alice_ext@test.com").password("pw").role(User.Role.MEMBER)
                .subscriptionTier(User.SubscriptionTier.GOLD).enabled(true).build());
        parent = userRepository.save(User.builder()
                .email("father_ext@test.com").password("pw").role(User.Role.MEMBER)
                .enabled(true).build());
        profileRepository.save(UserProfile.builder()
                .user(alice).fullName("Alice Rao").age(27).gender("Female")
                .religion("Hindu").city("Bengaluru").phone("9998887776").build());
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        cleanDb();
    }

    @Test
    void coManagerRevealBiodataDeactivationAndConsentsWork() {
        // 1. Co-Manager invite & accept
        authenticateAs(alice.getEmail());
        CoManagerLink invite = coManagerService.createInvite("father_ext@test.com", "Father", true, true, false);
        assertEquals(CoManagerLink.Status.PENDING, invite.getStatus());
        assertEquals("Sent by Father", invite.getSenderLabel());

        authenticateAs(parent.getEmail());
        CoManagerLink linked = coManagerService.acceptInvite(invite.getInviteCode());
        assertEquals(CoManagerLink.Status.ACTIVE, linked.getStatus());
        assertEquals(parent.getId(), linked.getCoManagerUserId());

        // 2. Contact reveal consumes 1 credit on first view, 0 on repeat view
        authenticateAs(alice.getEmail());
        Map<String, Object> firstReveal = extendedController.revealContact(alice.getId()).getBody();
        assertNotNull(firstReveal);
        assertEquals(true, firstReveal.get("creditConsumed"));
        assertEquals(29L, firstReveal.get("creditsRemaining"));

        Map<String, Object> secondReveal = extendedController.revealContact(alice.getId()).getBody();
        assertEquals(false, secondReveal.get("creditConsumed"));
        assertEquals(29L, secondReveal.get("creditsRemaining"));

        // 3. Biodata PDF/WhatsApp export with contact masking
        Map<String, Object> biodata = extendedController.generateBiodata(alice.getId(), true).getBody();
        assertNotNull(biodata);
        assertTrue(String.valueOf(biodata.get("biodataText")).contains("Protected"));
        assertFalse(String.valueOf(biodata.get("biodataText")).contains("9998887776"));

        // 4. DPDP Consent log & 30-day erasure SLA
        ConsentLog consent = extendedController.recordConsent(Map.of("purpose", "HOROSCOPE_DATA", "granted", true)).getBody();
        assertNotNull(consent);
        assertEquals("DPDP-v1.0", consent.getPolicyVersion());
        assertEquals(30, consent.getErasureSlaDays());

        // 5. Found My Match deactivation issues a voucher
        Map<String, Object> deactivated = extendedController.deactivateWithFeedback(Map.of(
                "reason", "FOUND_MATCH_APP",
                "metOnApp", true,
                "partnerName", "Rohan",
                "storyText", "We met here and got engaged!"
        )).getBody();
        assertNotNull(deactivated);
        assertEquals("DEACTIVATED", deactivated.get("accountStatus"));
        assertTrue(String.valueOf(deactivated.get("voucherCode")).startsWith("MATCH-"));
    }

    private void authenticateAs(String email) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(email, null, List.of()));
    }

    private void cleanDb() {
        jdbcTemplate.execute("DELETE FROM consent_logs");
        jdbcTemplate.execute("DELETE FROM success_stories");
        jdbcTemplate.execute("DELETE FROM contact_view_logs");
        jdbcTemplate.execute("DELETE FROM co_manager_links");
        jdbcTemplate.execute("DELETE FROM user_profiles");
        jdbcTemplate.execute("DELETE FROM users");
    }
}
