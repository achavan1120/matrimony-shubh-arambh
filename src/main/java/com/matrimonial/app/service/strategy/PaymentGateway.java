package com.matrimonial.app.service.strategy;

/**
 * Port interface for payment gateway checkout (swap SandboxPaymentGateway for Razorpay/Stripe/IAP in prod).
 */
public interface PaymentGateway {
    PaymentResult charge(Long userId, String planCode, long totalAmountInr, String paymentMethod);

    record PaymentResult(boolean success, String status, String transactionRef) {}
}
