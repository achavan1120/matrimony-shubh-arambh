package com.matrimonial.app.service.strategy;

/**
 * Port interface for sending OTP codes via SMS/Email (swap SandboxOtpProvider for Twilio/MSG91/SES in prod).
 */
public interface OtpProvider {
    void sendOtp(String identifier, String code);
}
