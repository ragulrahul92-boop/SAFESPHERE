package com.phishguard.dashboard.security;

public record AuthenticatedUser(Object userId, String email, String role) {
    public boolean isAdmin() {
        return "ADMIN".equalsIgnoreCase(role) || "ROLE_ADMIN".equalsIgnoreCase(role);
    }
}
