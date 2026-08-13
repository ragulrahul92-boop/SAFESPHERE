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
@Document(collection = "campaigns")
public class Campaign {
    @Id
    private String id;
    private String name;
    private String status;        // "RUNNING", "SCHEDULED", "COMPLETED", "DRAFT"
    private String dept;          // Target department e.g. "Finance", "All", "Engineering"
    private int sent;             // Count of target recipients
    private String template;      // Template name
    private String subject;       // Simulation email subject
    private String messageBody;   // Simulation message body
    private String createdBy;     // Admin user email
    private Instant createdAt;
    private Instant startDate;
    private Instant endDate;
}
