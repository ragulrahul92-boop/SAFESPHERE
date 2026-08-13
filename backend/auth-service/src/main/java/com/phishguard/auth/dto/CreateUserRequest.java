package com.phishguard.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateUserRequest {
    @NotBlank(message = "Full Name is required")
    private String name;

    @NotBlank(message = "Email address is required")
    @Email(message = "Invalid email address format")
    private String email;

    private String password;

    private String department;

    private String role;

    private String status;

    private String riskLevel;

    private Boolean mfaEnabled;
}
