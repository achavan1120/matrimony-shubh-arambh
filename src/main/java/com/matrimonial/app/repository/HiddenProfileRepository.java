package com.matrimonial.app.repository;

import com.matrimonial.app.entity.HiddenProfile;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HiddenProfileRepository extends JpaRepository<HiddenProfile, Long> {
    boolean existsByUserIdAndHiddenUserId(Long userId, Long hiddenUserId);
}
