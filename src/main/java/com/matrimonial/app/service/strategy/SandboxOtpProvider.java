package com.matrimonial.app.service.strategy;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

@Component
@Slf4j
public class SandboxOtpProvider implements OtpProvider {
    @Override
    public void sendOtp(String identifier, String code) {
        log.info("[SANDBOX OTP] Sent OTP {} to {}", code, identifier);
    }
}
