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
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.TimeUnit;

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

    @Operation(summary = "Upload an image file to the user's gallery (max 8, max 5 MB)")
    @PostMapping(value = "/photos/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ProfilePhoto> uploadGalleryPhoto(
            @RequestParam("file") MultipartFile file,
            @RequestParam(defaultValue = "false") boolean primary) throws IOException {
        return ResponseEntity.ok(extendedProfileService.uploadPhoto(file, primary));
    }

    @Operation(summary = "Serve uploaded gallery photo content")
    @GetMapping("/photos/{photoId}/content")
    public ResponseEntity<Resource> getGalleryPhotoContent(@PathVariable Long photoId) {
        ProfilePhoto photo = extendedProfileService.getPhotoContent(photoId);
        String contentType = photo.getPhotoContentType() != null ? photo.getPhotoContentType() : MediaType.IMAGE_JPEG_VALUE;
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(1, TimeUnit.DAYS).cachePublic())
                .contentType(MediaType.parseMediaType(contentType))
                .body(new ByteArrayResource(photo.getPhotoData()));
    }

    @Operation(summary = "Set a gallery photo as the primary profile photo")
    @PutMapping("/photos/{photoId}/primary")
    public ResponseEntity<ProfilePhoto> setPrimaryGalleryPhoto(@PathVariable Long photoId) {
        return ResponseEntity.ok(extendedProfileService.setPrimaryPhoto(photoId));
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
