package com.matrimonial.app.service;

import com.matrimonial.app.domain.port.in.ChatUseCase;
import com.matrimonial.app.domain.port.out.ChatPersistencePort;
import com.matrimonial.app.domain.port.out.PresencePort;
import com.matrimonial.app.dto.ChatRoomResponse;
import com.matrimonial.app.dto.ContactResponse;
import com.matrimonial.app.dto.MessageRequest;
import com.matrimonial.app.dto.MessageResponse;
import com.matrimonial.app.dto.ReadReceiptEvent;
import com.matrimonial.app.entity.CoManagerLink;
import com.matrimonial.app.entity.MessageStatus;
import com.matrimonial.app.entity.User;
import com.matrimonial.app.repository.CoManagerLinkRepository;
import com.matrimonial.app.repository.UserRepository;
import com.matrimonial.app.repository.jdbc.ChatJdbcRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class ChatService implements ChatUseCase {

    private static final int MAX_MESSAGE_LENGTH = 4000;
    private static final List<String> ALLOWED_ICEBREAKERS = List.of(
            "Hi! Great to see your profile.",
            "What do you enjoy doing on weekends?",
            "Would like to connect & talk further."
    );

    private final ChatPersistencePort chatJdbcRepository;
    private final ConnectionPolicy connectionPolicy;
    private final PresencePort presenceService;
    private final UserRepository userRepository;
    private final CoManagerLinkRepository coManagerLinkRepository;

    @Value("${matrimonial.chat.enforce-paid-messaging:false}")
    private boolean enforcePaidMessaging;

    @Transactional(readOnly = true)
    public List<ContactResponse> getContacts(boolean onlyAccepted) {
        Long currentUserId = getCurrentUserId();
        boolean filterAccepted = onlyAccepted || connectionPolicy.isEnforcementEnabled();
        List<ContactResponse> contacts = chatJdbcRepository.findContactsForUser(currentUserId, filterAccepted);
        contacts.forEach(c -> c.setOnline(presenceService.isOnline(c.getEmail())));
        return contacts;
    }

    public ChatRoomResponse createOrGetChatRoom(Long otherUserId) {
        Long currentUserId = getCurrentUserId();
        if (currentUserId.equals(otherUserId)) {
            throw new RuntimeException("Cannot create a chat room with yourself");
        }
        if (!chatJdbcRepository.existsUserById(otherUserId)) {
            throw new RuntimeException("User not found");
        }
        if (chatJdbcRepository.existsBlockedBetween(currentUserId, otherUserId)) {
            throw new RuntimeException("Users are blocked");
        }
        connectionPolicy.ensureCanMessage(currentUserId, otherUserId);

        return chatJdbcRepository.findChatRoomBetween(currentUserId, otherUserId)
                .orElseGet(() -> chatJdbcRepository.createChatRoom(
                        "chat_" + currentUserId + "_" + otherUserId,
                        currentUserId,
                        otherUserId
                ));
    }

    @Transactional(readOnly = true)
    public List<ChatRoomResponse> getMyChatRooms() {
        Long currentUserId = getCurrentUserId();
        return chatJdbcRepository.findChatRoomsByUser(currentUserId);
    }

    public List<MessageResponse> getMessages(Long chatRoomId) {
        return getMessages(chatRoomId, null, null);
    }

    public List<MessageResponse> getMessages(Long chatRoomId, Integer limit, Long beforeId) {
        return fetchMessagesWithReceipt(chatRoomId, limit, beforeId).messages();
    }

    public MessagesFetchResult fetchMessagesWithReceipt(Long chatRoomId, Integer limit, Long beforeId) {
        Long currentUserId = getCurrentUserId();
        ChatRoomResponse room = requireParticipantRoom(chatRoomId, currentUserId);
        ensureNotBlocked(room, currentUserId);
        List<MessageResponse> messages = chatJdbcRepository.findMessages(chatRoomId, limit, beforeId);
        LocalDateTime now = LocalDateTime.now();
        int updated = chatJdbcRepository.markAsRead(chatRoomId, currentUserId, now);
        Optional<ReceiptNotification> receipt = Optional.empty();
        if (updated > 0) {
            Long otherId = getOtherParticipantId(room, currentUserId);
            receipt = chatJdbcRepository.findEmailByUserId(otherId)
                    .map(email -> new ReceiptNotification(email, ReadReceiptEvent.builder()
                            .chatRoomId(chatRoomId)
                            .userId(currentUserId)
                            .status(MessageStatus.READ)
                            .timestamp(now)
                            .updatedCount(updated)
                            .build()));
        }
        return new MessagesFetchResult(messages, receipt);
    }

    public MessageResponse sendMessage(Long chatRoomId, MessageRequest request) {
        Long currentUserId = getCurrentUserId();
        return sendMessageForUser(currentUserId, chatRoomId, request);
    }

    public MessageResponse sendMessageAsUser(String userEmail, Long chatRoomId, MessageRequest request) {
        Long currentUserId = chatJdbcRepository.findUserIdByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return sendMessageForUser(currentUserId, chatRoomId, request);
    }

    private MessageResponse sendMessageForUser(Long currentUserId, Long chatRoomId, MessageRequest request) {
        if (request == null || request.getContent() == null || request.getContent().trim().isEmpty()) {
            throw new RuntimeException("Message content cannot be empty");
        }
        String trimmed = request.getContent().trim();
        if (trimmed.length() > MAX_MESSAGE_LENGTH) {
            throw new RuntimeException("Message content exceeds maximum length of " + MAX_MESSAGE_LENGTH);
        }

        ChatRoomResponse room = requireParticipantRoom(chatRoomId, currentUserId);
        ensureNotBlocked(room, currentUserId);

        Long otherUserId = getOtherParticipantId(room, currentUserId);
        connectionPolicy.ensureCanMessage(currentUserId, otherUserId);

        User sender = userRepository.findById(currentUserId).orElse(null);
        User recipient = userRepository.findById(otherUserId).orElse(null);

        // Enforce Co-Manager chat permission & resolve sender attribution label
        String senderLabel = null;
        if (sender != null && sender.getRole() == User.Role.CO_MANAGER) {
            List<CoManagerLink> managed = coManagerLinkRepository.findByCoManagerUserIdOrderByCreatedAtDesc(currentUserId);
            CoManagerLink active = managed.stream()
                    .filter(l -> l.getStatus() == CoManagerLink.Status.ACTIVE)
                    .findFirst()
                    .orElse(null);
            if (active != null && !active.isCanChat()) {
                throw new RuntimeException("Co-manager does not have permission to send chat messages.");
            }
            senderLabel = active != null ? active.getSenderLabel() : "Sent by Family";
        }

        // Optional free-tier messaging restriction (icebreakers only unless replying to a paid member)
        if (enforcePaidMessaging && sender != null && sender.getSubscriptionTier() == User.SubscriptionTier.FREE) {
            boolean recipientIsPaid = recipient != null && recipient.getSubscriptionTier() != User.SubscriptionTier.FREE;
            boolean isIcebreaker = ALLOWED_ICEBREAKERS.stream().anyMatch(p -> p.equalsIgnoreCase(trimmed));
            if (!recipientIsPaid && !isIcebreaker) {
                throw new RuntimeException("Free users can send pre-set icebreakers or reply to paid members. Upgrade to send custom messages.");
            }
        }

        // Immediately promote to DELIVERED when the recipient has an active WebSocket session.
        boolean recipientOnline = chatJdbcRepository.findEmailByUserId(otherUserId)
                .map(presenceService::isOnline)
                .orElse(false);
        MessageStatus initialStatus = recipientOnline ? MessageStatus.DELIVERED : MessageStatus.SENT;

        MessageResponse saved = chatJdbcRepository.saveMessage(chatRoomId, currentUserId, trimmed, initialStatus, senderLabel);
        if (log.isDebugEnabled()) {
            log.debug("Message saved: roomId={}, msgId={}, senderId={}, status={}",
                    chatRoomId, saved.getId(), currentUserId, initialStatus);
        }
        return saved;
    }

    public Optional<ReceiptNotification> markAsRead(Long chatRoomId) {
        Long currentUserId = getCurrentUserId();
        return markAsReadForUser(currentUserId, chatRoomId);
    }

    public Optional<ReceiptNotification> markAsReadAsUser(String userEmail, Long chatRoomId) {
        Long currentUserId = chatJdbcRepository.findUserIdByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return markAsReadForUser(currentUserId, chatRoomId);
    }

    public Optional<ReceiptNotification> markAsDeliveredAsUser(String userEmail, Long chatRoomId) {
        Long currentUserId = chatJdbcRepository.findUserIdByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));
        ChatRoomResponse room = requireParticipantRoom(chatRoomId, currentUserId);
        LocalDateTime now = LocalDateTime.now();
        int updated = chatJdbcRepository.markAsDelivered(chatRoomId, currentUserId, now);
        if (updated <= 0) {
            return Optional.empty();
        }
        Long otherId = getOtherParticipantId(room, currentUserId);
        return chatJdbcRepository.findEmailByUserId(otherId)
                .map(email -> new ReceiptNotification(email, ReadReceiptEvent.builder()
                        .chatRoomId(chatRoomId)
                        .userId(currentUserId)
                        .status(MessageStatus.DELIVERED)
                        .timestamp(now)
                        .updatedCount(updated)
                        .build()));
    }

    private Optional<ReceiptNotification> markAsReadForUser(Long currentUserId, Long chatRoomId) {
        ChatRoomResponse room = requireParticipantRoom(chatRoomId, currentUserId);
        LocalDateTime now = LocalDateTime.now();
        int updated = chatJdbcRepository.markAsRead(chatRoomId, currentUserId, now);
        if (updated <= 0) {
            return Optional.empty();
        }
        Long otherId = getOtherParticipantId(room, currentUserId);
        return chatJdbcRepository.findEmailByUserId(otherId)
                .map(email -> new ReceiptNotification(email, ReadReceiptEvent.builder()
                        .chatRoomId(chatRoomId)
                        .userId(currentUserId)
                        .status(MessageStatus.READ)
                        .timestamp(now)
                        .updatedCount(updated)
                        .build()));
    }

    public ChatRoomResponse reportRoom(Long chatRoomId, String reason) {
        Long currentUserId = getCurrentUserId();
        requireParticipantRoom(chatRoomId, currentUserId);
        if (reason == null || reason.trim().isEmpty()) {
            throw new RuntimeException("Report reason is required");
        }
        String trimmed = reason.trim();
        if (trimmed.length() > 500) {
            trimmed = trimmed.substring(0, 500);
        }
        chatJdbcRepository.markRoomReported(chatRoomId, currentUserId, trimmed);
        return chatJdbcRepository.findChatRoomById(chatRoomId)
                .orElseThrow(() -> new RuntimeException("Chat room not found"));
    }

    @Transactional(readOnly = true)
    public List<String> getParticipantEmails(Long chatRoomId) {
        chatJdbcRepository.findChatRoomById(chatRoomId)
                .orElseThrow(() -> new RuntimeException("Chat room not found"));
        return chatJdbcRepository.findParticipantEmails(chatRoomId);
    }

    @Transactional(readOnly = true)
    public Optional<String> getOtherParticipantEmail(Long chatRoomId, Long currentUserId) {
        return chatJdbcRepository.findChatRoomById(chatRoomId)
                .map(room -> getOtherParticipantId(room, currentUserId))
                .flatMap(chatJdbcRepository::findEmailByUserId);
    }

    public void unblockUser(Long userIdToUnblock) {
        Long currentUserId = getCurrentUserId();
        int deleted = chatJdbcRepository.deleteBlock(currentUserId, userIdToUnblock);
        if (deleted == 0) {
            throw new RuntimeException("User is not blocked by you");
        }
        chatJdbcRepository.syncRoomBlockedByPair(currentUserId, userIdToUnblock, false, null);
    }

    public void blockUser(Long userIdToBlock) {
        Long currentUserId = getCurrentUserId();
        if (currentUserId.equals(userIdToBlock)) {
            throw new RuntimeException("Cannot block yourself");
        }
        if (!chatJdbcRepository.existsUserById(userIdToBlock)) {
            throw new RuntimeException("User not found");
        }
        String pairKey = currentUserId < userIdToBlock
                ? currentUserId + "-" + userIdToBlock
                : userIdToBlock + "-" + currentUserId;
        if (chatJdbcRepository.existsBlockByPairKey(pairKey)) {
            throw new RuntimeException("Already blocked");
        }
        chatJdbcRepository.insertBlock(currentUserId, userIdToBlock, pairKey);
        chatJdbcRepository.syncRoomBlockedByPair(currentUserId, userIdToBlock, true, currentUserId);
        log.info("User blocked: blockerId={}, blockedId={}", currentUserId, userIdToBlock);
    }

    private ChatRoomResponse requireParticipantRoom(Long chatRoomId, Long userId) {
        ChatRoomResponse room = chatJdbcRepository.findChatRoomById(chatRoomId)
                .orElseThrow(() -> new RuntimeException("Chat room not found"));
        if (!room.getParticipant1Id().equals(userId) && !room.getParticipant2Id().equals(userId)) {
            throw new RuntimeException("Not a participant of this chat room");
        }
        return room;
    }

    private void ensureNotBlocked(ChatRoomResponse room, Long currentUserId) {
        Long otherParticipantId = getOtherParticipantId(room, currentUserId);
        if (room.isBlocked() || chatJdbcRepository.existsBlockedBetween(currentUserId, otherParticipantId)) {
            throw new RuntimeException("Users are blocked");
        }
    }

    private Long getOtherParticipantId(ChatRoomResponse room, Long currentUserId) {
        return room.getParticipant1Id().equals(currentUserId)
                ? room.getParticipant2Id()
                : room.getParticipant1Id();
    }

    private Long getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new RuntimeException("Not authenticated");
        }
        return chatJdbcRepository.findUserIdByEmail(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    public record ReceiptNotification(String recipientEmail, ReadReceiptEvent event) {}

    public record MessagesFetchResult(List<MessageResponse> messages, Optional<ReceiptNotification> receipt) {}
}
