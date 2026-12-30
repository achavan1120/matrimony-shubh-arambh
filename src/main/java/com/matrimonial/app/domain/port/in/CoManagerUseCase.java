package com.matrimonial.app.domain.port.in;

import com.matrimonial.app.entity.CoManagerLink;

import java.util.List;
import java.util.Map;

/**
 * Inbound Port (Driving Port) for family co-management invite/linking and permissions.
 */
public interface CoManagerUseCase {
    CoManagerLink createInvite(String inviteeContact, String relationship,
                               boolean canAcceptInterests, boolean canChat, boolean canEditProfile);
    CoManagerLink acceptInvite(String inviteCode);
    CoManagerLink updatePermissions(Long linkId, boolean canAcceptInterests, boolean canChat, boolean canEditProfile);
    void revokeLink(Long linkId);
    Map<String, List<CoManagerLink>> getMyLinks();
}
