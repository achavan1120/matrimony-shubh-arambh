package com.matrimonial.app.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "partner_preferences")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PartnerPreference {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @Column(name = "user_id", unique = true, nullable = false)
    private Long userId;

    @Column(name = "min_age")
    private Integer minAge;

    @Column(name = "max_age")
    private Integer maxAge;

    @Column(name = "min_height_cm")
    private Integer minHeightCm;

    @Column(name = "max_height_cm")
    private Integer maxHeightCm;

    @Column(name = "marital_statuses", length = 255)
    private String maritalStatuses;

    @Column(length = 255)
    private String religions;

    @Column(length = 255)
    private String communities;

    @Column(name = "min_education", length = 128)
    private String minEducation;

    @Column(name = "min_income_inr")
    private Long minIncomeInr;

    @Column(length = 255)
    private String locations;

    @Column(length = 128)
    private String countries;

    @Builder.Default
    @Column(name = "strict_filter", nullable = false)
    private boolean strictFilter = false;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    protected void onSave() {
        updatedAt = LocalDateTime.now();
    }
}
