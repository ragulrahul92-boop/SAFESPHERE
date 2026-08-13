package com.phishguard.auth.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    private String id;

    private String name;

    @Indexed(unique = true)
    private String email;

    /** BCrypt-encoded hash. Never serialized back to the client. */
    private String password;

    @Builder.Default
    private String role = "EMPLOYEE";

    @Builder.Default
    private String phone = "+1 (555) 842-3901";

    @Builder.Default
    private String department = "Finance";

    @Builder.Default
    private String status = "Active";

    @Builder.Default
    private String riskLevel = "Low";

    @Builder.Default
    private boolean mfaEnabled = false;

    @Builder.Default
    private String lastLogin = "Never";

    private String createdBy;

    @Builder.Default
    private Instant createdAt = Instant.now();

    @Builder.Default
    private Instant updatedAt = Instant.now();

    @Builder.Default
    private UserSettings settings = new UserSettings();

    private ProfilePictureMeta profilePicture;
}
