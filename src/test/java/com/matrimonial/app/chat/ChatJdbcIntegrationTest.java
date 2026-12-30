package com.matrimonial.app.chat;

import com.matrimonial.app.dto.ChatRoomResponse;
import com.matrimonial.app.dto.ConnectionRequestResponse;
import com.matrimonial.app.dto.ContactResponse;
import com.matrimonial.app.dto.MessageRequest;
import com.matrimonial.app.dto.MessageResponse;
import com.matrimonial.app.entity.ConnectionRequest;
import com.matrimonial.app.entity.MessageStatus;
import com.matrimonial.app.entity.User;
import com.matrimonial.app.entity.UserProfile;
import com.matrimonial.app.repository.UserProfileRepository;
import com.matrimonial.app.repository.UserRepository;
import com.matrimonial.app.repository.jdbc.ChatJdbcRepository;
import com.matrimonial.app.repository.jdbc.ConnectionJdbcRepository;
import com.matrimonial.app.service.ChatService;
import com.matrimonial.app.service.ConnectionService;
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

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ChatJdbcIntegrationTest {

    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private UserRepository userRepository;
    @Autowired private UserProfileRepository profileRepository;
    @Autowired private ChatJdbcRepository chatJdbcRepository;
    @Autowired private ConnectionJdbcRepository connectionJdbcRepository;
    @Autowired private ChatService chatService;
    @Autowired private ConnectionService connectionService;

    private User alice;
    private User bob;

    @BeforeEach
    void setUp() {
        cleanDb();
        alice = createUserWithProfile("alice_jdbc@example.com", "Alice Sharma", "Female");
        bob = createUserWithProfile("bob_jdbc@example.com", "Bob Verma", "Male");
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        cleanDb();
    }

    @Test
    void contactDiscoveryReturnsProfilePreviewUnreadAndFlags() {
        authenticateAs(alice.getEmail());
        ChatRoomResponse room = chatService.createOrGetChatRoom(bob.getId());

        MessageRequest first = new MessageRequest();
        first.setChatRoomId(room.getId());
        first.setContent("Hi Bob!");
        chatService.sendMessage(room.getId(), first);

        authenticateAs(bob.getEmail());
        MessageRequest reply = new MessageRequest();
        reply.setChatRoomId(room.getId());
        reply.setContent("Hey Alice, nice to meet you!");
        chatService.sendMessage(room.getId(), reply);

        authenticateAs(alice.getEmail());
        List<ContactResponse> contacts = chatService.getContacts(false);
        assertEquals(1, contacts.size());

        ContactResponse bobContact = contacts.get(0);
        assertEquals(bob.getId(), bobContact.getUserId());
        assertEquals("Bob Verma", bobContact.getFullName());
        assertEquals("https://example.com/bob_jdbc@example.com.jpg", bobContact.getPhotoUrl());
        assertEquals(room.getId(), bobContact.getChatRoomId());
        assertEquals("Hey Alice, nice to meet you!", bobContact.getLastMessage());
        assertEquals(1L, bobContact.getUnreadCount());
        assertFalse(bobContact.isBlocked());
        assertFalse(bobContact.isReported());
    }

    @Test
    void readReceiptLifecycleAndCursorPaginationWork() {
        authenticateAs(alice.getEmail());
        ChatRoomResponse room = chatService.createOrGetChatRoom(bob.getId());

        for (int i = 1; i <= 3; i++) {
            MessageRequest req = new MessageRequest();
            req.setChatRoomId(room.getId());
            req.setContent("Message " + i);
            MessageResponse saved = chatService.sendMessage(room.getId(), req);
            assertEquals(MessageStatus.SENT, saved.getStatus());
            assertNotNull(saved.getSentAt());
        }

        // Bob receives (DELIVERED)
        int delivered = chatJdbcRepository.markAsDelivered(room.getId(), bob.getId(), LocalDateTime.now());
        assertEquals(3, delivered);
        List<MessageResponse> afterDelivered = chatJdbcRepository.findMessages(room.getId(), null, null);
        assertTrue(afterDelivered.stream().allMatch(m -> m.getStatus() == MessageStatus.DELIVERED && m.getDeliveredAt() != null));

        // Cursor pagination returns latest 2 in ascending order
        List<MessageResponse> page = chatJdbcRepository.findMessages(room.getId(), 2, null);
        assertEquals(2, page.size());
        assertEquals("Message 2", page.get(0).getContent());
        assertEquals("Message 3", page.get(1).getContent());

        // Bob reads (READ)
        authenticateAs(bob.getEmail());
        ChatService.MessagesFetchResult fetch = chatService.fetchMessagesWithReceipt(room.getId(), null, null);
        assertTrue(fetch.receipt().isPresent());
        assertEquals(alice.getEmail(), fetch.receipt().get().recipientEmail());
        assertEquals(MessageStatus.READ, fetch.receipt().get().event().getStatus());
        assertEquals(3, fetch.receipt().get().event().getUpdatedCount());

        List<MessageResponse> afterRead = chatJdbcRepository.findMessages(room.getId(), null, null);
        assertTrue(afterRead.stream().allMatch(m -> m.getStatus() == MessageStatus.READ && m.isRead() && m.getReadAt() != null));
    }

    @Test
    void blockAndReportFlagsPersistOnChatRoom() {
        authenticateAs(alice.getEmail());
        ChatRoomResponse room = chatService.createOrGetChatRoom(bob.getId());

        ChatRoomResponse reported = chatService.reportRoom(room.getId(), "Spam messages");
        assertTrue(reported.isReported());
        assertEquals(alice.getId(), reported.getReportedByUserId());
        assertEquals("Spam messages", reported.getReportReason());

        chatService.blockUser(bob.getId());
        ChatRoomResponse blocked = chatJdbcRepository.findChatRoomById(room.getId()).orElseThrow();
        assertTrue(blocked.isBlocked());
        assertEquals(alice.getId(), blocked.getBlockedByUserId());

        chatService.unblockUser(bob.getId());
        ChatRoomResponse unblocked = chatJdbcRepository.findChatRoomById(room.getId()).orElseThrow();
        assertFalse(unblocked.isBlocked());
        assertNull(unblocked.getBlockedByUserId());
    }

    @Test
    void connectionRequestLifecycleUpdatesIsConnected() {
        authenticateAs(alice.getEmail());
        assertFalse(connectionJdbcRepository.isConnected(alice.getId(), bob.getId()));

        ConnectionRequestResponse req = connectionService.sendInterestRequest(bob.getId());
        assertEquals(ConnectionRequest.Status.PENDING, req.getStatus());
        assertFalse(connectionJdbcRepository.isConnected(alice.getId(), bob.getId()));

        authenticateAs(bob.getEmail());
        ConnectionRequestResponse accepted = connectionService.acceptRequest(req.getId());
        assertEquals(ConnectionRequest.Status.ACCEPTED, accepted.getStatus());
        assertTrue(connectionJdbcRepository.isConnected(alice.getId(), bob.getId()));
        assertTrue(connectionJdbcRepository.isConnected(bob.getId(), alice.getId()));
    }

    private User createUserWithProfile(String email, String fullName, String gender) {
        User u = userRepository.save(User.builder()
                .email(email)
                .password("encoded-pass")
                .role(User.Role.MEMBER)
                .enabled(true)
                .build());
        profileRepository.save(UserProfile.builder()
                .user(u)
                .fullName(fullName)
                .age(28)
                .gender(gender)
                .religion("Hindu")
                .photoUrl("https://example.com/" + email + ".jpg")
                .build());
        return u;
    }

    private void authenticateAs(String email) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(email, null, List.of()));
    }

    private void cleanDb() {
        jdbcTemplate.execute("DELETE FROM connection_requests");
        jdbcTemplate.execute("DELETE FROM blocked_users");
        jdbcTemplate.execute("DELETE FROM messages");
        jdbcTemplate.execute("DELETE FROM chat_rooms");
        jdbcTemplate.execute("DELETE FROM user_profiles");
        jdbcTemplate.execute("DELETE FROM users");
    }
}
