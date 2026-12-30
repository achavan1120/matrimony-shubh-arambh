package com.matrimonial.app.dto;

import com.matrimonial.app.entity.PartnerPreference;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class PartnerPreferenceRequest {

    @Min(value = 18, message = "Minimum age must be at least 18")
    @Max(value = 100, message = "Minimum age must be 100 or less")
    private Integer minAge;

    @Min(value = 18, message = "Maximum age must be at least 18")
    @Max(value = 100, message = "Maximum age must be 100 or less")
    private Integer maxAge;

    @Min(value = 100, message = "Minimum height must be at least 100 cm")
    @Max(value = 250, message = "Minimum height must be 250 cm or less")
    private Integer minHeightCm;

    @Min(value = 100, message = "Maximum height must be at least 100 cm")
    @Max(value = 250, message = "Maximum height must be 250 cm or less")
    private Integer maxHeightCm;

    @Size(max = 255)
    private String maritalStatuses;

    @Size(max = 255)
    private String religions;

    @Size(max = 255)
    private String communities;

    @Size(max = 128)
    private String minEducation;

    @Min(value = 0, message = "Minimum income cannot be negative")
    private Long minIncomeInr;

    @Size(max = 255)
    private String locations;

    @Size(max = 128)
    private String countries;

    private boolean strictFilter = false;

    @AssertTrue(message = "Minimum age cannot exceed maximum age")
    public boolean isAgeRangeValid() {
        return minAge == null || maxAge == null || minAge <= maxAge;
    }

    @AssertTrue(message = "Minimum height cannot exceed maximum height")
    public boolean isHeightRangeValid() {
        return minHeightCm == null || maxHeightCm == null || minHeightCm <= maxHeightCm;
    }

    public PartnerPreference toEntity() {
        return PartnerPreference.builder()
                .minAge(minAge)
                .maxAge(maxAge)
                .minHeightCm(minHeightCm)
                .maxHeightCm(maxHeightCm)
                .maritalStatuses(maritalStatuses)
                .religions(religions)
                .communities(communities)
                .minEducation(minEducation)
                .minIncomeInr(minIncomeInr)
                .locations(locations)
                .countries(countries)
                .strictFilter(strictFilter)
                .build();
    }
}
