package com.phishguard.dashboard.service;

import com.phishguard.dashboard.model.DashboardEvent;
import com.phishguard.dashboard.model.UserNotification;
import com.phishguard.dashboard.repository.DashboardEventRepository;
import com.phishguard.dashboard.repository.UserNotificationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final UserNotificationRepository notificationRepository;
    private final EmailNotificationService emailService;
    private final DashboardEventRepository eventRepository;
    private final RestTemplate restTemplate = new RestTemplate();

    public NotificationService(
            UserNotificationRepository notificationRepository,
            EmailNotificationService emailService,
            DashboardEventRepository eventRepository) {
        this.notificationRepository = notificationRepository;
        this.emailService = emailService;
        this.eventRepository = eventRepository;
    }

    public UserNotification createNotification(String userEmail, String type, String title, String message) {
        if (userEmail == null || userEmail.isBlank()) return null;
        UserNotification notif = UserNotification.builder()
                .userEmail(userEmail.trim().toLowerCase())
                .type(type)
                .title(title)
                .message(message)
                .read(false)
                .createdAt(Instant.now())
                .build();
        return notificationRepository.save(notif);
    }

    public List<UserNotification> getUserNotifications(String userEmail) {
        if (userEmail == null || userEmail.isBlank()) {
            return Collections.emptyList();
        }
        return notificationRepository.findByUserEmailOrderByCreatedAtDesc(userEmail.trim().toLowerCase());
    }

    public long getUnreadCount(String userEmail) {
        if (userEmail == null || userEmail.isBlank()) {
            return 0;
        }
        return notificationRepository.countByUserEmailAndReadFalse(userEmail.trim().toLowerCase());
    }

    public UserNotification markAsRead(String notificationId, String userEmail) {
        UserNotification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new com.phishguard.dashboard.exception.ApiException("Notification not found", HttpStatus.NOT_FOUND));

        if (userEmail != null && notification.getUserEmail() != null && !notification.getUserEmail().equalsIgnoreCase(userEmail.trim())) {
            throw new com.phishguard.dashboard.exception.ApiException("Access denied: Notification belongs to another user", HttpStatus.FORBIDDEN);
        }

        notification.setRead(true);
        return notificationRepository.save(notification);
    }

    public void deleteNotification(String notificationId, String userEmail) {
        UserNotification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new com.phishguard.dashboard.exception.ApiException("Notification not found", HttpStatus.NOT_FOUND));

        if (userEmail != null && notification.getUserEmail() != null && !notification.getUserEmail().equalsIgnoreCase(userEmail.trim())) {
            throw new com.phishguard.dashboard.exception.ApiException("Access denied: Notification belongs to another user", HttpStatus.FORBIDDEN);
        }

        notificationRepository.delete(notification);
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> fetchUserSettings(String userEmail) {
        try {
            var resp = restTemplate.getForObject("http://localhost:8081/api/auth/settings", Map.class);
            if (resp != null) return resp;
        } catch (Exception ex) {
            log.warn("Could not fetch settings from auth-service for email={}: {}", userEmail, ex.getMessage());
        }
        return Map.of("threatAlerts", true, "emailNotifications", true, "trainingReminders", true, "weeklySummaryReport", false);
    }

    public void processThreatAlert(String userEmail, String userId, String scanType, int riskScore, String riskLevel, String scannedItem) {
        if (userEmail == null || userEmail.isBlank()) return;
        String cleanEmail = userEmail.trim().toLowerCase();

        Map<String, Object> userSettings = fetchUserSettings(cleanEmail);
        Boolean threatAlerts = (Boolean) userSettings.getOrDefault("threatAlerts", true);
        Boolean emailNotifications = (Boolean) userSettings.getOrDefault("emailNotifications", true);

        if (Boolean.FALSE.equals(threatAlerts)) {
            log.info("Threat alert notification skipped because user threatAlerts setting is false for email={}", cleanEmail);
            return;
        }

        String itemLabel = scannedItem != null ? scannedItem : "Scanned Item";
        String message = String.format("A high-risk phishing threat was detected on %s (Risk Score: %d/100, Level: %s).", itemLabel, riskScore, riskLevel);

        // 1. Save in-app notification in MongoDB
        UserNotification notif = UserNotification.builder()
                .userId(userId)
                .userEmail(cleanEmail)
                .type("THREAT_ALERT")
                .title("Phishing Threat Detected")
                .message(message)
                .scanType(scanType)
                .riskScore(riskScore)
                .riskLevel(riskLevel)
                .read(false)
                .createdAt(Instant.now())
                .build();
        notificationRepository.save(notif);
        log.info("Saved in-app THREAT_ALERT notification for user={}", cleanEmail);

        // 2. Send email notification if emailNotifications = true
        if (Boolean.TRUE.equals(emailNotifications)) {
            String subject = "🚨 PhishGuard Threat Alert: Phishing Detected (" + riskLevel + ")";
            String html = "<h2>🚨 PhishGuard Security Alert</h2>" +
                    "<p>A high-risk threat was detected by the PhishGuard AI detection engine.</p>" +
                    "<ul>" +
                    "<li><strong>Scan Type:</strong> " + scanType + "</li>" +
                    "<li><strong>Risk Score:</strong> " + riskScore + "/100</li>" +
                    "<li><strong>Risk Level:</strong> " + riskLevel + "</li>" +
                    "<li><strong>Target:</strong> " + itemLabel + "</li>" +
                    "<li><strong>Time:</strong> " + Instant.now().toString() + "</li>" +
                    "</ul>" +
                    "<p>Please review your PhishGuard dashboard immediately and do not interact with suspicious links or attachments.</p>";

            emailService.sendEmail(cleanEmail, subject, html);
        }
    }

    public Map<String, Object> sendTestEmail(String userEmail) {
        if (userEmail == null || userEmail.isBlank()) {
            throw new com.phishguard.dashboard.exception.ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        String cleanEmail = userEmail.trim().toLowerCase();
        String subject = "PhishGuard Notification Test";
        String html = "<h2>🛡️ PhishGuard AI Notification Test</h2>" +
                "<p>This is an automated test notification sent from PhishGuard AI Enterprise Security Services.</p>" +
                "<p>Recipient: <strong>" + cleanEmail + "</strong></p>" +
                "<p>If you received this message, your email notification configuration is active and working properly.</p>";

        boolean sent = emailService.sendEmail(cleanEmail, subject, html);
        Map<String, Object> res = new HashMap<>();
        res.put("success", sent);
        res.put("message", sent ? "Test notification email sent successfully to " + cleanEmail : "SMTP server credentials not configured. Email delivery skipped.");
        return res;
    }

    public void processWeeklySummaryReport(String userEmail) {
        if (userEmail == null || userEmail.isBlank()) return;
        String cleanEmail = userEmail.trim().toLowerCase();

        Map<String, Object> settings = fetchUserSettings(cleanEmail);
        Boolean weeklyReport = (Boolean) settings.getOrDefault("weeklySummaryReport", false);
        Boolean emailNotifications = (Boolean) settings.getOrDefault("emailNotifications", true);

        if (Boolean.FALSE.equals(weeklyReport)) {
            log.info("Weekly summary report skipped because weeklySummaryReport setting is false for email={}", cleanEmail);
            return;
        }

        // Query real events from MongoDB for the past 7 days
        Instant weekAgo = Instant.now().minus(Duration.ofDays(7));
        List<DashboardEvent> events = eventRepository.findAllByOrderByTimestampDesc();
        List<DashboardEvent> userEvents = events.stream()
                .filter(e -> cleanEmail.equalsIgnoreCase(e.getUserEmail()) && e.getTimestamp() != null && e.getTimestamp().isAfter(weekAgo))
                .toList();

        long totalScans = userEvents.size();
        long phishingDetections = userEvents.stream().filter(e -> "PHISHING".equalsIgnoreCase(e.getRiskLevel()) || "HIGH".equalsIgnoreCase(e.getRiskLevel())).count();
        long safeDetections = userEvents.stream().filter(e -> "SAFE".equalsIgnoreCase(e.getRiskLevel())).count();
        int maxRisk = userEvents.stream().mapToInt(e -> e.getRiskScore() != null ? e.getRiskScore() : 0).max().orElse(0);

        String message = String.format("Weekly Digest: %d scans performed (%d safe, %d phishing threats blocked). Highest risk score: %d/100.",
                totalScans, safeDetections, phishingDetections, maxRisk);

        // Save in-app notification
        UserNotification notif = UserNotification.builder()
                .userEmail(cleanEmail)
                .type("WEEKLY_SUMMARY")
                .title("Weekly Security Summary Report")
                .message(message)
                .riskScore(maxRisk)
                .riskLevel(phishingDetections > 0 ? "HIGH" : "SAFE")
                .read(false)
                .createdAt(Instant.now())
                .build();
        notificationRepository.save(notif);

        // Send Email
        if (Boolean.TRUE.equals(emailNotifications)) {
            String subject = "📊 PhishGuard Weekly Security Summary Report";
            String html = "<h2>📊 PhishGuard Weekly Security Digest</h2>" +
                    "<p>Here is your security activity report for the past 7 days:</p>" +
                    "<ul>" +
                    "<li><strong>Total Scans Performed:</strong> " + totalScans + "</li>" +
                    "<li><strong>Safe Detections:</strong> " + safeDetections + "</li>" +
                    "<li><strong>Phishing Threats Blocked:</strong> " + phishingDetections + "</li>" +
                    "<li><strong>Highest Risk Detected:</strong> " + maxRisk + "/100</li>" +
                    "</ul>" +
                    "<p>Keep up the vigilant cybersecurity habits!</p>";

            emailService.sendEmail(cleanEmail, subject, html);
        }
    }
}
