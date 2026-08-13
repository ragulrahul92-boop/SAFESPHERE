package com.phishguard.dashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmpDashboardResponse {

    private String securityScore;
    private long totalUrlScans;
    private long totalEmailScans;
    private long highRiskDetections;
    private long safeDetections;
    private String rfModelAccuracy;
    private String emailDetectionAccuracy;

    private List<RiskPieItem> riskPie;
    private List<MonthlyTrendItem> monthlyTrend;

    private long phishingUrls;
    private long suspiciousUrls;
    private long phishingEmails;
    private long suspiciousEmails;

    private List<RecentUrlItem> recentURLs;
    private List<RecentEmailItem> recentEmails;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RiskPieItem {
        private String name;
        private long value;
        private String color;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MonthlyTrendItem {
        private String month;
        private long urls;
        private long emails;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RecentUrlItem {
        private String url;
        private int risk;
        private String status;
        private String time;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RecentEmailItem {
        private String sender;
        private String subject;
        private int risk;
        private String status;
        private String time;
    }
}
