package com.matrimonial.app.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class PhotoUrlRequest {

    @NotBlank(message = "Photo URL is required")
    @Size(max = 1000, message = "Photo URL must be 1000 characters or fewer")
    @Pattern(regexp = "^https?://\\S+$", message = "Photo URL must be a valid http:// or https:// URL")
    private String photoUrl;

    private boolean primary = false;
}
