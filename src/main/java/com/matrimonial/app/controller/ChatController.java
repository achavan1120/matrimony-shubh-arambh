package com.matrimonial.app.controller;

import com.matrimonial.app.dto.ChatRoomResponse;
import com.matrimonial.app.dto.ContactResponse;
import com.matrimonial.app.dto.MessageRequest;
import com.matrimonial.app.dto.MessageResponse;
import com.matrimonial.app.dto.ReportRequest;
import com.matrimonial.app.service.ChatService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Chat", description = "1-to-1 private chat rooms, contacts, receipts, blocking, and reporting")
@SecurityRequirement(name = "bearerAuth")
public class ChatController {

    private final ChatService chatService;
    private final SimpMessagingTemplate messagingTemplate;

    @Operation(summary = "List discoverable chat contacts",
            description = "Returns matrimony users with profile info, online/offline status, last message preview, unread count, and block/report flags")
    @GetMapping("/contacts")
    public ResponseEntity<List<ContactResponse>> getContacts(
            @Parameter(description = "If true, only include users with ACCEPTED connection requests")
            @RequestParam(name = "onlyAccepted", defaultValue = "false") boolean onlyAccepted) {
        return ResponseEntity.ok(chatService.getContacts(onlyAccepted));
    }

    @Operation(summary = "Create or get a chat room with another user",
            description = "Returns an existing chat room between the current user and the other user, or creates a new one")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Chat room returned",
                    content = @Content(schema = @Schema(implementation = ChatRoomResponse.class))),
            @ApiResponse(responseCode = "400", description = "Users are blocked or not connected", content = @Content),
            @ApiResponse(responseCode = "401", description = "Unauthenticated", content = @Content)
    })
    @PostMapping("/room/{otherUserId}")
    public ResponseEntity<ChatRoomResponse> createOrGetRoom(
            @Parameter(description = "ID of the other user") @PathVariable Long otherUserId) {
        return ResponseEntity.ok(chatService.createOrGetChatRoom(otherUserId));
    }

    @Operation(summary = "List current user's chat rooms",
            description = "Returns all chat rooms the authenticated user participates in")
    @GetMapping("/rooms")
    public ResponseEntity<List<ChatRoomResponse>> getMyRooms() {
        return ResponseEntity.ok(chatService.getMyChatRooms());
    }

    @Operation(summary = "Get messages in a chat room",
            description = "Returns chronological chat history (supports optional limit/beforeId cursor pagination) and marks incoming messages as READ")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Messages returned",
                    content = @Content(schema = @Schema(implementation = MessageResponse.class))),
            @ApiResponse(responseCode = "400", description = "Not a participant or users blocked", content = @Content),
            @ApiResponse(responseCode = "401", description = "Unauthenticated", content = @Content)
    })
    @GetMapping("/room/{roomId}/messages")
    public ResponseEntity<List<MessageResponse>> getMessages(
            @Parameter(description = "Chat room ID") @PathVariable Long roomId,
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Long beforeId) {
        ChatService.MessagesFetchResult result = chatService.fetchMessagesWithReceipt(roomId, limit, beforeId);
        result.receipt().ifPresent(this::sendReceipt);
        return ResponseEntity.ok(result.messages());
    }

    @Operation(summary = "Send a message to a chat room",
            description = "Persists and broadcasts a private 1-to-1 message to both participants")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Message sent",
                    content = @Content(schema = @Schema(implementation = MessageResponse.class))),
            @ApiResponse(responseCode = "400", description = "Not a participant, users blocked, or invalid content", content = @Content),
            @ApiResponse(responseCode = "401", description = "Unauthenticated", content = @Content)
    })
    @PostMapping("/room/{roomId}/send")
    public ResponseEntity<MessageResponse> sendMessage(
            @Parameter(description = "Chat room ID") @PathVariable Long roomId,
            @RequestBody @Valid MessageRequest request) {
        MessageResponse saved = chatService.sendMessage(roomId, request);
        broadcastToRoom(roomId, saved);
        return ResponseEntity.ok(saved);
    }

    @Operation(summary = "Mark incoming messages in a room as READ",
            description = "Marks all unread messages from the other user as READ and notifies the sender over WebSocket")
    @PostMapping("/room/{roomId}/read")
    public ResponseEntity<Void> markRoomRead(@PathVariable Long roomId) {
        chatService.markAsRead(roomId).ifPresent(this::sendReceipt);
        return ResponseEntity.ok().build();
    }

    @Operation(summary = "Block a user",
            description = "Blocks another user and flags any shared chat room to prevent unwanted messages")
    @PostMapping("/block/{userId}")
    public ResponseEntity<Void> blockUser(
            @Parameter(description = "ID of the user to block") @PathVariable Long userId) {
        chatService.blockUser(userId);
        return ResponseEntity.ok().build();
    }

    @Operation(summary = "Unblock a user",
            description = "Removes a block created by the current user and clears the room block flag")
    @DeleteMapping("/block/{userId}")
    public ResponseEntity<Void> unblockUser(
            @Parameter(description = "ID of the user to unblock") @PathVariable Long userId) {
        chatService.unblockUser(userId);
        return ResponseEntity.ok().build();
    }

    @Operation(summary = "Report a chat room / user",
            description = "Flags the chat room as reported with a reason for moderation review")
    @PostMapping("/room/{roomId}/report")
    public ResponseEntity<ChatRoomResponse> reportRoom(
            @PathVariable Long roomId,
            @Valid @RequestBody ReportRequest request) {
        return ResponseEntity.ok(chatService.reportRoom(roomId, request.getReason()));
    }

    @MessageMapping("/chat.send")
    public void sendMessageStomp(@Payload MessageRequest request, Principal principal) {
        if (principal == null) {
            throw new RuntimeException("Not authenticated");
        }
        MessageResponse saved = chatService.sendMessageAsUser(
                principal.getName(), request.getChatRoomId(), request);
        broadcastToRoom(request.getChatRoomId(), saved);
    }

    @MessageMapping("/chat.read")
    public void markReadStomp(@Payload Map<String, Object> payload, Principal principal) {
        if (principal == null || payload == null || !payload.containsKey("chatRoomId")) {
            return;
        }
        Long roomId = Long.valueOf(String.valueOf(payload.get("chatRoomId")));
        chatService.markAsReadAsUser(principal.getName(), roomId).ifPresent(this::sendReceipt);
    }

    @MessageMapping("/chat.delivered")
    public void markDeliveredStomp(@Payload Map<String, Object> payload, Principal principal) {
        if (principal == null || payload == null || !payload.containsKey("chatRoomId")) {
            return;
        }
        Long roomId = Long.valueOf(String.valueOf(payload.get("chatRoomId")));
        chatService.markAsDeliveredAsUser(principal.getName(), roomId).ifPresent(this::sendReceipt);
    }

    private void broadcastToRoom(Long roomId, MessageResponse saved) {
        for (String email : chatService.getParticipantEmails(roomId)) {
            messagingTemplate.convertAndSendToUser(email, "/queue/messages", saved);
        }
    }

    private void sendReceipt(ChatService.ReceiptNotification notification) {
        messagingTemplate.convertAndSendToUser(
                notification.recipientEmail(),
                "/queue/receipts",
                notification.event()
        );
    }
}
