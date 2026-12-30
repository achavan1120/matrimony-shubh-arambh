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
public class ReadReceiptEvent {
    private Long chatRoomId;
    private Long userId;
    private MessageStatus status;
    private LocalDateTime timestamp;
    private int updatedCount;
}
