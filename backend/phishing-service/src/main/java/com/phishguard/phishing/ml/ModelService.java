package com.phishguard.phishing.ml;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Orchestrates URL Analysis:
 * Calls Flask ML Service (port 5000) for Random Forest & SHAP classification.
 * Falls back to native Java heuristics ONLY if the Flask ML Service is unreachable.
 */
@Service
public class ModelService {

    private static final Logger log = LoggerFactory.getLogger(ModelService.class);

    private final FeatureExtractor featureExtractor;
    private final PhishingPredictor predictor;
    private final RestTemplate restTemplate = new RestTemplate();

    public ModelService(FeatureExtractor featureExtractor, PhishingPredictor predictor) {
        this.featureExtractor = featureExtractor;
        this.predictor = predictor;
    }

    public PredictionResult analyze(String url) {
        if (url == null) {
            url = "";
        }
        String cleanUrl = url.trim();

        // 1. Primary: Forward raw URL to Python Flask ML Service (Random Forest model)
        try {
            Map<String, Object> reqMap = new HashMap<>();
            reqMap.put("url", cleanUrl);

            log.info("Sending raw URL to Flask ML service: {}", cleanUrl);
            Map responseMap = restTemplate.postForObject("http://localhost:5000/api/ml/detect-url", reqMap, Map.class);

            if (responseMap != null) {
                boolean isPhishing = Boolean.TRUE.equals(responseMap.get("isPhishing"));
                Number scoreNum = (Number) responseMap.getOrDefault("riskScore", 0.0);
                double doubleScore = scoreNum.doubleValue();
                int riskScore = (int) Math.round(doubleScore);
                String riskLevelStr = (String) responseMap.getOrDefault("riskLevel", isPhishing ? "PHISHING" : "SAFE");

                PredictionResult.Classification classification;
                if ("SAFE".equalsIgnoreCase(riskLevelStr)) {
                    classification = PredictionResult.Classification.SAFE;
                } else if ("SUSPICIOUS".equalsIgnoreCase(riskLevelStr)) {
                    classification = PredictionResult.Classification.SUSPICIOUS;
                } else {
                    classification = PredictionResult.Classification.PHISHING;
                }

                List<String> reasons = new ArrayList<>();
                if (responseMap.get("shapFactors") instanceof List list && !list.isEmpty()) {
                    for (Object item : list) {
                        reasons.add(String.valueOf(item));
                    }
                }
                if (responseMap.get("threatTypes") instanceof List list && !list.isEmpty()) {
                    for (Object item : list) {
                        String t = String.valueOf(item);
                        if (!"CLEAN".equalsIgnoreCase(t)) {
                            reasons.add("Threat Indicator: " + t);
                        }
                    }
                }
                if (reasons.isEmpty()) {
                    reasons.add("Lexical parameters indicate minimal domain risk");
                }

                String recommendation;
                if (classification == PredictionResult.Classification.PHISHING) {
                    recommendation = "High risk phishing URL detected by Random Forest model. Do not visit or enter credentials.";
                } else if (classification == PredictionResult.Classification.SUSPICIOUS) {
                    recommendation = "Suspicious URL indicators detected by Random Forest model. Exercise caution.";
                } else {
                    recommendation = "This URL appears safe based on Random Forest model analysis.";
                }

                double confidence = isPhishing ? doubleScore : (100.0 - doubleScore);
                confidence = Math.min(99.9, Math.max(50.0, confidence));

                log.info("Flask ML URL Detection SUCCESS for url={}: riskScore={}, riskLevel={}", cleanUrl, riskScore, classification);
                return new PredictionResult(classification, riskScore, Math.round(confidence * 10.0) / 10.0, reasons, recommendation);
            }
        } catch (Exception ex) {
            log.warn("Flask ML URL Service call failed for url={} ({}), running native heuristic fallback.", cleanUrl, ex.getMessage());
        }

        // 2. Secondary Fallback: Native Java Heuristic Engine (only when Flask ML is offline)
        UrlFeatures features = featureExtractor.extract(cleanUrl);
        return predictor.predict(features);
    }
}
