package com.phishguard.phishing.client;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardEventRequest {
    private String eventType;
    private Object userId;
    private String userEmail;
    private String submissionId;
    private String department;
    private String source;
    private Integer riskScore;
    private String riskLevel;
    private String scannedUrl;
    private String emailSender;
    private String emailSubject;
}
