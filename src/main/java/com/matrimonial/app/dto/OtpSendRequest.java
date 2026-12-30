package com.matrimonial.app.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class OtpSendRequest {

    // Accepts either a valid email address or a 10-15 digit phone number (optional leading +)
    public static final String IDENTIFIER_REGEX =
            "^(?:[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}|\\+?[0-9]{10,15})$";

    @NotBlank(message = "Mobile number or email is required")
    @Size(max = 160, message = "Identifier must be 160 characters or fewer")
    @Pattern(regexp = IDENTIFIER_REGEX, message = "Enter a valid email address or 10–15 digit mobile number")
    private String identifier;
}
