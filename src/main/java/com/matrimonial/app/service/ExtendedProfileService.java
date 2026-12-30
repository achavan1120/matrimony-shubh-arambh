package com.matrimonial.app.service;

import com.matrimonial.app.entity.PartnerPreference;
import com.matrimonial.app.entity.ProfilePhoto;
import com.matrimonial.app.entity.User;
import com.matrimonial.app.entity.UserProfile;
import com.matrimonial.app.repository.PartnerPreferenceRepository;
import com.matrimonial.app.repository.ProfilePhotoRepository;
import com.matrimonial.app.repository.UserProfileRepository;
import com.matrimonial.app.repository.UserRepository;
import com.matrimonial.app.security.CurrentUserProvider;
import com.matrimonial.app.service.strategy.ContentModerator;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDate;
import java.time.Period;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional
public class ExtendedProfileService {

    private static final int MAX_PHOTOS = 8;

    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final ProfilePhotoRepository photoRepository;
    private final PartnerPreferenceRepository preferenceRepository;
    private final ContentModerator contentModerator;
    private final CurrentUserProvider currentUserProvider;

    public Map<String, Object> getExtendedProfile() {
        User user = getCurrentUser();
        UserProfile profile = profileRepository.findByUserId(user.getId()).orElse(null);
        List<ProfilePhoto> photos = photoRepository.findByUserIdOrderByPrimaryPhotoDescSortOrderAscIdAsc(user.getId());
        return toDetailedMap(user, profile, photos);
    }

    public Map<String, Object> saveWizardStep(Map<String, Object> payload) {
        User user = getCurrentUser();
        boolean isPremium = user.getSubscriptionTier() != null && user.getSubscriptionTier() != User.SubscriptionTier.FREE;

        // Validate DOB minimum legal age if supplied
        if (payload.get("dateOfBirth") != null && !String.valueOf(payload.get("dateOfBirth")).isBlank()) {
            LocalDate dob = LocalDate.parse(String.valueOf(payload.get("dateOfBirth")).trim());
            int computedAge = Period.between(dob, LocalDate.now()).getYears();
            if (computedAge < 18) {
                throw new RuntimeException("You must be at least 18 years old to register a matrimony profile.");
            }
            user.setDateOfBirth(dob);
            payload.put("age", computedAge);
        }

        if (payload.get("profileCreatedFor") != null && !String.valueOf(payload.get("profileCreatedFor")).isBlank()) {
            try {
                User.ProfileCreatedFor createdFor = User.ProfileCreatedFor.valueOf(String.valueOf(payload.get("profileCreatedFor")).trim().toUpperCase());
                user.setProfileCreatedFor(createdFor);
            } catch (IllegalArgumentException ignored) {
            }
        }
        userRepository.save(user);

        UserProfile p = profileRepository.findByUserId(user.getId()).orElseGet(() -> UserProfile.builder()
                .user(user)
                .fullName(user.getEmail().split("@")[0])
                .age(25)
                .gender("Not Specified")
                .religion("Not Specified")
                .build());

        // Step 1: Basic Identity
        setStr(payload, "fullName", p::setFullName);
        setBool(payload, "displayInitialsOnly", p::setDisplayInitialsOnly);
        setInt(payload, "age", p::setAge);
        setStr(payload, "gender", p::setGender);
        setInt(payload, "heightCm", p::setHeightCm);
        setStr(payload, "maritalStatus", p::setMaritalStatus);
        setStr(payload, "motherTongue", p::setMotherTongue);
        setStr(payload, "city", p::setCity);
        setStr(payload, "state", p::setState);
        setStr(payload, "country", p::setCountry);

        // Step 2: Community & Beliefs
        setStr(payload, "religion", p::setReligion);
        setStr(payload, "caste", p::setCaste);
        setBool(payload, "casteNoBar", p::setCasteNoBar);
        setStr(payload, "subCaste", p::setSubCaste);
        setStr(payload, "gotra", p::setGotra);
        setStr(payload, "birthTime", p::setBirthTime);
        setStr(payload, "birthPlace", p::setBirthPlace);
        setStr(payload, "manglik", p::setManglik);

        // Step 3: Education & Career
        setStr(payload, "education", p::setEducation);
        setStr(payload, "college", p::setCollege);
        setStr(payload, "employmentType", p::setEmploymentType);
        setStr(payload, "occupation", p::setOccupation);
        setLong(payload, "annualIncomeInr", p::setAnnualIncomeInr);
        setStr(payload, "annualIncomeLabel", p::setAnnualIncomeLabel);

        // Step 4: Family Background
        setStr(payload, "familyType", p::setFamilyType);
        setStr(payload, "familyValues", p::setFamilyValues);
        setStr(payload, "fatherOccupation", p::setFatherOccupation);
        setStr(payload, "motherOccupation", p::setMotherOccupation);
        setInt(payload, "brothersCount", p::setBrothersCount);
        setInt(payload, "brothersMarried", p::setBrothersMarried);
        setInt(payload, "sistersCount", p::setSistersCount);
        setInt(payload, "sistersMarried", p::setSistersMarried);
        setStr(payload, "ancestralOrigin", p::setAncestralOrigin);

        // Step 5: Lifestyle & Bio (moderated)
        setStr(payload, "diet", p::setDiet);
        setStr(payload, "smoking", p::setSmoking);
        setStr(payload, "drinking", p::setDrinking);
        setStr(payload, "hobbies", p::setHobbies);
        setStr(payload, "phone", p::setPhone);
        if (payload.containsKey("bio") && payload.get("bio") != null) {
            String rawBio = String.valueOf(payload.get("bio")).trim();
            if (rawBio.length() > 1000) rawBio = rawBio.substring(0, 1000);
            ContentModerator.ModerationResult mod = contentModerator.moderate(rawBio, isPremium);
            p.setBio(mod.sanitizedText());
        }

        // Step 6: Photo & Privacy
        setStr(payload, "photoUrl", p::setPhotoUrl);
        if (payload.get("photoPrivacy") != null && !String.valueOf(payload.get("photoPrivacy")).isBlank()) {
            try {
                p.setPhotoPrivacy(UserProfile.PhotoPrivacy.valueOf(String.valueOf(payload.get("photoPrivacy")).trim().toUpperCase()));
            } catch (IllegalArgumentException ignored) {
            }
        }
        if (payload.get("contactPrivacy") != null && !String.valueOf(payload.get("contactPrivacy")).isBlank()) {
            try {
                p.setContactPrivacy(UserProfile.ContactPrivacy.valueOf(String.valueOf(payload.get("contactPrivacy")).trim().toUpperCase()));
            } catch (IllegalArgumentException ignored) {
            }
        }

        if (p.getAge() != null && p.getAge() < 18) {
            throw new RuntimeException("Age must be at least 18");
        }
        profileRepository.save(p);
        List<ProfilePhoto> photos = photoRepository.findByUserIdOrderByPrimaryPhotoDescSortOrderAscIdAsc(user.getId());
        return toDetailedMap(user, p, photos);
    }

