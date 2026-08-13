package com.phishguard.dashboard.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Document(collection = "campaign_assignments")
public class CampaignAssignment {
    @Id
    private String id;
    private String campaignId;
    private String campaignName;
    private String userId;
    private String userEmail;
    private String userName;
    private String department;
    private String status;        // "ASSIGNED", "OPENED", "RESPONDED", "COMPLETED"
    private String response;      // "NONE", "REPORTED", "CLICKED", "IGNORED"
    private String template;
    private String subject;
    private String messageBody;
    private Instant assignedAt;
    private Instant openedAt;
    private Instant respondedAt;
    private Instant clickedAt;
    private Instant reportedAt;
}
