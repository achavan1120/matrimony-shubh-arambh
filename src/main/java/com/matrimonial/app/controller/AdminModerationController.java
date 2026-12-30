package com.matrimonial.app.controller;

import com.matrimonial.app.entity.ProfilePhoto;
import com.matrimonial.app.entity.VerificationSubmission;
import com.matrimonial.app.repository.ProfilePhotoRepository;
import com.matrimonial.app.repository.VerificationSubmissionRepository;
import com.matrimonial.app.repository.jdbc.ActivityJdbcRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Admin Moderation Backend", description = "Photo approval queue, KYC review, fake-profile flags, refunds, and push campaigns")
@SecurityRequirement(name = "bearerAuth")
public class AdminModerationController {

    private final ProfilePhotoRepository photoRepository;
    private final VerificationSubmissionRepository verificationRepository;
    private final JdbcTemplate jdbcTemplate;

    @Operation(summary = "List photo approval queue")
    @GetMapping("/photos/queue")
    public ResponseEntity<List<ProfilePhoto>> photoQueue() {
        return ResponseEntity.ok(photoRepository.findAll());
    }

    @Operation(summary = "Approve or reject a photo in the moderation queue")
    @PostMapping("/photos/{photoId}/moderate")
    public ResponseEntity<ProfilePhoto> moderatePhoto(
            @PathVariable Long photoId,
            @RequestParam boolean approve) {
        ProfilePhoto photo = photoRepository.findById(photoId)
                .orElseThrow(() -> new RuntimeException("Photo not found"));
        photo.setModerationStatus(approve ? ProfilePhoto.ModerationStatus.APPROVED : ProfilePhoto.ModerationStatus.REJECTED);
        return ResponseEntity.ok(photoRepository.save(photo));
    }

    @Operation(summary = "List KYC verification review queue")
    @GetMapping("/kyc/queue")
    public ResponseEntity<List<VerificationSubmission>> kycQueue() {
        return ResponseEntity.ok(verificationRepository.findAll());
    }

    @Operation(summary = "List reported / fake-profile flagged chat rooms")
    @GetMapping("/reports")
    public ResponseEntity<List<Map<String, Object>>> reportedRooms() {
        return ResponseEntity.ok(jdbcTemplate.queryForList(
                "SELECT id, participant1id, participant2id, reported_by_user_id, report_reason, is_blocked, updated_at " +
                        "FROM chat_rooms WHERE is_reported = TRUE ORDER BY updated_at DESC"));
    }

    @Operation(summary = "Record a refund review request (stub)")
    @PostMapping("/orders/{orderId}/refund")
    public ResponseEntity<Map<String, Object>> refundOrder(@PathVariable Long orderId) {
        return ResponseEntity.ok(Map.of("orderId", orderId, "status", "REFUND_INITIATED", "timestamp", LocalDateTime.now().toString()));
    }

    @Operation(summary = "Trigger a push-notification campaign (stub)")
    @PostMapping("/campaigns/push")
    public ResponseEntity<Map<String, Object>> sendCampaign(@RequestBody Map<String, String> body) {
        return ResponseEntity.ok(Map.of(
                "title", body.getOrDefault("title", "Match Update"),
                "segment", body.getOrDefault("segment", "ALL_ACTIVE"),
                "status", "QUEUED"
        ));
    }
}
