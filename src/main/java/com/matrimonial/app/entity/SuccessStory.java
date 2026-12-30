package com.matrimonial.app.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "success_stories")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SuccessStory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false, length = 80)
    private String reason; // FOUND_MATCH_APP, FOUND_MATCH_OUTSIDE, TAKING_BREAK, PRIVACY, OTHER

    @Builder.Default
    @Column(name = "met_on_app", nullable = false)
    private boolean metOnApp = false;

    @Column(name = "partner_name", length = 120)
    private String partnerName;

    @Column(name = "story_text", length = 1500)
    private String storyText;

    @Column(name = "voucher_code", length = 40)
    private String voucherCode;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }
}
