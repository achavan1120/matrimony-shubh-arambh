package com.matrimonial.app.service;

import com.matrimonial.app.domain.port.in.DiscoveryUseCase;
import com.matrimonial.app.domain.port.out.ConnectionPersistencePort;
import com.matrimonial.app.domain.port.out.DiscoveryQueryPort;
import com.matrimonial.app.domain.port.out.PresencePort;
import com.matrimonial.app.entity.*;
import com.matrimonial.app.repository.*;
import com.matrimonial.app.repository.jdbc.ActivityJdbcRepository;
import com.matrimonial.app.repository.jdbc.DiscoveryJdbcRepository;
import com.matrimonial.app.security.CurrentUserProvider;
import com.matrimonial.app.service.strategy.MatchScoringStrategy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class DiscoveryService implements DiscoveryUseCase {

    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final PartnerPreferenceRepository preferenceRepository;
    private final ProfilePhotoRepository photoRepository;
    private final ShortlistRepository shortlistRepository;
    private final HiddenProfileRepository hiddenProfileRepository;
    private final SavedSearchRepository savedSearchRepository;
    private final PhotoAccessRequestRepository photoAccessRequestRepository;
    private final DiscoveryJdbcRepository discoveryJdbc;
    private final DiscoveryQueryPort activityJdbc;
    private final ConnectionPersistencePort connectionRepository;
    private final MatchScoringStrategy matchScoring;
    private final PresencePort presenceService;
    private final ExtendedProfileService extendedProfileService;
    private final CurrentUserProvider currentUserProvider;

    @Transactional(readOnly = true)
    public Map<String, Object> getHomeFeed() {
        User currentUser = getCurrentUser();
        UserProfile myProfile = profileRepository.findByUserId(currentUser.getId()).orElse(null);
        PartnerPreference prefs = preferenceRepository.findByUserId(currentUser.getId()).orElse(null);

        List<Map<String, Object>> topPicks = toMatchCards(
                discoveryJdbc.searchCandidates(currentUser.getId(), Map.of("sort", "relevance"), 0, 12), prefs);
        topPicks.sort((a, b) -> Integer.compare((Integer) b.get("matchScore"), (Integer) a.get("matchScore")));

        List<Map<String, Object>> newJoins = toMatchCards(
                discoveryJdbc.searchCandidates(currentUser.getId(), Map.of("sort", "newest"), 0, 10), prefs);

        Map<String, Object> nearFilters = new HashMap<>();
        if (myProfile != null && myProfile.getCity() != null && !myProfile.getCity().isBlank()) {
            nearFilters.put("city", myProfile.getCity());
        }
        List<Map<String, Object>> nearYou = toMatchCards(
                discoveryJdbc.searchCandidates(currentUser.getId(), nearFilters, 0, 10), prefs);

        List<Map<String, Object>> mutual = topPicks.stream()
                .filter(c -> ((Integer) c.get("matchScore")) >= 65)
                .toList();

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("completionPercent", extendedProfileService.calculateCompletionPercent(myProfile));
        summary.put("idVerified", currentUser.isIdVerified());
        summary.put("selfieVerified", currentUser.isSelfieVerified());
        summary.put("subscriptionTier", currentUser.getSubscriptionTier().name());
        summary.put("accountStatus", currentUser.getAccountStatus().name());
        summary.put("preferredLanguage", currentUser.getPreferredLanguage());

        Map<String, Object> feed = new LinkedHashMap<>();
        feed.put("summary", summary);
        feed.put("dailyTopPicks", topPicks);
        feed.put("newJoinsThisWeek", newJoins);
        feed.put("matchesNearYou", nearYou);
        feed.put("mutualPreferences", mutual);
        return feed;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> search(Map<String, Object> filters, int page, int size) {
        User currentUser = getCurrentUser();
        PartnerPreference prefs = preferenceRepository.findByUserId(currentUser.getId()).orElse(null);
        List<Map<String, Object>> cards = toMatchCards(discoveryJdbc.searchCandidates(currentUser.getId(), filters, page, size), prefs);
        if (log.isDebugEnabled()) {
            log.debug("Discovery search: userId={}, page={}, size={}, results={}", currentUser.getId(), page, size, cards.size());
        }
        return cards;
    }

    public Map<String, Object> getFullProfileDetail(Long targetUserId) {
        User viewer = getCurrentUser();
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        UserProfile targetProfile = profileRepository.findByUserId(targetUserId)
                .orElseThrow(() -> new RuntimeException("Profile not found"));
        PartnerPreference prefs = preferenceRepository.findByUserId(viewer.getId()).orElse(null);

        // Record profile visit
        activityJdbc.recordView(viewer.getId(), targetUserId);

        MatchScoringStrategy.MatchScoreResult scoreResult = matchScoring.score(prefs, targetProfile);
        List<ProfilePhoto> photos = photoRepository.findByUserIdOrderByPrimaryPhotoDescSortOrderAscIdAsc(targetUserId);

        boolean photoApproved = photoAccessRequestRepository
                .findByRequesterIdAndOwnerId(viewer.getId(), targetUserId)
                .map(r -> r.getStatus() == PhotoAccessRequest.Status.APPROVED)
                .orElse(false);
        boolean photoLocked = !viewer.getId().equals(targetUserId)
                && targetProfile.getPhotoPrivacy() != UserProfile.PhotoPrivacy.PUBLIC
                && !photoApproved;

        boolean viewerHasProfile = viewer.getId().equals(targetUserId)
                || profileRepository.findByUserId(viewer.getId()).isPresent();

        boolean canViewContact = viewer.getId().equals(targetUserId)
                || (viewerHasProfile
                    && viewer.getSubscriptionTier() != User.SubscriptionTier.FREE
                    && targetProfile.getContactPrivacy() == UserProfile.ContactPrivacy.ACCEPTED_PAID);

        boolean shortlisted = shortlistRepository.findByUserIdAndTargetUserId(viewer.getId(), targetUserId).isPresent();
        String displayName = targetProfile.isDisplayInitialsOnly()
                ? toInitialsName(targetProfile.getFullName())
                : targetProfile.getFullName();

        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("userId", target.getId());
        detail.put("displayName", displayName);
        detail.put("fullName", displayName);
        detail.put("age", targetProfile.getAge());
        detail.put("gender", targetProfile.getGender());
        detail.put("heightCm", targetProfile.getHeightCm());
        detail.put("maritalStatus", targetProfile.getMaritalStatus());
        detail.put("motherTongue", targetProfile.getMotherTongue());
        detail.put("city", targetProfile.getCity());
        detail.put("state", targetProfile.getState());
        detail.put("country", targetProfile.getCountry());
        detail.put("religion", targetProfile.getReligion());
        detail.put("caste", targetProfile.getCaste());
        detail.put("casteNoBar", targetProfile.isCasteNoBar());
        detail.put("subCaste", targetProfile.getSubCaste());
        detail.put("gotra", targetProfile.getGotra());
        detail.put("birthTime", targetProfile.getBirthTime());
        detail.put("birthPlace", targetProfile.getBirthPlace());
        detail.put("manglik", targetProfile.getManglik());
        detail.put("education", targetProfile.getEducation());
        detail.put("college", targetProfile.getCollege());
        detail.put("employmentType", targetProfile.getEmploymentType());
        detail.put("occupation", targetProfile.getOccupation());
        detail.put("annualIncomeLabel", targetProfile.getAnnualIncomeLabel());
        detail.put("familyType", targetProfile.getFamilyType());
        detail.put("familyValues", targetProfile.getFamilyValues());
        detail.put("fatherOccupation", targetProfile.getFatherOccupation());
        detail.put("motherOccupation", targetProfile.getMotherOccupation());
        detail.put("brothersCount", targetProfile.getBrothersCount());
        detail.put("brothersMarried", targetProfile.getBrothersMarried());
        detail.put("sistersCount", targetProfile.getSistersCount());
        detail.put("sistersMarried", targetProfile.getSistersMarried());
        detail.put("ancestralOrigin", targetProfile.getAncestralOrigin());
        detail.put("diet", targetProfile.getDiet());
        detail.put("smoking", targetProfile.getSmoking());
        detail.put("drinking", targetProfile.getDrinking());
        detail.put("hobbies", targetProfile.getHobbies());
        detail.put("bio", targetProfile.getBio());
        detail.put("photoUrl", photoLocked ? null : targetProfile.getPhotoUrl());
        detail.put("photoPrivacy", targetProfile.getPhotoPrivacy().name());
        detail.put("photoLocked", photoLocked);
        detail.put("photos", photoLocked ? List.of() : photos);
        detail.put("phone", canViewContact ? targetProfile.getPhone() : null);
        detail.put("contactLocked", !canViewContact);
        detail.put("viewerHasProfile", viewerHasProfile);
        detail.put("profileCreatedFor", target.getProfileCreatedFor().name());
        detail.put("managedByLabel", managedByLabel(target.getProfileCreatedFor()));
        detail.put("idVerified", target.isIdVerified());
        detail.put("selfieVerified", target.isSelfieVerified());
        detail.put("careerVerified", target.isCareerVerified());
        detail.put("online", presenceService.isOnline(target.getEmail()));
        detail.put("shortlisted", shortlisted);
        String connectionStatus = viewer.getId().equals(targetUserId)
                ? null
                : connectionRepository.findBetween(viewer.getId(), targetUserId)
                    .map(r -> r.getStatus() != null ? r.getStatus().name() : null)
                    .orElse(null);
        detail.put("connectionStatus", connectionStatus);
        detail.put("matchScore", scoreResult.scorePercent());
        detail.put("compatibilityBreakdown", scoreResult.breakdown());
        return detail;
    }

    public Map<String, Object> toggleShortlist(Long targetUserId, String privateNote) {
        User current = getCurrentUser();
        Optional<Shortlist> existing = shortlistRepository.findByUserIdAndTargetUserId(current.getId(), targetUserId);
        if (existing.isPresent()) {
            if (privateNote != null) {
                Shortlist s = existing.get();
                s.setPrivateNote(privateNote);
                shortlistRepository.save(s);
                return Map.of("shortlisted", true, "privateNote", s.getPrivateNote());
            }
            shortlistRepository.deleteByUserIdAndTargetUserId(current.getId(), targetUserId);
            return Map.of("shortlisted", false);
        }
        Shortlist created = shortlistRepository.save(Shortlist.builder()
                .userId(current.getId())
                .targetUserId(targetUserId)
                .privateNote(privateNote)
                .build());
        return Map.of("shortlisted", true, "shortlistId", created.getId());
    }

    public void hideProfile(Long targetUserId) {
        User current = getCurrentUser();
        if (!hiddenProfileRepository.existsByUserIdAndHiddenUserId(current.getId(), targetUserId)) {
            hiddenProfileRepository.save(HiddenProfile.builder()
                    .userId(current.getId())
                    .hiddenUserId(targetUserId)
                    .build());
        }
    }

    public SavedSearch saveSearch(String name, String filtersJson) {
        User current = getCurrentUser();
        return savedSearchRepository.save(SavedSearch.builder()
                .userId(current.getId())
                .name(name != null && !name.isBlank() ? name.trim() : "Saved Search")
                .filtersJson(filtersJson != null ? filtersJson : "{}")
                .build());
    }

    @Transactional(readOnly = true)
    public List<SavedSearch> getSavedSearches() {
        return savedSearchRepository.findByUserIdOrderByCreatedAtDesc(getCurrentUser().getId());
    }

    public PhotoAccessRequest requestPhotoAccess(Long ownerId) {
        User current = getCurrentUser();
        return photoAccessRequestRepository.findByRequesterIdAndOwnerId(current.getId(), ownerId)
                .orElseGet(() -> photoAccessRequestRepository.save(PhotoAccessRequest.builder()
                        .requesterId(current.getId())
                        .ownerId(ownerId)
                        .status(PhotoAccessRequest.Status.PENDING)
                        .build()));
    }

    public PhotoAccessRequest respondPhotoAccess(Long requestId, boolean approve) {
        User current = getCurrentUser();
        PhotoAccessRequest req = photoAccessRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Photo access request not found"));
        if (!req.getOwnerId().equals(current.getId())) {
            throw new RuntimeException("Only the profile owner can respond to this request");
        }
        req.setStatus(approve ? PhotoAccessRequest.Status.APPROVED : PhotoAccessRequest.Status.REJECTED);
        req.setUpdatedAt(LocalDateTime.now());
        return photoAccessRequestRepository.save(req);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getActivityHub() {
        User current = getCurrentUser();
        boolean isFree = current.getSubscriptionTier() == User.SubscriptionTier.FREE;
        List<Map<String, Object>> visitors = activityJdbc.findVisitors(current.getId());
        Map<String, Object> hub = new LinkedHashMap<>();
        hub.put("received", activityJdbc.findReceivedInterests(current.getId()));
        hub.put("accepted", activityJdbc.findAcceptedInterests(current.getId()));
        hub.put("sent", activityJdbc.findSentInterests(current.getId()));
        hub.put("shortlisted", activityJdbc.findShortlisted(current.getId()));
        hub.put("visitors", isFree && visitors.size() > 3 ? visitors.subList(0, 3) : visitors);
        hub.put("visitorsLockedCount", isFree && visitors.size() > 3 ? visitors.size() - 3 : 0);
        hub.put("photoRequests", photoAccessRequestRepository.findByOwnerIdOrderByUpdatedAtDesc(current.getId()));
        return hub;
    }

    private List<Map<String, Object>> toMatchCards(List<DiscoveryJdbcRepository.CandidateRow> rows, PartnerPreference prefs) {
        List<Map<String, Object>> cards = new ArrayList<>(rows.size());
        for (DiscoveryJdbcRepository.CandidateRow r : rows) {
            int score = matchScoring.score(prefs, discoveryJdbc.toScoringProfile(r)).scorePercent();
            boolean photoLocked = !"PUBLIC".equalsIgnoreCase(r.photoPrivacy()) && !r.photoApproved();
            Map<String, Object> card = new LinkedHashMap<>();
            card.put("userId", r.userId());
            card.put("fullName", r.displayInitialsOnly() ? toInitialsName(r.fullName()) : r.fullName());
            card.put("age", r.age());
            card.put("heightCm", r.heightCm());
            card.put("education", r.education());
            card.put("occupation", r.occupation());
            card.put("city", r.city());
            card.put("religion", r.religion());
            card.put("photoUrl", photoLocked ? null : r.photoUrl());
            card.put("photoLocked", photoLocked);
            card.put("matchScore", score);
            card.put("managedBy", managedByLabel(safeCreatedFor(r.profileCreatedFor())));
            card.put("idVerified", r.idVerified());
            card.put("selfieVerified", r.selfieVerified());
            card.put("online", presenceService.isOnline(r.email()));
            card.put("shortlisted", r.shortlisted());
            card.put("connectionStatus", r.connectionStatus());
            card.put("subscriptionTier", r.subscriptionTier());
            cards.add(card);
        }
        return cards;
    }

    private static String toInitialsName(String fullName) {
        if (fullName == null || fullName.isBlank()) return "Member";
        String[] parts = fullName.trim().split("\\s+");
        if (parts.length == 1) return parts[0];
        return parts[0] + " " + parts[parts.length - 1].charAt(0) + ".";
    }

    private static User.ProfileCreatedFor safeCreatedFor(String s) {
        try {
            return User.ProfileCreatedFor.valueOf(s);
        } catch (Exception e) {
            return User.ProfileCreatedFor.SELF;
        }
    }

    private static String managedByLabel(User.ProfileCreatedFor createdFor) {
        return switch (createdFor) {
            case SON, DAUGHTER -> "Profile Managed by Parent";
            case BROTHER, SISTER -> "Profile Managed by Sibling";
            case RELATIVE -> "Profile Managed by Family";
            default -> "Self Managed";
        };
    }

    private User getCurrentUser() {
        return currentUserProvider.getCurrentUser();
    }
}