    public ProfilePhoto addPhoto(String photoUrl, boolean primary) {
        User user = getCurrentUser();
        if (photoUrl == null || photoUrl.isBlank()) {
            throw new RuntimeException("Photo URL is required");
        }
        long count = photoRepository.countByUserId(user.getId());
        if (count >= MAX_PHOTOS) {
            throw new RuntimeException("Maximum of " + MAX_PHOTOS + " photos allowed");
        }
        if (primary || count == 0) {
            photoRepository.findByUserIdOrderByPrimaryPhotoDescSortOrderAscIdAsc(user.getId())
                    .forEach(existing -> {
                        if (existing.isPrimaryPhoto()) {
                            existing.setPrimaryPhoto(false);
                            photoRepository.save(existing);
                        }
                    });
            profileRepository.findByUserId(user.getId()).ifPresent(p -> {
                p.setPhotoUrl(photoUrl.trim());
                profileRepository.save(p);
            });
        }
        ProfilePhoto photo = ProfilePhoto.builder()
                .userId(user.getId())
                .photoUrl(photoUrl.trim())
                .primaryPhoto(primary || count == 0)
                .sortOrder((int) count)
                .moderationStatus(ProfilePhoto.ModerationStatus.APPROVED)
                .build();
        return photoRepository.save(photo);
    }

    public ProfilePhoto uploadPhoto(MultipartFile file, boolean primary) throws IOException {
        User user = getCurrentUser();
        if (file == null || file.isEmpty()) {
            throw new RuntimeException("Please select an image file to upload");
        }
        String contentType = file.getContentType();
        if (contentType == null || !contentType.toLowerCase().startsWith("image/")) {
            throw new RuntimeException("Only image files (JPG, PNG, WebP, GIF) are allowed");
        }
        if (file.getSize() > 5L * 1024 * 1024) {
            throw new RuntimeException("Image size must be 5 MB or smaller");
        }
        long count = photoRepository.countByUserId(user.getId());
        if (count >= MAX_PHOTOS) {
            throw new RuntimeException("Maximum of " + MAX_PHOTOS + " photos allowed");
        }

        boolean makePrimary = primary || count == 0;
        if (makePrimary) {
            photoRepository.findByUserIdOrderByPrimaryPhotoDescSortOrderAscIdAsc(user.getId())
                    .forEach(existing -> {
                        if (existing.isPrimaryPhoto()) {
                            existing.setPrimaryPhoto(false);
                            photoRepository.save(existing);
                        }
                    });
        }

        ProfilePhoto photo = ProfilePhoto.builder()
                .userId(user.getId())
                .photoUrl("pending")
                .photoData(file.getBytes())
                .photoContentType(contentType)
                .primaryPhoto(makePrimary)
                .sortOrder((int) count)
                .moderationStatus(ProfilePhoto.ModerationStatus.APPROVED)
                .build();
        photo = photoRepository.save(photo);

        String url = "/api/profile/photos/" + photo.getId() + "/content";
        photo.setPhotoUrl(url);
        photo = photoRepository.save(photo);

        if (makePrimary) {
            profileRepository.findByUserId(user.getId()).ifPresent(p -> {
                p.setPhotoUrl(url);
                profileRepository.save(p);
            });
        }
        return photo;
    }

