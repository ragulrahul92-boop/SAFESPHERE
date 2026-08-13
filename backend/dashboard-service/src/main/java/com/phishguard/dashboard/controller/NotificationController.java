package com.phishguard.dashboard.controller;

import com.phishguard.dashboard.exception.ApiException;
import com.phishguard.dashboard.model.UserNotification;
import com.phishguard.dashboard.security.AuthenticatedUser;
import com.phishguard.dashboard.service.NotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping({"/api/notifications", "/api/dashboard/notifications"})
    public ResponseEntity<List<UserNotification>> getUserNotifications(@AuthenticationPrincipal AuthenticatedUser user) {
        if (user == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        return ResponseEntity.ok(notificationService.getUserNotifications(user.email()));
    }

    @GetMapping({"/api/notifications/unread-count", "/api/dashboard/notifications/unread-count"})
    public ResponseEntity<Map<String, Object>> getUnreadCount(@AuthenticationPrincipal AuthenticatedUser user) {
        if (user == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        long count = notificationService.getUnreadCount(user.email());
        return ResponseEntity.ok(Map.of("unreadCount", count));
    }

    @PutMapping({"/api/notifications/{id}/read", "/api/dashboard/notifications/{id}/read"})
    public ResponseEntity<UserNotification> markAsRead(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable String id) {
        if (user == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        return ResponseEntity.ok(notificationService.markAsRead(id, user.email()));
    }

    @DeleteMapping({"/api/notifications/{id}", "/api/dashboard/notifications/{id}"})
    public ResponseEntity<Void> deleteNotification(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable String id) {
        if (user == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        notificationService.deleteNotification(id, user.email());
        return ResponseEntity.noContent().build();
    }

    @PostMapping({"/api/notifications/test-email", "/api/dashboard/notifications/test-email"})
    public ResponseEntity<Map<String, Object>> sendTestEmail(@AuthenticationPrincipal AuthenticatedUser user) {
        if (user == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        return ResponseEntity.ok(notificationService.sendTestEmail(user.email()));
    }

    @PostMapping({"/api/notifications/trigger-weekly-summary", "/api/dashboard/notifications/trigger-weekly-summary"})
    public ResponseEntity<Map<String, String>> triggerWeeklySummary(@AuthenticationPrincipal AuthenticatedUser user) {
        if (user == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        notificationService.processWeeklySummaryReport(user.email());
        return ResponseEntity.ok(Map.of("message", "Weekly summary report triggered for " + user.email()));
    }
}
