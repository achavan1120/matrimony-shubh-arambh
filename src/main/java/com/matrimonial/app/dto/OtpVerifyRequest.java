package com.matrimonial.app.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;

@Data
public class OtpVerifyRequest {

    @NotBlank(message = "Mobile number or email is required")
    @Size(max = 160, message = "Identifier must be 160 characters or fewer")
    @Pattern(regexp = OtpSendRequest.IDENTIFIER_REGEX, message = "Enter a valid email address or 10–15 digit mobile number")
    private String identifier;

    @NotBlank(message = "6-digit OTP code is required")
    @Pattern(regexp = "^[0-9]{6}$", message = "OTP must be exactly 6 digits")
    private String code;

    @Size(max = 20)
    private String profileCreatedFor = "SELF";

    private Boolean consentAccepted = false;

    private LocalDate dateOfBirth;

    @Size(max = 10)
    private String preferredLanguage = "en";
}
