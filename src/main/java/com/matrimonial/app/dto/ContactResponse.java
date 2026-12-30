package com.matrimonial.app.dto;

import com.matrimonial.app.entity.MessageStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContactResponse {
    private Long userId;
    private String fullName;
    private String email;
    private String photoUrl;
    private boolean online;
    private Long chatRoomId;
    private String lastMessage;
    private Long lastMessageSenderId;
    private LocalDateTime lastMessageAt;
    private MessageStatus lastMessageStatus;
    private long unreadCount;
    private boolean blocked;
    private boolean reported;
    private String connectionStatus;
}
