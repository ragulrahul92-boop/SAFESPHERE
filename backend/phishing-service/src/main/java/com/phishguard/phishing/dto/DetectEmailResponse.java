package com.phishguard.phishing.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DetectEmailResponse {
    private String sender;
    private String replyTo;
    private String subject;
    private int riskScore;
    private String prediction;
    private String confidence;
    private List<String> attachments;
    private List<String> embeddedLinks;
    private List<String> urgencyWords;
    private String grammarScore;
    private List<String> suspiciousKeywords;
    private boolean spf;
    private boolean dkim;
    private String attachmentAnalysis;
    private String recommendedAction;
    private String modelUsed;
    private LocalDateTime scannedAt;
}