    @Transactional(readOnly = true)
    public ProfilePhoto getPhotoContent(Long photoId) {
        return photoRepository.findById(photoId)
                .filter(p -> p.getPhotoData() != null && p.getPhotoData().length > 0)
                .orElseThrow(() -> new RuntimeException("Photo not found"));
    }

    public ProfilePhoto setPrimaryPhoto(Long photoId) {
        User user = getCurrentUser();
        List<ProfilePhoto> photos = photoRepository.findByUserIdOrderByPrimaryPhotoDescSortOrderAscIdAsc(user.getId());
        ProfilePhoto target = photos.stream()
                .filter(p -> p.getId().equals(photoId))
                .findFirst()
                .orElseThrow(() -> new RuntimeException("Photo not found"));
        for (ProfilePhoto existing : photos) {
            boolean shouldBePrimary = existing.getId().equals(photoId);
            if (existing.isPrimaryPhoto() != shouldBePrimary) {
                existing.setPrimaryPhoto(shouldBePrimary);
                photoRepository.save(existing);
            }
        }
        profileRepository.findByUserId(user.getId()).ifPresent(p -> {
            p.setPhotoUrl(target.getPhotoUrl());
            profileRepository.save(p);
        });
        return target;
    }

    public void deletePhoto(Long photoId) {
        User user = getCurrentUser();
        List<ProfilePhoto> before = photoRepository.findByUserIdOrderByPrimaryPhotoDescSortOrderAscIdAsc(user.getId());
        boolean deletedWasPrimary = before.stream()
                .anyMatch(p -> p.getId().equals(photoId) && p.isPrimaryPhoto());
        photoRepository.deleteByUserIdAndId(user.getId(), photoId);
        if (deletedWasPrimary) {
            List<ProfilePhoto> remaining = photoRepository.findByUserIdOrderByPrimaryPhotoDescSortOrderAscIdAsc(user.getId());
            if (!remaining.isEmpty()) {
                ProfilePhoto next = remaining.get(0);
                next.setPrimaryPhoto(true);
                photoRepository.save(next);
                profileRepository.findByUserId(user.getId()).ifPresent(p -> {
                    p.setPhotoUrl(next.getPhotoUrl());
                    profileRepository.save(p);
                });
            } else {
                profileRepository.findByUserId(user.getId()).ifPresent(p -> {
                    p.setPhotoUrl(null);
                    profileRepository.save(p);
                });
            }
        }
    }

    public PartnerPreference getPartnerPreferences() {
        User user = getCurrentUser();
        return preferenceRepository.findByUserId(user.getId()).orElseGet(() -> PartnerPreference.builder()
                .userId(user.getId())
                .minAge(21)
                .maxAge(35)
                .minHeightCm(150)
                .maxHeightCm(195)
                .strictFilter(false)
                .build());
    }

    public PartnerPreference savePartnerPreferences(PartnerPreference incoming) {
        User user = getCurrentUser();
        PartnerPreference pref = preferenceRepository.findByUserId(user.getId())
                .orElseGet(() -> PartnerPreference.builder().userId(user.getId()).build());
        pref.setMinAge(incoming.getMinAge());
        pref.setMaxAge(incoming.getMaxAge());
        pref.setMinHeightCm(incoming.getMinHeightCm());
        pref.setMaxHeightCm(incoming.getMaxHeightCm());
        pref.setMaritalStatuses(incoming.getMaritalStatuses());
        pref.setReligions(incoming.getReligions());
        pref.setCommunities(incoming.getCommunities());
        pref.setMinEducation(incoming.getMinEducation());
        pref.setMinIncomeInr(incoming.getMinIncomeInr());
        pref.setLocations(incoming.getLocations());
        pref.setCountries(incoming.getCountries());
        pref.setStrictFilter(incoming.isStrictFilter());
        return preferenceRepository.save(pref);
    }

