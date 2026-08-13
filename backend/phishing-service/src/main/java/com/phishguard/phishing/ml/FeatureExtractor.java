package com.phishguard.phishing.ml;

import org.springframework.stereotype.Component;

import java.net.MalformedURLException;
import java.net.URL;
import java.util.List;
import java.util.regex.Pattern;

/**
 * Step 1 of the pipeline: URL -> Feature Extraction -> Feature Vector.
 *
 * Turns a raw URL string into a {@link UrlFeatures} vector by inspecting
 * lexical and structural properties that are well known indicators used
 * by phishing-detection research and real-world browser heuristics
 * (URL length, IP-as-host, "@" tricks, excessive subdomains, suspicious
 * keywords, punycode/encoding abuse, risky TLDs, etc).
 */
@Component
public class FeatureExtractor {

    private static final Pattern IPV4_PATTERN =
            Pattern.compile("^(\\d{1,3}\\.){3}\\d{1,3}$");

    private static final List<String> SUSPICIOUS_KEYWORDS = List.of(
            "login", "verify", "update", "secure", "account", "banking",
            "confirm", "signin", "webscr", "password", "suspend", "unlock",
            "billing", "invoice", "gift", "bonus", "urgent", "limited",
            "security-alert", "recover", "wallet"
    );

    private static final List<String> SUSPICIOUS_TLDS = List.of(
            ".zip", ".mov", ".xyz", ".top", ".tk", ".gq", ".ml", ".cf",
            ".ga", ".work", ".click", ".loan", ".link", ".rest"
    );

    public UrlFeatures extract(String rawUrl) {
        String normalized = normalize(rawUrl);

        URL parsed = tryParse(normalized);
        boolean isValid = parsed != null;

        String host = isValid ? parsed.getHost() : "";
        String fullUrl = normalized;

        int dotCount = countChar(fullUrl, '.');
        int hyphenCount = countChar(fullUrl, '-');
        int digitCount = (int) fullUrl.chars().filter(Character::isDigit).count();
        int specialCharCount = (int) fullUrl.chars()
                .filter(c -> "!$%^&*()_+={}[]|\\;:'\",<>?~`".indexOf(c) >= 0)
                .count();

        boolean usesHttps = fullUrl.toLowerCase().startsWith("https://");
        boolean hasAtSymbol = fullUrl.contains("@");
        boolean hostIsIp = host != null && IPV4_PATTERN.matcher(host).matches();
        boolean isEncoded = fullUrl.contains("%") || fullUrl.toLowerCase().contains("xn--");
        boolean hasPort = isValid && parsed.getPort() != -1 && parsed.getPort() != 80 && parsed.getPort() != 443;

        int subdomainCount = host == null || host.isBlank() ? 0 : Math.max(0, host.split("\\.").length - 2);

        long keywordHits = SUSPICIOUS_KEYWORDS.stream()
                .filter(k -> fullUrl.toLowerCase().contains(k))
                .count();

        boolean hasMultipleRedirectMarkers =
                fullUrl.toLowerCase().contains("redirect") || fullUrl.toLowerCase().contains("url=")
                        || fullUrl.toLowerCase().contains("returnurl=") || fullUrl.toLowerCase().contains("next=");

        boolean suspiciousDomainPattern = host != null && (
                host.matches(".*\\d{4,}.*") ||               // long digit runs in host
                        host.split("-").length >= 4 ||             // many hyphen-separated tokens
                        looksLikeBrandImpersonation(host)
        );

        boolean suspiciousTld = SUSPICIOUS_TLDS.stream().anyMatch(fullUrl.toLowerCase()::endsWith)
                || SUSPICIOUS_TLDS.stream().anyMatch(tld -> host != null && host.toLowerCase().endsWith(tld));

        return UrlFeatures.builder()
                .rawUrl(rawUrl)
                .urlLength(fullUrl.length())
                .usesHttps(usesHttps)
                .dotCount(dotCount)
                .hyphenCount(hyphenCount)
                .subdomainCount(subdomainCount)
                .hasAtSymbol(hasAtSymbol)
                .hostIsIpAddress(hostIsIp)
                .suspiciousKeywordCount((int) keywordHits)
                .isUrlEncoded(isEncoded)
                .specialCharCount(specialCharCount)
                .hasMultipleRedirectMarkers(hasMultipleRedirectMarkers)
                .hasSuspiciousDomainPattern(suspiciousDomainPattern)
                .digitCount(digitCount)
                .hasSuspiciousTld(suspiciousTld)
                .hasPort(hasPort)
                .isValidUrl(isValid)
                .build();
    }

    /** Detects a well-known brand name combined with extra tokens in the host,
     *  a classic typosquatting / lookalike-domain pattern (e.g. paypal-secure-login.com). */
    private boolean looksLikeBrandImpersonation(String host) {
        List<String> brands = List.of("paypal", "google", "microsoft", "apple", "amazon",
                "netflix", "facebook", "instagram", "bank", "chase", "wellsfargo", "irs");
        String lower = host.toLowerCase();
        for (String brand : brands) {
            if (lower.contains(brand) && !lower.equals(brand + ".com")
                    && !lower.endsWith("." + brand + ".com")) {
                return true;
            }
        }
        return false;
    }

    private String normalize(String url) {
        String trimmed = url == null ? "" : url.trim();
        if (trimmed.isEmpty()) return "";
        if (!trimmed.matches("^[a-zA-Z][a-zA-Z0-9+.-]*://.*")) {
            trimmed = "https://" + trimmed;
        }
        return trimmed;
    }

    private URL tryParse(String url) {
        try {
            return java.net.URI.create(url).toURL();
        } catch (Exception e) {
            try {
                return new URL(url);
            } catch (Exception ex) {
                return null;
            }
        }
    }

    private int countChar(String s, char c) {
        int count = 0;
        for (int i = 0; i < s.length(); i++) {
            if (s.charAt(i) == c) count++;
        }
        return count;
    }
}
