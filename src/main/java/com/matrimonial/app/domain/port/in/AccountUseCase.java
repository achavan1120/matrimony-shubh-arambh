package com.matrimonial.app.domain.port.in;

import com.matrimonial.app.entity.HelpTicket;
import com.matrimonial.app.entity.NotificationPreference;
import com.matrimonial.app.entity.SubscriptionOrder;
import com.matrimonial.app.entity.VerificationSubmission;

import java.util.Map;

/**
 * Inbound Port (Driving Port) for trust/KYC, privacy settings, safety center, and membership plans.
 */
public interface AccountUseCase {
    VerificationSubmission submitVerification(String type, String documentType, String referenceValue);
    Map<String, Object> getVerificationStatus();
    NotificationPreference getNotificationPreferences();
    NotificationPreference saveNotificationPreferences(NotificationPreference incoming);
    Map<String, Object> updateAccountSettings(Map<String, Object> body);
    Map<String, Object> exportMyData();
    Map<String, Object> getSafetyCenter();
    HelpTicket submitTicket(String category, String subject, String description);
    Map<String, Object> getPlansAndHistory();
    SubscriptionOrder checkoutPlan(String planCode, String promoCode, String paymentMethod);
}
