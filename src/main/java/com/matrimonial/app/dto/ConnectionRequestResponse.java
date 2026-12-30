package com.matrimonial.app.dto;

import com.matrimonial.app.entity.ConnectionRequest;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ConnectionRequestResponse {
    private Long id;
    private Long senderId;
    private Long receiverId;
    private ConnectionRequest.Status status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
