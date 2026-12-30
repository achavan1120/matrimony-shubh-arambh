package com.matrimonial.app.controller;

import com.matrimonial.app.dto.TicketRequest;
import com.matrimonial.app.entity.HelpTicket;
import com.matrimonial.app.entity.NotificationPreference;
import com.matrimonial.app.entity.SubscriptionOrder;
import com.matrimonial.app.entity.VerificationSubmission;
import com.matrimonial.app.service.AccountAndMonetizationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/account")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Trust, Settings, Safety & Plans", description = "KYC verification, privacy/notifications, safety center, data export, and subscriptions")
@SecurityRequirement(name = "bearerAuth")
public class AccountController {

    private final AccountAndMonetizationService accountService;

    @Operation(summary = "Get trust & verification status and submissions")
    @GetMapping("/verification")
    public ResponseEntity<Map<String, Object>> getVerification() {
        return ResponseEntity.ok(accountService.getVerificationStatus());
    }

    @Operation(summary = "Submit a verification request (Govt ID, Selfie, Employment)")
    @PostMapping("/verification")
    public ResponseEntity<VerificationSubmission> submitVerification(@RequestBody Map<String, String> body) {
        return ResponseEntity.ok(accountService.submitVerification(
                body.get("type"),
                body.get("documentType"),
                body.get("referenceValue")
        ));
    }

    @Operation(summary = "Get notification preferences")
    @GetMapping("/notifications")
    public ResponseEntity<NotificationPreference> getNotifications() {
        return ResponseEntity.ok(accountService.getNotificationPreferences());
    }

    @Operation(summary = "Save notification preferences")
    @PutMapping("/notifications")
    public ResponseEntity<NotificationPreference> saveNotifications(@RequestBody @Valid NotificationPreference pref) {
        return ResponseEntity.ok(accountService.saveNotificationPreferences(pref));
    }

    @Operation(summary = "Update privacy, language, snooze, or account status")
    @PutMapping("/settings")
    public ResponseEntity<Map<String, Object>> updateSettings(@RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(accountService.updateAccountSettings(body));
    }

    @Operation(summary = "Download / export user's account data")
    @GetMapping("/export")
    public ResponseEntity<Map<String, Object>> exportData() {
        return ResponseEntity.ok(accountService.exportMyData());
    }

    @Operation(summary = "Get Safety Center (blocked users, reports, tickets, guidelines, grievance contact)")
    @GetMapping("/safety")
    public ResponseEntity<Map<String, Object>> getSafety() {
        return ResponseEntity.ok(accountService.getSafetyCenter());
    }

    @Operation(summary = "Submit a Helpdesk / Support ticket")
    @PostMapping("/tickets")
    public ResponseEntity<HelpTicket> submitTicket(@Valid @RequestBody TicketRequest body) {
        return ResponseEntity.ok(accountService.submitTicket(
                body.getCategory(),
                body.getSubject(),
                body.getDescription()
        ));
    }

    @Operation(summary = "Get membership plans and billing history")
    @GetMapping("/plans")
    public ResponseEntity<Map<String, Object>> getPlans() {
        return ResponseEntity.ok(accountService.getPlansAndHistory());
    }

    @Operation(summary = "Checkout a paid membership plan with optional promo code")
    @PostMapping("/plans/checkout")
    public ResponseEntity<SubscriptionOrder> checkoutPlan(@RequestBody Map<String, String> body) {
        return ResponseEntity.ok(accountService.checkoutPlan(
                body.get("planCode"),
                body.get("promoCode"),
                body.get("paymentMethod")
        ));
    }
}
