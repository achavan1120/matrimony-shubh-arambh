package com.matrimonial.app.domain.port.out;

import com.matrimonial.app.dto.ConnectionRequestResponse;
import com.matrimonial.app.entity.ConnectionRequest;

import java.util.List;
import java.util.Optional;

/**
 * Outbound Port (Driven Port) for connection / interest request persistence.
 */
public interface ConnectionPersistencePort {
    boolean isConnected(Long userA, Long userB);
    Optional<ConnectionRequestResponse> findById(Long requestId);
    Optional<ConnectionRequestResponse> findBetween(Long userA, Long userB);
    List<ConnectionRequestResponse> findForUser(Long userId);
    ConnectionRequestResponse create(Long senderId, Long receiverId);
    void updateStatus(Long requestId, ConnectionRequest.Status status);
}
