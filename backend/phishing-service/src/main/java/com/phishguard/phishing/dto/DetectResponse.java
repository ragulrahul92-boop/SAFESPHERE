package com.phishguard.phishing.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@AllArgsConstructor
public class DetectResponse {
    private String url;
    private String result;
    private int riskScore;
    private double confidence;
    private List<String> reasons;
    private String recommendation;
    private LocalDateTime scannedAt;
}
