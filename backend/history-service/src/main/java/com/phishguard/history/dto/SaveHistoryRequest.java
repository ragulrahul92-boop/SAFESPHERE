package com.phishguard.history.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class SaveHistoryRequest {

    @NotBlank(message = "scannedUrl is required")
    private String scannedUrl;

    @NotBlank(message = "result is required")
    private String result;

    @NotNull(message = "riskScore is required")
    private Integer riskScore;

    @NotNull(message = "confidence is required")
    private Double confidence;

    private List<String> reasons;

    private String recommendation;

    private String scanType;

    private String modelUsed;
}
