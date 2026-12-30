package com.matrimonial.app.service;

import com.matrimonial.app.domain.port.in.ConnectionUseCase;
import com.matrimonial.app.domain.port.out.ChatPersistencePort;
import com.matrimonial.app.domain.port.out.ConnectionPersistencePort;
import com.matrimonial.app.dto.ConnectionRequestResponse;
import com.matrimonial.app.entity.ConnectionRequest;
import com.matrimonial.app.entity.PartnerPreference;
import com.matrimonial.app.entity.UserProfile;
import com.matrimonial.app.repository.PartnerPreferenceRepository;
import com.matrimonial.app.repository.UserProfileRepository;
import com.matrimonial.app.repository.jdbc.ChatJdbcRepository;
import com.matrimonial.app.repository.jdbc.ConnectionJdbcRepository;
import com.matrimonial.app.service.strategy.MatchScoringStrategy;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class ConnectionService implements ConnectionPolicy, ConnectionUseCase {

    private final ConnectionPersistencePort connectionRepository;
    private final ChatPersistencePort chatJdbcRepository;
    private final PartnerPreferenceRepository preferenceRepository;
    private final UserProfileRepository profileRepository;
    private final MatchScoringStrategy matchScoring;
    private final boolean requireAcceptedConnection;
    private final boolean requireCompleteProfileForInterest;

    public ConnectionService(
            ConnectionPersistencePort connectionRepository,
            ChatPersistencePort chatJdbcRepository,
            PartnerPreferenceRepository preferenceRepository,
            UserProfileRepository profileRepository,
            MatchScoringStrategy matchScoring,
            @Value("${matrimonial.chat.require-accepted-connection:false}") boolean requireAcceptedConnection,
            @Value("${matrimonial.profile.require-complete-for-interest:false}") boolean requireCompleteProfileForInterest) {
        this.connectionRepository = connectionRepository;
        this.chatJdbcRepository = chatJdbcRepository;
        this.preferenceRepository = preferenceRepository;
        this.profileRepository = profileRepository;
        this.matchScoring = matchScoring;
        this.requireAcceptedConnection = requireAcceptedConnection;
        this.requireCompleteProfileForInterest = requireCompleteProfileForInterest;
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isConnected(Long senderId, Long receiverId) {
        return connectionRepository.isConnected(senderId, receiverId);
    }

    @Override
    @Transactional(readOnly = true)
    public void ensureCanMessage(Long senderId, Long receiverId) {
        if (requireAcceptedConnection && !isConnected(senderId, receiverId)) {
            throw new RuntimeException("Users must have an ACCEPTED connection request to chat");
        }
    }

    @Override
    public boolean isEnforcementEnabled() {
        return requireAcceptedConnection;
    }

    public ConnectionRequestResponse sendInterestRequest(Long receiverId) {
        Long senderId = getCurrentUserId();
        if (senderId.equals(receiverId)) {
            throw new RuntimeException("Cannot send a connection request to yourself");
        }
        if (!chatJdbcRepository.existsUserById(receiverId)) {
            throw new RuntimeException("User not found");
        }
        if (chatJdbcRepository.existsBlockedBetween(senderId, receiverId)) {
            throw new RuntimeException("Users are blocked");
        }
        UserProfile senderProfile = profileRepository.findByUserId(senderId).orElse(null);
        if (requireCompleteProfileForInterest && (senderProfile == null || senderProfile.getPhotoUrl() == null || senderProfile.getPhotoUrl().isBlank())) {
            throw new RuntimeException("Please complete your profile and upload a primary photo before sending interests.");
        }
        PartnerPreference receiverPrefs = preferenceRepository.findByUserId(receiverId).orElse(null);
        if (receiverPrefs != null && receiverPrefs.isStrictFilter()) {
            MatchScoringStrategy.MatchScoreResult result = matchScoring.score(receiverPrefs, senderProfile);
            if (senderProfile == null || result.scorePercent() < 100) {
                throw new RuntimeException("Recipient has strict partner preferences enabled and your profile does not match all criteria.");
            }
        }
        return connectionRepository.findBetween(senderId, receiverId)
                .map(existing -> {
                    if (existing.getStatus() == ConnectionRequest.Status.REJECTED) {
                        connectionRepository.updateStatus(existing.getId(), ConnectionRequest.Status.PENDING);
                        return connectionRepository.findById(existing.getId()).orElse(existing);
                    }
                    return existing;
                })
                .orElseGet(() -> connectionRepository.create(senderId, receiverId));
    }

    public ConnectionRequestResponse acceptRequest(Long requestId) {
        return transitionStatus(requestId, ConnectionRequest.Status.ACCEPTED);
    }

    public ConnectionRequestResponse rejectRequest(Long requestId) {
        return transitionStatus(requestId, ConnectionRequest.Status.REJECTED);
    }

    @Transactional(readOnly = true)
    public List<ConnectionRequestResponse> getMyConnections() {
        return connectionRepository.findForUser(getCurrentUserId());
    }

    private ConnectionRequestResponse transitionStatus(Long requestId, ConnectionRequest.Status nextStatus) {
        Long currentUserId = getCurrentUserId();
        ConnectionRequestResponse existing = connectionRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Connection request not found"));
        if (!existing.getReceiverId().equals(currentUserId)) {
            throw new RuntimeException("Only the recipient can respond to this connection request");
        }
        connectionRepository.updateStatus(requestId, nextStatus);
        return connectionRepository.findById(requestId).orElseThrow();
    }

    private Long getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new RuntimeException("Not authenticated");
        }
        return chatJdbcRepository.findUserIdByEmail(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
