package com.matrimonial.app.domain.port.in;

import com.matrimonial.app.entity.PhotoAccessRequest;
import com.matrimonial.app.entity.SavedSearch;

import java.util.List;
import java.util.Map;

/**
 * Inbound Port (Driving Port) for discovery, search, profile detail, and activity hub.
 */
public interface DiscoveryUseCase {
    Map<String, Object> getHomeFeed();
    List<Map<String, Object>> search(Map<String, Object> filters, int page, int size);
    Map<String, Object> getFullProfileDetail(Long targetUserId);
    Map<String, Object> toggleShortlist(Long targetUserId, String privateNote);
    void hideProfile(Long targetUserId);
    SavedSearch saveSearch(String name, String filtersJson);
    List<SavedSearch> getSavedSearches();
    PhotoAccessRequest requestPhotoAccess(Long ownerId);
    PhotoAccessRequest respondPhotoAccess(Long requestId, boolean approve);
    Map<String, Object> getActivityHub();
}
