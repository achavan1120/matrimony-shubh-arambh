package com.matrimonial.app.service;

import com.matrimonial.app.dto.ProfileRequest;
import com.matrimonial.app.dto.ProfileResponse;
import com.matrimonial.app.entity.User;
import com.matrimonial.app.entity.UserProfile;
import com.matrimonial.app.repository.UserProfileRepository;
import com.matrimonial.app.repository.UserRepository;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional
public class ProfileService {

    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final Validator validator;

    public Long getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new RuntimeException("Not authenticated");
        }
        String email = auth.getName();
        return userRepository.findByEmail(email)
                .map(User::getId)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    public ProfileResponse createOrUpdateProfile(ProfileRequest request) {
        Long userId = getCurrentUserId();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Optional<UserProfile> existing = profileRepository.findByUserId(userId);
        if (existing.isPresent()) {
            UserProfile current = existing.get();
            if (request.getFullName() == null) request.setFullName(current.getFullName());
            if (request.getAge() == null) request.setAge(current.getAge());
            if (request.getGender() == null) request.setGender(current.getGender());
            if (request.getReligion() == null) request.setReligion(current.getReligion());
        }
        validateProfileRequest(request);
        UserProfile profile = existing.orElse(UserProfile.builder().user(user).build());
        if (request.getFullName() != null) profile.setFullName(request.getFullName());
        if (request.getAge() != null) profile.setAge(request.getAge());
        if (request.getGender() != null) profile.setGender(request.getGender());
        if (request.getReligion() != null) profile.setReligion(request.getReligion());
        if (request.getCaste() != null) profile.setCaste(request.getCaste());
        if (request.getEducation() != null) profile.setEducation(request.getEducation());
        if (request.getOccupation() != null) profile.setOccupation(request.getOccupation());
        if (request.getCity() != null) profile.setCity(request.getCity());
        if (request.getState() != null) profile.setState(request.getState());
        if (request.getPhone() != null) profile.setPhone(request.getPhone());
        if (request.getBio() != null) profile.setBio(request.getBio());
        if (request.getPhotoUrl() != null) profile.setPhotoUrl(request.getPhotoUrl());
        profileRepository.save(profile);
        return toResponse(profile, user);
    }

    private void validateProfileRequest(ProfileRequest request) {
        Set<ConstraintViolation<ProfileRequest>> violations = validator.validate(request);
        if (!violations.isEmpty()) {
            StringBuilder message = new StringBuilder("Validation failed");
            for (ConstraintViolation<ProfileRequest> violation : violations) {
                message.append(" ").append(violation.getPropertyPath())
                        .append(" ").append(violation.getMessage());
            }
            throw new RuntimeException(message.toString());
        }
    }

    public void deleteProfile() {
        Long userId = getCurrentUserId();
        int deleted = profileRepository.deleteByUserId(userId);
        if (deleted == 0) {
            throw new RuntimeException("Profile not found");
        }
    }

    public ProfileResponse getMyProfile() {
        Long userId = getCurrentUserId();
        UserProfile profile = profileRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Profile not found"));
        User user = userRepository.findById(userId).orElseThrow(() -> new RuntimeException("User not found"));
        return toResponse(profile, user);
    }

    public ProfileResponse getProfileByUserId(Long userId) {
        UserProfile profile = profileRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Profile not found"));
        User user = userRepository.findById(userId).orElseThrow(() -> new RuntimeException("User not found"));
        return toResponse(profile, user);
    }

    private ProfileResponse toResponse(UserProfile p, User u) {
        return new ProfileResponse(
                p.getId(), u.getId(), u.getEmail(), p.getFullName(), p.getAge(),
                p.getGender(), p.getReligion(), p.getCaste(), p.getEducation(),
                p.getOccupation(), p.getCity(), p.getState(), p.getPhone(),
                p.getBio(), p.getPhotoUrl(), u.getRole().name()
        );
    }
}
