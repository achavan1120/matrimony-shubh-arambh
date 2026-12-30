package com.matrimonial.app.controller;

import com.matrimonial.app.dto.PartnerPreferenceRequest;
import com.matrimonial.app.dto.PhotoUrlRequest;
import com.matrimonial.app.entity.PartnerPreference;
import com.matrimonial.app.entity.ProfilePhoto;
import com.matrimonial.app.service.ExtendedProfileService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Extended Profile & Preferences", description = "6-step wizard, photo gallery, and partner preferences")
@SecurityRequirement(name = "bearerAuth")
public class ExtendedProfileController {

    private final ExtendedProfileService extendedProfileService;

    @Operation(summary = "Get extended profile with completion %, verification badges, and photo gallery")
    @GetMapping("/extended")
    public ResponseEntity<Map<String, Object>> getExtended() {
        return ResponseEntity.ok(extendedProfileService.getExtendedProfile());
    }

    @Operation(summary = "Save one or more steps of the 6-step profile creation wizard")
    @PutMapping("/wizard")
    public ResponseEntity<Map<String, Object>> saveWizard(@RequestBody Map<String, Object> payload) {
        return ResponseEntity.ok(extendedProfileService.saveWizardStep(payload));
    }

    @Operation(summary = "Add a photo URL to the user's gallery (max 8)")
    @PostMapping("/photos")
    public ResponseEntity<ProfilePhoto> addPhoto(@Valid @RequestBody PhotoUrlRequest body) {
        return ResponseEntity.ok(extendedProfileService.addPhoto(body.getPhotoUrl(), body.isPrimary()));
    }

    @Operation(summary = "Delete a photo from the gallery")
    @DeleteMapping("/photos/{photoId}")
    public ResponseEntity<Void> deletePhoto(@PathVariable Long photoId) {
        extendedProfileService.deletePhoto(photoId);
        return ResponseEntity.ok().build();
    }

    @Operation(summary = "Get partner preferences")
    @GetMapping("/preferences")
    public ResponseEntity<PartnerPreference> getPreferences() {
        return ResponseEntity.ok(extendedProfileService.getPartnerPreferences());
    }

    @Operation(summary = "Save partner preferences")
    @PutMapping("/preferences")
    public ResponseEntity<PartnerPreference> savePreferences(@Valid @RequestBody PartnerPreferenceRequest prefs) {
        return ResponseEntity.ok(extendedProfileService.savePartnerPreferences(prefs.toEntity()));
    }
}
