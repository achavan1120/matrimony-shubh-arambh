package com.matrimonial.app.domain.port.in;

import com.matrimonial.app.dto.ConnectionRequestResponse;

import java.util.List;

/**
 * Inbound Port (Driving Port) for matrimony connection / interest requests.
 */
public interface ConnectionUseCase {
    ConnectionRequestResponse sendInterestRequest(Long receiverId);
    ConnectionRequestResponse acceptRequest(Long requestId);
    ConnectionRequestResponse rejectRequest(Long requestId);
    List<ConnectionRequestResponse> getMyConnections();
    boolean isConnected(Long senderId, Long receiverId);
}
