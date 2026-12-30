package com.matrimonial.app.domain.port.in;

import com.matrimonial.app.dto.ChatRoomResponse;
import com.matrimonial.app.dto.ContactResponse;
import com.matrimonial.app.dto.MessageRequest;
import com.matrimonial.app.dto.MessageResponse;
import com.matrimonial.app.service.ChatService;

import java.util.List;
import java.util.Optional;

/**
 * Inbound Port (Driving Port) for 1-to-1 private real-time chat use cases.
 */
public interface ChatUseCase {
    List<ContactResponse> getContacts(boolean onlyAccepted);
    ChatRoomResponse createOrGetChatRoom(Long otherUserId);
    List<ChatRoomResponse> getMyChatRooms();
    List<MessageResponse> getMessages(Long chatRoomId, Integer limit, Long beforeId);
    ChatService.MessagesFetchResult fetchMessagesWithReceipt(Long chatRoomId, Integer limit, Long beforeId);
    MessageResponse sendMessage(Long chatRoomId, MessageRequest request);
    MessageResponse sendMessageAsUser(String userEmail, Long chatRoomId, MessageRequest request);
    Optional<ChatService.ReceiptNotification> markAsRead(Long chatRoomId);
    Optional<ChatService.ReceiptNotification> markAsReadAsUser(String userEmail, Long chatRoomId);
    Optional<ChatService.ReceiptNotification> markAsDeliveredAsUser(String userEmail, Long chatRoomId);
    ChatRoomResponse reportRoom(Long chatRoomId, String reason);
    void blockUser(Long userIdToBlock);
    void unblockUser(Long userIdToUnblock);
}
