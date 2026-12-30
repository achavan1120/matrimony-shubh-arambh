package com.matrimonial.app.repository;

import com.matrimonial.app.entity.VerificationSubmission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface VerificationSubmissionRepository extends JpaRepository<VerificationSubmission, Long> {
    List<VerificationSubmission> findByUserIdOrderBySubmittedAtDesc(Long userId);
}
