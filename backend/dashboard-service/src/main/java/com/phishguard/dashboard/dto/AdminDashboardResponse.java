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
public class AdminDashboardResponse {

    private long totalUsers;
    private long totalCampaigns;
    private String trainingCompletion;
    private long highRiskEmployees;

    private List<UrlStatItem> urlStats;
    private List<DeptRiskItem> deptData;
    private List<RecentActivityItem> recentActivities;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class UrlStatItem {
        private String month;
        private long scans;
        private long phishing;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class DeptRiskItem {
        private String dept;
        private int risk;
        private int completion;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RecentActivityItem {
        private String type;
        private String desc;
        private String user;
        private String time;
        private String color;
    }
}
