package com.matrimonial.app.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "co_manager_links", indexes = {
        @Index(name = "idx_comgr_owner", columnList = "owner_user_id"),
        @Index(name = "idx_comgr_code", columnList = "invite_code")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CoManagerLink {

    public enum Status {
        PENDING, ACTIVE, REVOKED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "owner_user_id", nullable = false)
    private Long ownerUserId;

    @Column(name = "co_manager_user_id")
    private Long coManagerUserId;

    @Column(name = "invitee_contact", length = 160)
    private String inviteeContact;

    @Column(name = "invite_code", unique = true, nullable = false, length = 16)
    private String inviteCode;

    @Column(nullable = false, length = 40)
    private String relationship; // Father, Mother, Sibling, Relative

    @Column(name = "sender_label", length = 60)
    private String senderLabel; // e.g., "Sent by Father"

    @Builder.Default
    @Column(name = "can_accept_interests", nullable = false)
    private boolean canAcceptInterests = true;

    @Builder.Default
    @Column(name = "can_chat", nullable = false)
    private boolean canChat = true;

    @Builder.Default
    @Column(name = "can_edit_profile", nullable = false)
    private boolean canEditProfile = false;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status = Status.PENDING;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
        if (senderLabel == null || senderLabel.isBlank()) {
            senderLabel = "Sent by " + relationship;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
