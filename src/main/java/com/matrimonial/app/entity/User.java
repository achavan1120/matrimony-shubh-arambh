package com.matrimonial.app.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    public enum Role {
        MEMBER, ADMIN, MODERATOR, CO_MANAGER
    }

    public enum ProfileCreatedFor {
        SELF, SON, DAUGHTER, BROTHER, SISTER, RELATIVE
    }

    public enum SubscriptionTier {
        FREE, GOLD, DIAMOND, VIP
    }

    public enum AccountStatus {
        ACTIVE, SNOOZED, UNDER_REVIEW, SUSPENDED, DEACTIVATED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String email;

    @Column(name = "phone_number", length = 20)
    private String phoneNumber;

    @Column(name = "full_name", length = 100)
    private String fullName;

    @Column(name = "gender", length = 16)
    private String gender;

    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Builder.Default
    @Column(nullable = false)
    private boolean enabled = true;

    @Builder.Default
    @Column(name = "preferred_language", length = 10)
    private String preferredLanguage = "en";

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "profile_created_for", length = 20)
    private ProfileCreatedFor profileCreatedFor = ProfileCreatedFor.SELF;

    @Builder.Default
    @Column(name = "consent_accepted")
    private boolean consentAccepted = false;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "subscription_tier", length = 20)
    private SubscriptionTier subscriptionTier = SubscriptionTier.FREE;

    @Column(name = "subscription_expires_at")
    private LocalDateTime subscriptionExpiresAt;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "account_status", length = 20)
    private AccountStatus accountStatus = AccountStatus.ACTIVE;

    @Column(name = "snooze_until")
    private LocalDateTime snoozeUntil;

    @Builder.Default
    @Column(name = "id_verified")
    private boolean idVerified = false;

    @Builder.Default
    @Column(name = "selfie_verified")
    private boolean selfieVerified = false;

    @Builder.Default
    @Column(name = "career_verified")
    private boolean careerVerified = false;

    @Column(name = "last_active_at")
    private LocalDateTime lastActiveAt;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @OneToOne(mappedBy = "user", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private UserProfile profile;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) createdAt = now;
        if (lastActiveAt == null) lastActiveAt = now;
        if (preferredLanguage == null) preferredLanguage = "en";
        if (profileCreatedFor == null) profileCreatedFor = ProfileCreatedFor.SELF;
        if (subscriptionTier == null) subscriptionTier = SubscriptionTier.FREE;
        if (accountStatus == null) accountStatus = AccountStatus.ACTIVE;
    }
}
