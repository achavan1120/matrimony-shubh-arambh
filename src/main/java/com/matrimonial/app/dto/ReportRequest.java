package com.matrimonial.app.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ReportRequest {
    @NotBlank(message = "Report reason is required")
    @Size(max = 500, message = "Report reason must be 500 characters or less")
    private String reason;
}
