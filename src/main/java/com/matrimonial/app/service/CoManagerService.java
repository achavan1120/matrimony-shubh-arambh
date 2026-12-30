package com.matrimonial.app.service;

import com.matrimonial.app.domain.port.in.CoManagerUseCase;
import com.matrimonial.app.entity.CoManagerLink;
import com.matrimonial.app.entity.User;
import com.matrimonial.app.repository.CoManagerLinkRepository;
import com.matrimonial.app.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional
public class CoManagerService implements CoManagerUseCase {

    private static final SecureRandom RANDOM = new SecureRandom();
    private final CoManagerLinkRepository linkRepository;
    private final UserRepository userRepository;

    public CoManagerLink createInvite(
            String inviteeContact,
            String relationship,
            boolean canAcceptInterests,
            boolean canChat,
            boolean canEditProfile) {
        User owner = getCurrentUser();
        String rel = (relationship != null && !relationship.isBlank()) ? relationship.trim() : "Parent";
        String code = String.format("CM-%06d", RANDOM.nextInt(1_000_000));
        CoManagerLink link = CoManagerLink.builder()
                .ownerUserId(owner.getId())
                .inviteeContact(inviteeContact != null ? inviteeContact.trim() : null)
                .inviteCode(code)
                .relationship(rel)
                .senderLabel("Sent by " + rel)
                .canAcceptInterests(canAcceptInterests)
                .canChat(canChat)
                .canEditProfile(canEditProfile)
                .status(CoManagerLink.Status.PENDING)
                .build();
        return linkRepository.save(link);
    }

    public CoManagerLink acceptInvite(String inviteCode) {
        User coManager = getCurrentUser();
        if (inviteCode == null || inviteCode.isBlank()) {
            throw new RuntimeException("Invite code is required");
        }
        CoManagerLink link = linkRepository.findByInviteCode(inviteCode.trim().toUpperCase())
                .orElseThrow(() -> new RuntimeException("Invalid invite code"));
        if (link.getStatus() == CoManagerLink.Status.REVOKED) {
            throw new RuntimeException("This invite has been revoked");
        }
        if (link.getOwnerUserId().equals(coManager.getId())) {
            throw new RuntimeException("You cannot link yourself as your own co-manager");
        }
        link.setCoManagerUserId(coManager.getId());
        link.setStatus(CoManagerLink.Status.ACTIVE);
        coManager.setRole(User.Role.CO_MANAGER);
        userRepository.save(coManager);
        return linkRepository.save(link);
    }

    public CoManagerLink updatePermissions(Long linkId, boolean canAcceptInterests, boolean canChat, boolean canEditProfile) {
        User owner = getCurrentUser();
        CoManagerLink link = linkRepository.findById(linkId)
                .orElseThrow(() -> new RuntimeException("Co-manager link not found"));
        if (!link.getOwnerUserId().equals(owner.getId())) {
            throw new RuntimeException("Only the profile owner can update co-manager permissions");
        }
        link.setCanAcceptInterests(canAcceptInterests);
        link.setCanChat(canChat);
        link.setCanEditProfile(canEditProfile);
        return linkRepository.save(link);
    }

    public void revokeLink(Long linkId) {
        User owner = getCurrentUser();
        CoManagerLink link = linkRepository.findById(linkId)
                .orElseThrow(() -> new RuntimeException("Co-manager link not found"));
        if (!link.getOwnerUserId().equals(owner.getId()) && !owner.getId().equals(link.getCoManagerUserId())) {
            throw new RuntimeException("Not authorized to revoke this link");
        }
        link.setStatus(CoManagerLink.Status.REVOKED);
        linkRepository.save(link);
    }

    @Transactional(readOnly = true)
    public Map<String, List<CoManagerLink>> getMyLinks() {
        User current = getCurrentUser();
        return Map.of(
                "invitedByMe", linkRepository.findByOwnerUserIdOrderByCreatedAtDesc(current.getId()),
                "managingProfiles", linkRepository.findByCoManagerUserIdOrderByCreatedAtDesc(current.getId())
        );
    }

    private User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) throw new RuntimeException("Not authenticated");
        return userRepository.findByEmail(auth.getName()).orElseThrow(() -> new RuntimeException("User not found"));
    }
}
