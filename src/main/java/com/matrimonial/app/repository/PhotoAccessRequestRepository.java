package com.matrimonial.app.repository;

import com.matrimonial.app.entity.PhotoAccessRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PhotoAccessRequestRepository extends JpaRepository<PhotoAccessRequest, Long> {
    Optional<PhotoAccessRequest> findByRequesterIdAndOwnerId(Long requesterId, Long ownerId);
    List<PhotoAccessRequest> findByOwnerIdOrderByUpdatedAtDesc(Long ownerId);
}
