package com.phishguard.phishing.ml;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.ToString;

/**
 * The feature vector extracted from a candidate URL. This is the boundary
 * between raw input and the prediction stage - {@link PhishingPredictor}
 * implementations only ever see this object, never the raw URL string, so
 * the prediction engine can be swapped for a real trained model without
 * touching {@link FeatureExtractor}.
 */
@Getter
@Builder
@AllArgsConstructor
@ToString
public class UrlFeatures {
    private String rawUrl;
    private int urlLength;
    private boolean usesHttps;
    private int dotCount;
    private int hyphenCount;
    private int subdomainCount;
    private boolean hasAtSymbol;
    private boolean hostIsIpAddress;
    private int suspiciousKeywordCount;
    private boolean isUrlEncoded;
    private int specialCharCount;
    private boolean hasMultipleRedirectMarkers;
    private boolean hasSuspiciousDomainPattern;
    private int digitCount;
    private boolean hasSuspiciousTld;
    private boolean hasPort;
    private boolean isValidUrl;
}
