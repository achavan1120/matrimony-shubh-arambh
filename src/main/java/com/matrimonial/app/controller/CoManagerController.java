package com.matrimonial.app.controller;

import com.matrimonial.app.entity.CoManagerLink;
import com.matrimonial.app.service.CoManagerService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/co-managers")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Family Co-Management", description = "Invite/link parent or sibling co-managers with granular permissions")
@SecurityRequirement(name = "bearerAuth")
public class CoManagerController {

    private final CoManagerService coManagerService;

    @Operation(summary = "Create an invite code for a parent/sibling co-manager")
    @PostMapping("/invite")
    public ResponseEntity<CoManagerLink> createInvite(@RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(coManagerService.createInvite(
                body.get("inviteeContact") != null ? String.valueOf(body.get("inviteeContact")) : null,
                body.get("relationship") != null ? String.valueOf(body.get("relationship")) : "Parent",
                !Boolean.FALSE.equals(body.get("canAcceptInterests")),
                !Boolean.FALSE.equals(body.get("canChat")),
                Boolean.TRUE.equals(body.get("canEditProfile"))
        ));
    }

    @Operation(summary = "Accept a co-manager invite code")
    @PostMapping("/accept")
    public ResponseEntity<CoManagerLink> acceptInvite(@RequestBody Map<String, String> body) {
        return ResponseEntity.ok(coManagerService.acceptInvite(body.get("inviteCode")));
    }

    @Operation(summary = "Update granular permissions for an existing co-manager link")
    @PutMapping("/{linkId}/permissions")
    public ResponseEntity<CoManagerLink> updatePermissions(
            @PathVariable Long linkId,
            @RequestBody Map<String, Boolean> body) {
        return ResponseEntity.ok(coManagerService.updatePermissions(
                linkId,
                Boolean.TRUE.equals(body.get("canAcceptInterests")),
                Boolean.TRUE.equals(body.get("canChat")),
                Boolean.TRUE.equals(body.get("canEditProfile"))
        ));
    }

    @Operation(summary = "Revoke a co-manager link")
    @DeleteMapping("/{linkId}")
    public ResponseEntity<Void> revoke(@PathVariable Long linkId) {
        coManagerService.revokeLink(linkId);
        return ResponseEntity.ok().build();
    }

    @Operation(summary = "List co-manager invites and linked profiles")
    @GetMapping
    public ResponseEntity<Map<String, List<CoManagerLink>>> getMyLinks() {
        return ResponseEntity.ok(coManagerService.getMyLinks());
    }
}
