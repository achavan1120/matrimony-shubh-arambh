package com.matrimonial.app.domain.port.out;

import com.matrimonial.app.dto.ChatRoomResponse;
import com.matrimonial.app.dto.ContactResponse;
import com.matrimonial.app.dto.MessageResponse;
import com.matrimonial.app.entity.MessageStatus;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Outbound Port (Driven Port) for chat room, message, and block persistence.
 */
public interface ChatPersistencePort {
    List<ContactResponse> findContactsForUser(Long currentUserId, boolean onlyAcceptedConnections);
    Optional<ChatRoomResponse> findChatRoomById(Long roomId);
    Optional<ChatRoomResponse> findChatRoomBetween(Long userA, Long userB);
    List<ChatRoomResponse> findChatRoomsByUser(Long userId);
    ChatRoomResponse createChatRoom(String name, Long participant1Id, Long participant2Id);
    void syncRoomBlockedByPair(Long userA, Long userB, boolean blocked, Long blockedByUserId);
    int markRoomReported(Long roomId, Long reportedByUserId, String reason);
    boolean existsUserById(Long userId);
    Optional<Long> findUserIdByEmail(String email);
    Optional<String> findEmailByUserId(Long userId);
    boolean existsBlockedBetween(Long userA, Long userB);
    boolean existsBlockByPairKey(String pairKey);
    void insertBlock(Long blockerId, Long blockedId, String pairKey);
    int deleteBlock(Long blockerId, Long blockedId);
    MessageResponse saveMessage(Long chatRoomId, Long senderId, String content, MessageStatus status, String senderLabel);
    List<MessageResponse> findMessages(Long chatRoomId, Integer limit, Long beforeId);
    int markAsDelivered(Long chatRoomId, Long recipientId, LocalDateTime deliveredAt);
    int markAsRead(Long chatRoomId, Long recipientId, LocalDateTime readAt);
    List<String> findParticipantEmails(Long chatRoomId);
}
