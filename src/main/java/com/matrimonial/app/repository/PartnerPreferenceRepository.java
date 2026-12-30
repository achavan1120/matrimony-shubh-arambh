package com.matrimonial.app.repository;

import com.matrimonial.app.entity.PartnerPreference;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PartnerPreferenceRepository extends JpaRepository<PartnerPreference, Long> {
    Optional<PartnerPreference> findByUserId(Long userId);
}
