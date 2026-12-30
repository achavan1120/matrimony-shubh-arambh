package com.matrimonial.app.controller;

import com.matrimonial.app.dto.ApiResponse;
import com.matrimonial.app.dto.AuthResponse;
import com.matrimonial.app.dto.OtpSendRequest;
import com.matrimonial.app.dto.OtpVerifyRequest;
import com.matrimonial.app.service.OtpService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth/otp")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "OTP Authentication", description = "Low-friction OTP login/registration with consent and age validation")
public class OtpAuthController {

    private final OtpService otpService;

    @Operation(summary = "Request a 6-digit OTP (rate limited)")
    @PostMapping("/send")
    public ResponseEntity<ApiResponse> sendOtp(@Valid @RequestBody OtpSendRequest body) {
        Map<String, Object> result = otpService.sendOtp(body.getIdentifier());
        return ResponseEntity.ok(new ApiResponse(true, "OTP sent successfully", result));
    }

    @Operation(summary = "Verify 6-digit OTP and sign in / register")
    @PostMapping("/verify")
    public ResponseEntity<AuthResponse> verifyOtp(@Valid @RequestBody OtpVerifyRequest body) {
        return ResponseEntity.ok(otpService.verifyOtpAndAuthenticate(
                body.getIdentifier(),
                body.getCode(),
                body.getProfileCreatedFor(),
                body.getConsentAccepted(),
                body.getDateOfBirth(),
                body.getPreferredLanguage()));
    }
}