    public int calculateCompletionPercent(UserProfile p) {
        if (p == null) return 0;
        Object[] fields = {
                p.getFullName(), p.getAge(), p.getGender(), p.getHeightCm(), p.getMaritalStatus(),
                p.getMotherTongue(), p.getCity(), p.getReligion(), p.getEducation(), p.getOccupation(),
                p.getAnnualIncomeLabel(), p.getFamilyType(), p.getFamilyValues(), p.getDiet(),
                p.getBio(), p.getPhotoUrl()
        };
        int filled = 0;
        for (Object f : fields) {
            if (f != null && !String.valueOf(f).isBlank()) filled++;
        }
        return Math.round((filled * 100.0f) / fields.length);
    }

    private Map<String, Object> toDetailedMap(User user, UserProfile p, List<ProfilePhoto> photos) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("userId", user.getId());
        map.put("email", user.getEmail());
        map.put("role", user.getRole().name());
        map.put("profileCreatedFor", user.getProfileCreatedFor().name());
        map.put("preferredLanguage", user.getPreferredLanguage());
        map.put("subscriptionTier", user.getSubscriptionTier().name());
        map.put("accountStatus", user.getAccountStatus().name());
        map.put("idVerified", user.isIdVerified());
        map.put("selfieVerified", user.isSelfieVerified());
        map.put("careerVerified", user.isCareerVerified());
        map.put("dateOfBirth", user.getDateOfBirth());
        map.put("completionPercent", calculateCompletionPercent(p));
        map.put("photos", photos);
        if (p != null) {
            map.put("id", p.getId());
            map.put("fullName", p.getFullName());
            map.put("displayInitialsOnly", p.isDisplayInitialsOnly());
            map.put("age", p.getAge());
            map.put("gender", p.getGender());
            map.put("heightCm", p.getHeightCm());
            map.put("maritalStatus", p.getMaritalStatus());
            map.put("motherTongue", p.getMotherTongue());
            map.put("city", p.getCity());
            map.put("state", p.getState());
            map.put("country", p.getCountry());
            map.put("religion", p.getReligion());
            map.put("caste", p.getCaste());
            map.put("casteNoBar", p.isCasteNoBar());
            map.put("subCaste", p.getSubCaste());
            map.put("gotra", p.getGotra());
            map.put("birthTime", p.getBirthTime());
            map.put("birthPlace", p.getBirthPlace());
            map.put("manglik", p.getManglik());
            map.put("education", p.getEducation());
            map.put("college", p.getCollege());
            map.put("employmentType", p.getEmploymentType());
            map.put("occupation", p.getOccupation());
            map.put("annualIncomeInr", p.getAnnualIncomeInr());
            map.put("annualIncomeLabel", p.getAnnualIncomeLabel());
            map.put("familyType", p.getFamilyType());
            map.put("familyValues", p.getFamilyValues());
            map.put("fatherOccupation", p.getFatherOccupation());
            map.put("motherOccupation", p.getMotherOccupation());
            map.put("brothersCount", p.getBrothersCount());
            map.put("brothersMarried", p.getBrothersMarried());
            map.put("sistersCount", p.getSistersCount());
            map.put("sistersMarried", p.getSistersMarried());
            map.put("ancestralOrigin", p.getAncestralOrigin());
            map.put("diet", p.getDiet());
            map.put("smoking", p.getSmoking());
            map.put("drinking", p.getDrinking());
            map.put("hobbies", p.getHobbies());
            map.put("phone", p.getPhone());
            map.put("bio", p.getBio());
            map.put("photoUrl", p.getPhotoUrl());
            map.put("photoPrivacy", p.getPhotoPrivacy().name());
            map.put("contactPrivacy", p.getContactPrivacy().name());
        }
        return map;
    }

    private User getCurrentUser() {
        return currentUserProvider.getCurrentUser();
    }

    private void setStr(Map<String, Object> m, String key, java.util.function.Consumer<String> setter) {
        if (m.containsKey(key) && m.get(key) != null) {
            setter.accept(String.valueOf(m.get(key)).trim());
        }
    }

    private void setInt(Map<String, Object> m, String key, java.util.function.Consumer<Integer> setter) {
        if (m.containsKey(key) && m.get(key) != null && !String.valueOf(m.get(key)).isBlank()) {
            setter.accept(Integer.parseInt(String.valueOf(m.get(key)).trim()));
        }
    }

    private void setLong(Map<String, Object> m, String key, java.util.function.Consumer<Long> setter) {
        if (m.containsKey(key) && m.get(key) != null && !String.valueOf(m.get(key)).isBlank()) {
            setter.accept(Long.parseLong(String.valueOf(m.get(key)).trim()));
        }
    }

    private void setBool(Map<String, Object> m, String key, java.util.function.Consumer<Boolean> setter) {
        if (m.containsKey(key) && m.get(key) != null) {
            setter.accept(Boolean.parseBoolean(String.valueOf(m.get(key))));
        }
    }
}
