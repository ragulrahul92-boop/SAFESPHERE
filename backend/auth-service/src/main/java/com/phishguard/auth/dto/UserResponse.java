package com.phishguard.auth.dto;

import com.phishguard.auth.entity.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

/** Safe, password-free view of a User returned from auth-service endpoints. */
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserResponse {
    private String id;
    private String name;
    private String email;
    private String role;
    private String phone;
    private String department;
    private String status;
    private String riskLevel;
    private boolean mfaEnabled;
    private String lastLogin;
    private String createdBy;
    private Instant createdAt;
    private Instant updatedAt;
    private String profilePictureUrl;

    public static UserResponse fromEntity(User user) {
        if (user == null) return null;
        String picUrl = null;
        if (user.getProfilePicture() != null && user.getProfilePicture().getFileName() != null) {
            long v = user.getProfilePicture().getUpdatedAt() != null ? user.getProfilePicture().getUpdatedAt().toEpochMilli() : System.currentTimeMillis();
            picUrl = "/api/auth/profile-picture/" + user.getProfilePicture().getFileName() + "?v=" + v;
        }
        return UserResponse.builder()
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole() != null ? user.getRole() : "EMPLOYEE")
                .phone(user.getPhone() != null ? user.getPhone() : "+1 (555) 842-3901")
                .department(user.getDepartment() != null ? user.getDepartment() : "Finance")
                .status(user.getStatus() != null ? user.getStatus() : "Active")
                .riskLevel(user.getRiskLevel() != null ? user.getRiskLevel() : "Low")
                .mfaEnabled(user.isMfaEnabled())
                .lastLogin(user.getLastLogin() != null ? user.getLastLogin() : "Never")
                .createdBy(user.getCreatedBy())
                .createdAt(user.getCreatedAt() != null ? user.getCreatedAt() : Instant.now())
                .updatedAt(user.getUpdatedAt() != null ? user.getUpdatedAt() : Instant.now())
                .profilePictureUrl(picUrl)
                .build();
    }
}
