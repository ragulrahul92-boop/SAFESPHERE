package com.phishguard.auth.controller;

import com.phishguard.auth.dto.*;
import com.phishguard.auth.entity.User;
import com.phishguard.auth.exception.ApiException;
import com.phishguard.auth.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody RegisterRequest request) {
        UserResponse response = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/profile")
    public ResponseEntity<UserResponse> profile() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        var principal = (User) authentication.getPrincipal();
        return ResponseEntity.ok(authService.getProfile(principal.getEmail()));
    }

    @PutMapping("/profile")
    public ResponseEntity<UserResponse> updateProfile(@Valid @RequestBody UpdateProfileRequest request) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        var principal = (User) authentication.getPrincipal();
        return ResponseEntity.ok(authService.updateProfile(principal.getEmail(), request));
    }

    // --- User Management Endpoints (Persisted in MongoDB) ---

    @GetMapping("/users")
    public ResponseEntity<List<UserResponse>> getAllUsers() {
        User admin = verifyAdminAccess();
        return ResponseEntity.ok(authService.getAllUsersForAdmin(admin.getEmail()));
    }

    @GetMapping("/users/{id}")
    public ResponseEntity<UserResponse> getUserById(@PathVariable String id) {
        User admin = verifyAdminAccess();
        return ResponseEntity.ok(authService.getUserById(id, admin.getEmail()));
    }

    @PostMapping("/users")
    public ResponseEntity<UserResponse> createUser(@Valid @RequestBody CreateUserRequest request) {
        User admin = verifyAdminAccess();
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.createUser(request, admin.getEmail()));
    }

    @PutMapping("/users/{id}")
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable String id,
            @RequestBody AdminUpdateUserRequest request) {
        User admin = verifyAdminAccess();
        return ResponseEntity.ok(authService.updateUser(id, request, admin.getEmail()));
    }

    @PutMapping("/users/{id}/status")
    public ResponseEntity<UserResponse> updateUserStatus(
            @PathVariable String id,
            @RequestParam(value = "status", required = false) String statusParam,
            @RequestBody(required = false) java.util.Map<String, String> body) {
        User admin = verifyAdminAccess();
        String status = statusParam;
        if ((status == null || status.isBlank()) && body != null) {
            status = body.get("status");
        }
        if (status == null || status.isBlank()) {
            throw new ApiException("Status is required", HttpStatus.BAD_REQUEST);
        }
        return ResponseEntity.ok(authService.updateUserStatus(id, status, admin.getEmail()));
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable String id) {
        User admin = verifyAdminAccess();
        authService.deleteUser(id, admin.getEmail());
        return ResponseEntity.noContent().build();
    }

    // --- Profile Picture Endpoints ---

    @PutMapping(value = "/profile-picture", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ProfilePictureResponse> uploadProfilePicture(
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        var principal = (User) authentication.getPrincipal();
        return ResponseEntity.ok(authService.uploadProfilePicture(principal.getEmail(), file));
    }

    @PostMapping(value = "/profile-picture", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ProfilePictureResponse> uploadProfilePicturePost(
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file) {
        return uploadProfilePicture(file);
    }

    @GetMapping("/profile-picture/{fileName}")
    public ResponseEntity<org.springframework.core.io.Resource> getProfilePicture(@PathVariable String fileName) {
        org.springframework.core.io.Resource resource = authService.getProfilePictureResource(fileName);
        String contentType = "image/jpeg";
        String fnLower = fileName.toLowerCase();
        if (fnLower.endsWith(".png")) {
            contentType = "image/png";
        } else if (fnLower.endsWith(".webp")) {
            contentType = "image/webp";
        }
        return ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.CONTENT_TYPE, contentType)
                .header(org.springframework.http.HttpHeaders.CACHE_CONTROL, "public, max-age=3600")
                .body(resource);
    }

    @DeleteMapping("/profile-picture")
    public ResponseEntity<ProfilePictureResponse> deleteProfilePicture() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        var principal = (User) authentication.getPrincipal();
        return ResponseEntity.ok(authService.deleteProfilePicture(principal.getEmail()));
    }

    // --- Settings Endpoints (MongoDB Persisted for Authenticated User) ---

    @GetMapping("/settings")
    public ResponseEntity<SettingsResponse> getSettings() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated() || !(authentication.getPrincipal() instanceof User user)) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        return ResponseEntity.ok(authService.getSettings(user.getEmail()));
    }

    @PutMapping("/settings")
    public ResponseEntity<SettingsResponse> updateSettings(@RequestBody com.phishguard.auth.entity.UserSettings settings) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated() || !(authentication.getPrincipal() instanceof User user)) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        return ResponseEntity.ok(authService.updateSettings(user.getEmail(), settings));
    }

    @PostMapping("/settings/reset")
    public ResponseEntity<SettingsResponse> resetSettings() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated() || !(authentication.getPrincipal() instanceof User user)) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        return ResponseEntity.ok(authService.resetSettings(user.getEmail()));
    }

    @PostMapping("/change-password")
    public ResponseEntity<java.util.Map<String, String>> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated() || !(authentication.getPrincipal() instanceof User user)) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        authService.changePassword(user.getEmail(), request);
        return ResponseEntity.ok(java.util.Map.of("message", "Password updated successfully."));
    }

    private User verifyAdminAccess() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated() || authentication.getPrincipal() == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        if (!(authentication.getPrincipal() instanceof User user)) {
            throw new ApiException("Access denied: Invalid session", HttpStatus.FORBIDDEN);
        }
        if (!"ADMIN".equalsIgnoreCase(user.getRole()) && !"ROLE_ADMIN".equalsIgnoreCase(user.getRole())) {
            throw new ApiException("Access denied: Admin role required", HttpStatus.FORBIDDEN);
        }
        return user;
    }
}
