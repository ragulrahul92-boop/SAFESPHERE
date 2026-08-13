package com.phishguard.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminUpdateUserRequest {
    private String name;
    private String email;
    private String phone;
    private String department;
    private String role;
    private String status;
    private String riskLevel;
    private Boolean mfaEnabled;
}
