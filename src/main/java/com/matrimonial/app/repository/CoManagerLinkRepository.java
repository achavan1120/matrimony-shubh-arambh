package com.matrimonial.app.repository;

import com.matrimonial.app.entity.CoManagerLink;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CoManagerLinkRepository extends JpaRepository<CoManagerLink, Long> {
    List<CoManagerLink> findByOwnerUserIdOrderByCreatedAtDesc(Long ownerUserId);
    List<CoManagerLink> findByCoManagerUserIdOrderByCreatedAtDesc(Long coManagerUserId);
    Optional<CoManagerLink> findByInviteCode(String inviteCode);
}
