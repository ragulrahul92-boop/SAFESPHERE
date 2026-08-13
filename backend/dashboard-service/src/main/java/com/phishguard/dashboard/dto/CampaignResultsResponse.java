package com.phishguard.dashboard.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CampaignResultsResponse {
    private String campaignId;
    private String campaignName;
    private String status;
    private int sent;
    private int opened;
    private int clicked;
    private int reported;
    private int ignored;
    private List<DeptResultItem> deptResults;
    private List<EmployeePerformanceItem> topEmployees;
    private List<EmployeeAssignmentDetailItem> employeeAssignments;

    // Campaign statistics
    private String campaignDuration;
    private String avgTimeToClick;
    private String susceptibilityRate;
    private String awarenessImprovement;

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class DeptResultItem {
        private String dept;
        private int clicked;
        private int reported;
        private int ignored;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class EmployeePerformanceItem {
        private String name;
        private String dept;
        private String action;
        private String avatar;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class EmployeeAssignmentDetailItem {
        private String id;
        private String name;
        private String email;
        private String dept;
        private String status;
        private boolean opened;
        private String response;
        private String time;
    }
}
