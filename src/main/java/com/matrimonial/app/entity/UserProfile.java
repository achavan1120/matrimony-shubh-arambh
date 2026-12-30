package com.matrimonial.app.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "user_profiles", indexes = {
        @Index(name = "idx_profiles_gender_age", columnList = "gender, age"),
        @Index(name = "idx_profiles_religion", columnList = "religion"),
        @Index(name = "idx_profiles_city", columnList = "city")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserProfile {

    public enum PhotoPrivacy {
        PUBLIC, ACCEPTED_ONLY, BLUR_UNTIL_APPROVED
    }

    public enum ContactPrivacy {
        ACCEPTED_PAID, HIDE_UNTIL_APPROVED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // Step 1: Basic Identity
    @Column(nullable = false)
    private String fullName;

    @Builder.Default
    @Column(name = "display_initials_only")
    private boolean displayInitialsOnly = false;

    @Column(nullable = false)
    private Integer age;

    @Column(nullable = false)
    private String gender;

    @Column(name = "height_cm")
    private Integer heightCm;

    @Column(name = "marital_status", length = 32)
    private String maritalStatus;

    @Column(name = "mother_tongue", length = 64)
    private String motherTongue;

    private String city;

    private String state;

    private String country;

    // Step 2: Community & Beliefs
    @Column(nullable = false)
    private String religion;

    private String caste;

    @Builder.Default
    @Column(name = "caste_no_bar")
    private boolean casteNoBar = false;

    @Column(name = "sub_caste")
    private String subCaste;

    private String gotra;

    @Column(name = "birth_time", length = 32)
    private String birthTime;

    @Column(name = "birth_place", length = 128)
    private String birthPlace;

    @Column(length = 32)
    private String manglik;

    // Step 3: Education & Career
    private String education;

    private String college;

    @Column(name = "employment_type", length = 40)
    private String employmentType;

    private String occupation;

    @Column(name = "annual_income_inr")
    private Long annualIncomeInr;

    @Column(name = "annual_income_label", length = 64)
    private String annualIncomeLabel;

    // Step 4: Family Background
    @Column(name = "family_type", length = 32)
    private String familyType;

    @Column(name = "family_values", length = 32)
    private String familyValues;

    @Column(name = "father_occupation", length = 128)
    private String fatherOccupation;

    @Column(name = "mother_occupation", length = 128)
    private String motherOccupation;

    @Column(name = "brothers_count")
    private Integer brothersCount;

    @Column(name = "brothers_married")
    private Integer brothersMarried;

    @Column(name = "sisters_count")
    private Integer sistersCount;

    @Column(name = "sisters_married")
    private Integer sistersMarried;

    @Column(name = "ancestral_origin", length = 128)
    private String ancestralOrigin;

    // Step 5: Lifestyle & Bio
    @Column(length = 32)
    private String diet;

    @Column(length = 32)
    private String smoking;

    @Column(length = 32)
    private String drinking;

    @Column(length = 500)
    private String hobbies;

    private String phone;

    @Column(length = 1000)
    private String bio;

    // Step 6: Photo & Privacy
    private String photoUrl;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "photo_privacy", length = 32)
    private PhotoPrivacy photoPrivacy = PhotoPrivacy.PUBLIC;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "contact_privacy", length = 32)
    private ContactPrivacy contactPrivacy = ContactPrivacy.ACCEPTED_PAID;

    @Column(name = "photo_data", columnDefinition = "LONGBLOB")
    private byte[] photoData;

    @Column(name = "photo_content_type")
    private String photoContentType;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (photoPrivacy == null) photoPrivacy = PhotoPrivacy.PUBLIC;
        if (contactPrivacy == null) contactPrivacy = ContactPrivacy.ACCEPTED_PAID;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
