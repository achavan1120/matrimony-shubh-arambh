package com.matrimonial.app.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "consent_logs", indexes = {
        @Index(name = "idx_consent_user", columnList = "user_id")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ConsentLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false, length = 60)
    private String purpose; // SENSITIVE_RELIGION_CASTE, HOROSCOPE_DATA, KYC_ID_PROCESSING, MARKETING, DATA_ERASURE_REQUEST

    @Builder.Default
    @Column(nullable = false)
    private boolean granted = true;

    @Builder.Default
    @Column(name = "policy_version", nullable = false, length = 20)
    private String policyVersion = "DPDP-v1.0";

    @Builder.Default
    @Column(name = "erasure_sla_days")
    private Integer erasureSlaDays = 30;

    @Column(name = "recorded_at", nullable = false)
    private LocalDateTime recordedAt;

    @PrePersist
    protected void onCreate() {
        if (recordedAt == null) recordedAt = LocalDateTime.now();
    }
}
