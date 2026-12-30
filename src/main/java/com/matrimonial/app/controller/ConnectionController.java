package com.matrimonial.app.controller;

import com.matrimonial.app.dto.ConnectionRequestResponse;
import com.matrimonial.app.service.ConnectionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/connections")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Connections", description = "Matrimony interest/connection requests gating 1-to-1 chat")
@SecurityRequirement(name = "bearerAuth")
public class ConnectionController {

    private final ConnectionService connectionService;

    @Operation(summary = "Send an interest/connection request to another user")
    @PostMapping("/request/{receiverId}")
    public ResponseEntity<ConnectionRequestResponse> sendRequest(@PathVariable Long receiverId) {
        return ResponseEntity.ok(connectionService.sendInterestRequest(receiverId));
    }

    @Operation(summary = "Accept a pending connection request")
    @PostMapping("/{requestId}/accept")
    public ResponseEntity<ConnectionRequestResponse> acceptRequest(@PathVariable Long requestId) {
        return ResponseEntity.ok(connectionService.acceptRequest(requestId));
    }

    @Operation(summary = "Reject a pending connection request")
    @PostMapping("/{requestId}/reject")
    public ResponseEntity<ConnectionRequestResponse> rejectRequest(@PathVariable Long requestId) {
        return ResponseEntity.ok(connectionService.rejectRequest(requestId));
    }

    @Operation(summary = "List all connection requests involving the current user")
    @GetMapping
    public ResponseEntity<List<ConnectionRequestResponse>> getMyConnections() {
        return ResponseEntity.ok(connectionService.getMyConnections());
    }
}
