package com.phishguard.history.dto;

import com.phishguard.history.entity.PhishingScanHistory;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@AllArgsConstructor
public class HistoryResponse {
    private Long id;
    private String scannedUrl;
    private String result;
    private Integer riskScore;
    private Double confidence;
    private List<String> reasons;
    private String recommendation;
    private String scanType;
    private String modelUsed;
    private LocalDateTime scannedAt;

    public static HistoryResponse fromEntity(PhishingScanHistory h) {
        String derivedScanType = h.getScanType();
        if (derivedScanType == null || derivedScanType.isBlank()) {
            derivedScanType = (h.getScannedUrl() != null && (h.getScannedUrl().startsWith("Email (") || !h.getScannedUrl().startsWith("http"))) ? "EMAIL" : "URL";
        }
        String derivedModel = h.getModelUsed();
        if (derivedModel == null || derivedModel.isBlank()) {
            derivedModel = "EMAIL".equalsIgnoreCase(derivedScanType) ? "BERT" : "Random Forest";
        }
        return new HistoryResponse(
                h.getId(), h.getScannedUrl(), h.getResult(), h.getRiskScore(),
                h.getConfidence(), h.getReasons(), h.getRecommendation(),
                derivedScanType, derivedModel, h.getScannedAt()
        );
    }
}
