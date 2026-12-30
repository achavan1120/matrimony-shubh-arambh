package com.matrimonial.app.storage;

import com.matrimonial.app.entity.UserProfile;
import com.matrimonial.app.repository.UserProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@RequiredArgsConstructor
public class DbPhotoStorage implements PhotoStorage {

    private final UserProfileRepository profileRepository;

    @Override
    @Transactional
    public String store(byte[] data, String contentType, String fileName, Long userId) {
        UserProfile profile = profileRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalStateException("Profile not found for user " + userId));
        profile.setPhotoData(data);
        profile.setPhotoContentType(contentType);
        profile.setPhotoUrl("db://profile/" + userId);
        profileRepository.save(profile);
        return profile.getPhotoUrl();
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<PhotoData> retrieve(Long userId) {
        return profileRepository.findByUserId(userId)
                .filter(p -> p.getPhotoData() != null)
                .map(p -> new PhotoData(p.getPhotoData(), p.getPhotoContentType()));
    }

    @Override
    public String getUrl(Long userId) {
        return "/api/profile/photo/" + userId;
    }

    @Override
    @Transactional
    public void delete(Long userId) {
        profileRepository.findByUserId(userId).ifPresent(p -> {
            p.setPhotoData(null);
            p.setPhotoContentType(null);
            p.setPhotoUrl(null);
            profileRepository.save(p);
        });
    }
}