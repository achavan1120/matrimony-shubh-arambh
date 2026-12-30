package com.matrimonial.app.service.strategy;

import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public class SandboxPaymentGateway implements PaymentGateway {
    @Override
    public PaymentResult charge(Long userId, String planCode, long totalAmountInr, String paymentMethod) {
        String ref = "SBX-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        return new PaymentResult(true, "PAID", ref);
    }
}
