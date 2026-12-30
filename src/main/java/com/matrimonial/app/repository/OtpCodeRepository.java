package com.matrimonial.app.repository;

import com.matrimonial.app.entity.OtpCode;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface OtpCodeRepository extends JpaRepository<OtpCode, Long> {
    Optional<OtpCode> findTopByIdentifierOrderByCreatedAtDesc(String identifier);
}
