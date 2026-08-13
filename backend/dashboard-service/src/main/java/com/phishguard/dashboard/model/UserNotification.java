package com.phishguard.dashboard.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "user_notifications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserNotification {

    @Id
    private String id;

    @Indexed
    private String userId;

    @Indexed
    private String userEmail;

    private String type; // THREAT_ALERT, TRAINING_REMINDER, WEEKLY_SUMMARY, SYSTEM

    private String title;

    private String message;

    private String scanType; // URL_SCANNER, EMAIL_SCANNER

    private Integer riskScore;

    private String riskLevel; // SAFE, SUSPICIOUS, PHISHING, HIGH, CRITICAL

    @Builder.Default
    private boolean read = false;

    @Builder.Default
    private Instant createdAt = Instant.now();
}
