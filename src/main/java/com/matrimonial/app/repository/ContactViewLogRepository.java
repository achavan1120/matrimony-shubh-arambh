package com.matrimonial.app.repository;

import com.matrimonial.app.entity.ContactViewLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ContactViewLogRepository extends JpaRepository<ContactViewLog, Long> {
    Optional<ContactViewLog> findByViewerUserIdAndTargetUserId(Long viewerUserId, Long targetUserId);
    long countByViewerUserId(Long viewerUserId);
}
