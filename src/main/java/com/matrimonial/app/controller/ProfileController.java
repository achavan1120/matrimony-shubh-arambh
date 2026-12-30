package com.matrimonial.app.controller;

import com.matrimonial.app.dto.ApiResponse;
import com.matrimonial.app.dto.ProfileRequest;
import com.matrimonial.app.dto.ProfileResponse;
import com.matrimonial.app.service.ProfileService;
import com.matrimonial.app.storage.PhotoStorage;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Profile", description = "User profile management and photo storage")
@SecurityRequirement(name = "bearerAuth")
public class ProfileController {

    private final ProfileService profileService;
    private final PhotoStorage photoStorage;

    @Operation(summary = "Create or update current user's profile", description = "Upserts the authenticated user's matrimonial profile")
    @ApiResponses({
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Profile saved",
                    content = @Content(schema = @Schema(implementation = ProfileResponse.class))),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "Validation failed",
                    content = @Content),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Unauthenticated",
                    content = @Content)
    })
    @PostMapping
    public ResponseEntity<ProfileResponse> createOrUpdateProfile(@RequestBody ProfileRequest request) {
        return ResponseEntity.ok(profileService.createOrUpdateProfile(request));
    }

    @Operation(summary = "Upload profile photo", description = "Uploads a profile photo stored either in the database or filesystem based on configuration")
    @ApiResponses({
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Photo uploaded",
                    content = @Content(schema = @Schema(implementation = ApiResponse.class))),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "Invalid file",
                    content = @Content),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Unauthenticated",
                    content = @Content)
    })
    @PostMapping("/photo")
    public ResponseEntity<ApiResponse> uploadPhoto(@RequestParam("file") MultipartFile file) throws IOException {
        Long userId = profileService.getCurrentUserId();
        String url = photoStorage.store(file.getBytes(), file.getContentType(),
                file.getOriginalFilename(), userId);
        return ResponseEntity.ok(new ApiResponse(true, "Photo uploaded", url));
    }

    @Operation(summary = "Get current user's profile photo", description = "Serves the profile photo stored in DB or filesystem")
    @ApiResponses({
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Photo returned",
                    content = @Content),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "404", description = "Photo not found",
                    content = @Content),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Unauthenticated",
                    content = @Content)
    })
    @GetMapping("/photo/me")
    public ResponseEntity<Resource> getMyPhoto() throws IOException {
        Long userId = profileService.getCurrentUserId();
        PhotoStorage.PhotoData data = photoStorage.retrieve(userId)
                .orElseThrow(() -> new IllegalStateException("Photo not found for user " + userId));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(data.getContentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=profile_" + userId)
                .body(new org.springframework.core.io.ByteArrayResource(data.getData()));
    }

    @Operation(summary = "Get current user's profile", description = "Returns the authenticated user's profile")
    @ApiResponses({
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Profile found",
                    content = @Content(schema = @Schema(implementation = ProfileResponse.class))),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "Profile not found",
                    content = @Content),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Unauthenticated",
                    content = @Content)
    })
    @GetMapping("/me")
    public ResponseEntity<ProfileResponse> getMyProfile() {
        return ResponseEntity.ok(profileService.getMyProfile());
    }

    @Operation(summary = "Get a user's profile by ID", description = "Returns the profile of any user by their user ID")
    @ApiResponses({
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Profile found",
                    content = @Content(schema = @Schema(implementation = ProfileResponse.class))),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "Profile not found",
                    content = @Content),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Unauthenticated",
                    content = @Content)
    })
    @GetMapping("/{userId}")
    public ResponseEntity<ProfileResponse> getProfile(@Parameter(description = "User ID") @PathVariable Long userId) {
        return ResponseEntity.ok(profileService.getProfileByUserId(userId));
    }

    @Operation(summary = "Get a user's profile photo by ID", description = "Serves the profile photo of any user by ID")
    @ApiResponses({
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Photo returned",
                    content = @Content),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "404", description = "Photo not found",
                    content = @Content),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Unauthenticated",
                    content = @Content)
    })
    @GetMapping("/photo/{userId}")
    public ResponseEntity<Resource> getPhoto(@Parameter(description = "User ID") @PathVariable Long userId)
            throws IOException {
        PhotoStorage.PhotoData data = photoStorage.retrieve(userId)
                .orElseThrow(() -> new IllegalStateException("Photo not found for user " + userId));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(data.getContentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=profile_" + userId)
                .body(new org.springframework.core.io.ByteArrayResource(data.getData()));
    }

    @Operation(summary = "Delete current user's profile", description = "Deletes the authenticated user's profile")
    @ApiResponses({
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Profile deleted",
                    content = @Content(schema = @Schema(implementation = ApiResponse.class))),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "Profile not found",
                    content = @Content),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Unauthenticated",
                    content = @Content)
    })
    @DeleteMapping("/me")
    public ResponseEntity<ApiResponse> deleteProfile() {
        Long userId = profileService.getCurrentUserId();
        photoStorage.delete(userId);
        profileService.deleteProfile();
        return ResponseEntity.ok(new ApiResponse(true, "Profile deleted", null));
    }
}