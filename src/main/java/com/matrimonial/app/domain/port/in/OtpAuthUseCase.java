package com.matrimonial.app.domain.port.in;

import com.matrimonial.app.dto.AuthResponse;

import java.time.LocalDate;
import java.util.Map;

/**
 * Inbound Port (Driving Port) for OTP authentication and age/consent-verified onboarding.
 */
public interface OtpAuthUseCase {
    Map<String, Object> sendOtp(String identifier);
    AuthResponse verifyOtpAndAuthenticate(
            String identifier,
            String code,
            String profileCreatedFor,
            Boolean consentAccepted,
            LocalDate dateOfBirth,
            String preferredLanguage);
}
