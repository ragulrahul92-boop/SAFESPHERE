package com.phishguard.history.security;

/** Lightweight principal built from a validated JWT's claims. */
public record AuthenticatedUser(Object userId, String email) {
}
