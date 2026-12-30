package com.matrimonial.app.dto;

import com.matrimonial.app.entity.MessageStatus;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class MessageResponse {
    private Long id;
    private Long chatRoomId;
    private Long senderId;
    private String content;
    private LocalDateTime sentAt;
    private MessageStatus status;
    private LocalDateTime deliveredAt;
    private LocalDateTime readAt;
    private String senderLabel;
    private boolean read;
}
