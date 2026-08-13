package com.phishguard.phishing.client;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.List;

/** Mirrors history-service's SaveHistoryRequest DTO for the Feign call. */
@Getter
@AllArgsConstructor
public class SaveHistoryRequest {
    private String scannedUrl;
    private String result;
    private Integer riskScore;
    private Double confidence;
    private List<String> reasons;
    private String recommendation;
    private String scanType;
    private String modelUsed;
}
