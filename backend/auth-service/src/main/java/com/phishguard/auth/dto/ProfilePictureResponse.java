package com.phishguard.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProfilePictureResponse {
    private boolean success;
    private String message;
    private String profilePictureUrl;
    private UserResponse user;
}
