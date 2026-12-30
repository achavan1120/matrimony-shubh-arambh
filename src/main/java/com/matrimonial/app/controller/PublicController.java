package com.matrimonial.app.controller;

import com.matrimonial.app.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public")
@CrossOrigin(origins = "*")
@Tag(name = "Public", description = "Publicly accessible endpoints")
public class PublicController {

    @Operation(summary = "Health check", description = "Returns whether the Matrimonial API is healthy")
    @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "API is healthy",
            content = @Content(schema = @Schema(implementation = ApiResponse.class)))
    @GetMapping("/health")
    public ResponseEntity<ApiResponse> health() {
        return ResponseEntity.ok(new ApiResponse(true, "Matrimonial API is healthy", null));
    }
}