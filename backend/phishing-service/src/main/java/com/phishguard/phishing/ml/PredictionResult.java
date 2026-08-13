package com.phishguard.phishing.ml;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.List;

/** Output of the prediction stage: Feature Vector -> Prediction/Risk Scoring -> Classification. */
@Getter
@AllArgsConstructor
public class PredictionResult {
    private Classification classification;
    private int riskScore;      // 0 (safest) - 100 (most dangerous)
    private double confidence;  // 0 - 100, how confident the engine is in the classification
    private List<String> reasons;
    private String recommendation;

    public enum Classification {
        SAFE, SUSPICIOUS, PHISHING
    }
}
