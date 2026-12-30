package com.matrimonial.app.repository;

import com.matrimonial.app.entity.Shortlist;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ShortlistRepository extends JpaRepository<Shortlist, Long> {
    Optional<Shortlist> findByUserIdAndTargetUserId(Long userId, Long targetUserId);
    void deleteByUserIdAndTargetUserId(Long userId, Long targetUserId);
}
