package com.matrimonial.app.controller;

import com.matrimonial.app.entity.PhotoAccessRequest;
import com.matrimonial.app.entity.SavedSearch;
import com.matrimonial.app.service.DiscoveryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/discovery")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Discovery & Matchmaking", description = "Home feed, advanced search, profile detail, shortlist, activity hub, and photo requests")
@SecurityRequirement(name = "bearerAuth")
public class DiscoveryController {

    private final DiscoveryService discoveryService;

    @Operation(summary = "Get Home / Daily Recommendations feed with carousels and summary bar")
    @GetMapping("/home")
    public ResponseEntity<Map<String, Object>> getHomeFeed() {
        return ResponseEntity.ok(discoveryService.getHomeFeed());
    }

    @Operation(summary = "Search and filter matrimony profiles with pagination")
    @GetMapping("/search")
    public ResponseEntity<List<Map<String, Object>>> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String gender,
            @RequestParam(required = false) Integer minAge,
            @RequestParam(required = false) Integer maxAge,
            @RequestParam(required = false) Integer minHeight,
            @RequestParam(required = false) Integer maxHeight,
            @RequestParam(required = false) String religion,
            @RequestParam(required = false) String caste,
            @RequestParam(required = false) String maritalStatus,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String education,
            @RequestParam(required = false) String occupation,
            @RequestParam(required = false) String diet,
            @RequestParam(required = false) Long minIncome,
            @RequestParam(required = false) Boolean verifiedOnly,
            @RequestParam(required = false) Boolean withPhotoOnly,
            @RequestParam(defaultValue = "relevance") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Map<String, Object> filters = new HashMap<>();
        if (keyword != null) filters.put("keyword", keyword);
        if (gender != null) filters.put("gender", gender);
        if (minAge != null) filters.put("minAge", minAge);
        if (maxAge != null) filters.put("maxAge", maxAge);
        if (minHeight != null) filters.put("minHeight", minHeight);
        if (maxHeight != null) filters.put("maxHeight", maxHeight);
        if (religion != null) filters.put("religion", religion);
        if (caste != null) filters.put("caste", caste);
        if (maritalStatus != null) filters.put("maritalStatus", maritalStatus);
        if (city != null) filters.put("city", city);
        if (state != null) filters.put("state", state);
        if (education != null) filters.put("education", education);
        if (occupation != null) filters.put("occupation", occupation);
        if (diet != null) filters.put("diet", diet);
        if (minIncome != null) filters.put("minIncome", minIncome);
        if (verifiedOnly != null) filters.put("verifiedOnly", verifiedOnly);
        if (withPhotoOnly != null) filters.put("withPhotoOnly", withPhotoOnly);
        filters.put("sort", sort);
        return ResponseEntity.ok(discoveryService.search(filters, page, size));
    }

    @Operation(summary = "Get full profile detail with compatibility breakdown and privacy enforcement")
    @GetMapping("/profile/{userId}")
    public ResponseEntity<Map<String, Object>> getProfileDetail(@PathVariable Long userId) {
        return ResponseEntity.ok(discoveryService.getFullProfileDetail(userId));
    }

    @Operation(summary = "Toggle shortlist (or save private note)")
    @PostMapping("/shortlist/{userId}")
    public ResponseEntity<Map<String, Object>> toggleShortlist(
            @PathVariable Long userId,
            @RequestBody(required = false) Map<String, String> body) {
        String note = body != null ? body.get("privateNote") : null;
        return ResponseEntity.ok(discoveryService.toggleShortlist(userId, note));
    }

    @Operation(summary = "Hide / skip a profile so it does not appear again")
    @PostMapping("/hide/{userId}")
    public ResponseEntity<Void> hideProfile(@PathVariable Long userId) {
        discoveryService.hideProfile(userId);
        return ResponseEntity.ok().build();
    }

    @Operation(summary = "Save a search preset")
    @PostMapping("/saved-searches")
    public ResponseEntity<SavedSearch> saveSearch(@RequestBody Map<String, String> body) {
        return ResponseEntity.ok(discoveryService.saveSearch(body.get("name"), body.get("filtersJson")));
    }

    @Operation(summary = "List saved searches")
    @GetMapping("/saved-searches")
    public ResponseEntity<List<SavedSearch>> getSavedSearches() {
        return ResponseEntity.ok(discoveryService.getSavedSearches());
    }

    @Operation(summary = "Request access to a locked photo gallery")
    @PostMapping("/photo-request/{ownerId}")
    public ResponseEntity<PhotoAccessRequest> requestPhoto(@PathVariable Long ownerId) {
        return ResponseEntity.ok(discoveryService.requestPhotoAccess(ownerId));
    }

    @Operation(summary = "Approve or reject a photo access request")
    @PostMapping("/photo-request/{requestId}/respond")
    public ResponseEntity<PhotoAccessRequest> respondPhoto(
            @PathVariable Long requestId,
            @RequestParam boolean approve) {
        return ResponseEntity.ok(discoveryService.respondPhotoAccess(requestId, approve));
    }

    @Operation(summary = "Get Activity / Connections Hub (Received, Accepted, Sent, Shortlisted, Visitors)")
    @GetMapping("/activity")
    public ResponseEntity<Map<String, Object>> getActivityHub() {
        return ResponseEntity.ok(discoveryService.getActivityHub());
    }
}
