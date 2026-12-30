package com.matrimonial.app.dto;

import lombok.Data;

@Data
public class ChatRoomResponse {
    private Long id;
    private String name;
    private Long participant1Id;
    private Long participant2Id;
    private boolean blocked;
    private Long blockedByUserId;
    private boolean reported;
    private Long reportedByUserId;
    private String reportReason;
}
