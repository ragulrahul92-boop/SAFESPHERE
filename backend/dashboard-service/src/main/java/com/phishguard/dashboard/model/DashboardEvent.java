package com.phishguard.dashboard.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Document(collection = "dashboard_events")
public class DashboardEvent {

    @Id
    private String id;

    @Indexed
    private String eventType;

    @Indexed
    private Object userId;

    private String userEmail;

    private String submissionId;

    @Indexed
    private String department;

    private String source;

    private Integer riskScore;

    @Indexed
    private String riskLevel;

    private String scannedUrl;

    private String emailSender;

    private String emailSubject;

    @Indexed
    private Instant timestamp;
}
