package com.phishguard.phishing.ml;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * Default {@link PhishingPredictor} implementation.
 *
 * There is no publicly available pre-trained phishing-URL model bundled
 * with this project, so this class simulates the scoring stage of an ML
 * classifier with an explicit, weighted feature-scoring pipeline instead
 * of a black box - each feature contributes a fixed weight to a 0-100
 * risk score, mirroring how a logistic-regression-style model combines
 * weighted inputs into a single probability-like output. Every fired rule
 * is kept as a human-readable "reason" so the classification stays
 * explainable to the end user.
 *
 * To swap in a real trained model, implement {@link PhishingPredictor}
 * against a persisted model (ONNX, PMML, or an HTTP call to a Python
 * ML microservice) and mark that bean @Primary instead of this one.
 */
@Component
public class HeuristicPhishingPredictor implements PhishingPredictor {

    @Override
    public PredictionResult predict(UrlFeatures f) {
        int score = 0;
        List<String> reasons = new ArrayList<>();

        if (!f.isValidUrl()) {
            reasons.add("URL could not be parsed - malformed structure");
            score += 25;
        }

        if (f.isUsesHttps()) {
            reasons.add("HTTPS is present");
        } else {
            reasons.add("Connection is not encrypted (no HTTPS)");
            score += 15;
        }

        if (f.isHostIsIpAddress()) {
            reasons.add("Domain is a raw IP address instead of a hostname");
            score += 25;
        }

        if (f.isHasAtSymbol()) {
            reasons.add("URL contains an '@' symbol, often used to hide the real destination");
            score += 20;
        }

        if (f.getUrlLength() > 100) {
            reasons.add("URL is unusually long (" + f.getUrlLength() + " characters)");
            score += 10;
        } else if (f.getUrlLength() > 75) {
            score += 5;
        }

        if (f.getSubdomainCount() >= 3) {
            reasons.add("Excessive number of subdomains (" + f.getSubdomainCount() + ")");
            score += 15;
        } else if (f.getSubdomainCount() == 2) {
            score += 5;
        }

        if (f.getHyphenCount() >= 4) {
            reasons.add("Excessive hyphens in the URL (" + f.getHyphenCount() + ")");
            score += 10;
        }

        if (f.getDotCount() >= 5) {
            reasons.add("Unusually high number of dots (" + f.getDotCount() + ")");
            score += 8;
        }

        if (f.getSuspiciousKeywordCount() > 0) {
            reasons.add("Contains " + f.getSuspiciousKeywordCount()
                    + " suspicious keyword(s) (e.g. login, verify, secure, account)");
            score += Math.min(25, f.getSuspiciousKeywordCount() * 8);
        }

        if (f.isUrlEncoded()) {
            reasons.add("URL uses encoding or punycode that may obscure its real destination");
            score += 12;
        }

        if (f.getSpecialCharCount() >= 5) {
            reasons.add("Contains an unusually high number of special characters");
            score += 8;
        }

        if (f.isHasMultipleRedirectMarkers()) {
            reasons.add("Contains redirect-style parameters (e.g. url=, redirect=)");
            score += 15;
        }

        if (f.isHasSuspiciousDomainPattern()) {
            reasons.add("Domain pattern resembles brand impersonation or typosquatting");
            score += 20;
        }

        if (f.getDigitCount() >= 8) {
            reasons.add("Excessive digits in the URL (" + f.getDigitCount() + ")");
            score += 8;
        }

        if (f.isHasSuspiciousTld()) {
            reasons.add("Uses a top-level domain frequently abused for phishing");
            score += 15;
        }

        if (f.isHasPort()) {
            reasons.add("Uses a non-standard port, uncommon for legitimate sites");
            score += 8;
        }

        int riskScore = Math.max(0, Math.min(100, score));

        PredictionResult.Classification classification;
        String recommendation;
        if (riskScore >= 60) {
            classification = PredictionResult.Classification.PHISHING;
            recommendation = "This URL shows strong indicators of phishing. Do not enter credentials, "
                    + "personal information, or payment details. Report and block this link.";
        } else if (riskScore >= 30) {
            classification = PredictionResult.Classification.SUSPICIOUS;
            recommendation = "This URL has some risk indicators. Proceed with caution, verify the sender "
                    + "and domain independently before entering any sensitive information.";
        } else {
            classification = PredictionResult.Classification.SAFE;
            if (reasons.isEmpty() || reasons.stream().allMatch(r -> r.startsWith("HTTPS"))) {
                reasons.add("No suspicious URL patterns detected");
            }
            recommendation = "This URL appears relatively safe. Always verify a website before entering "
                    + "sensitive information.";
        }

        // Confidence reflects how far the score sits from the nearest decision
        // boundary - scores near a 30/60 threshold are reported as less certain.
        double distanceFromBoundary = riskScore >= 60
                ? Math.min(40, riskScore - 60)
                : riskScore >= 30
                ? Math.min(15, Math.min(riskScore - 30, 60 - riskScore))
                : Math.min(30, 30 - riskScore);
        double confidence = Math.min(99.0, 60.0 + distanceFromBoundary * 1.2);

        return new PredictionResult(classification, riskScore, Math.round(confidence * 10) / 10.0, reasons, recommendation);
    }
}
