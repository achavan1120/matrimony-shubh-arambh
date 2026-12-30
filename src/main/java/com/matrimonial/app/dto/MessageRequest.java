package com.matrimonial.app.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class MessageRequest {
    private Long chatRoomId;

    @NotBlank(message = "Message content cannot be empty")
    @Size(max = 4000, message = "Message content must be 4000 characters or fewer")
    private String content;
}
