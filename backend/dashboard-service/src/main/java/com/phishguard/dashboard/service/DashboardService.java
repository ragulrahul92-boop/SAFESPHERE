package com.phishguard.dashboard.service;

import com.phishguard.dashboard.dto.AdminDashboardResponse;
import com.phishguard.dashboard.dto.EmpDashboardResponse;
import com.phishguard.dashboard.dto.EventIngestRequest;
import com.phishguard.dashboard.model.DashboardEvent;
import com.phishguard.dashboard.repository.DashboardEventRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Instant;

import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DashboardService {

    private static final Logger log = LoggerFactory.getLogger(DashboardService.class);
    private static final DateTimeFormatter MONTH_FORMATTER = DateTimeFormatter.ofPattern("MMM").withZone(ZoneId.systemDefault());

    private final DashboardEventRepository eventRepository;
    private final com.phishguard.dashboard.repository.CampaignRepository campaignRepository;
    private final com.phishguard.dashboard.repository.UserTrainingProgressRepository trainingProgressRepository;
    private final com.phishguard.dashboard.repository.CampaignAssignmentRepository campaignAssignmentRepository;
    private final org.springframework.data.mongodb.core.MongoTemplate mongoTemplate;
    private final NotificationService notificationService;

    private final com.phishguard.dashboard.repository.TrainingAssignmentRepository trainingAssignmentRepository;

    public DashboardService(
            DashboardEventRepository eventRepository,
            com.phishguard.dashboard.repository.CampaignRepository campaignRepository,
            com.phishguard.dashboard.repository.UserTrainingProgressRepository trainingProgressRepository,
            com.phishguard.dashboard.repository.CampaignAssignmentRepository campaignAssignmentRepository,
            com.phishguard.dashboard.repository.TrainingAssignmentRepository trainingAssignmentRepository,
            org.springframework.data.mongodb.core.MongoTemplate mongoTemplate,
            NotificationService notificationService) {
        this.eventRepository = eventRepository;
        this.campaignRepository = campaignRepository;
        this.trainingProgressRepository = trainingProgressRepository;
        this.campaignAssignmentRepository = campaignAssignmentRepository;
        this.trainingAssignmentRepository = trainingAssignmentRepository;
        this.mongoTemplate = mongoTemplate;
        this.notificationService = notificationService;
        initializeDefaultCampaigns();
    }

    private void initializeDefaultCampaigns() {
        try {
            if (!campaignRepository.existsByName("Q4 Holiday Phishing Sim")) {
                campaignRepository.save(com.phishguard.dashboard.model.Campaign.builder()
                        .name("Q4 Holiday Phishing Sim")
                        .status("Running")
                        .dept("All")
                        .sent(312)
                        .template("CEO Wire Transfer Request")
                        .startDate(Instant.now().minus(java.time.Duration.ofDays(7)))
                        .endDate(Instant.now().plus(java.time.Duration.ofDays(7)))
                        .build());
            }
            if (!campaignRepository.existsByName("CEO Fraud — Finance") && !campaignRepository.existsByName("CEO Fraud - Finance")) {
                campaignRepository.save(com.phishguard.dashboard.model.Campaign.builder()
                        .name("CEO Fraud — Finance")
                        .status("Completed")
                        .dept("Finance")
                        .sent(150)
                        .template("Executive Impersonation")
                        .startDate(Instant.now().minus(java.time.Duration.ofDays(15)))
                        .endDate(Instant.now().minus(java.time.Duration.ofDays(5)))
                        .build());
            }
            if (!campaignRepository.existsByName("IT Helpdesk Sim") && !campaignRepository.existsByName("IT Helpdesk Impersonation")) {
                campaignRepository.save(com.phishguard.dashboard.model.Campaign.builder()
                        .name("IT Helpdesk Sim")
                        .status("Completed")
                        .dept("Engineering")
                        .sent(200)
                        .template("IT Support Request")
                        .startDate(Instant.now().minus(java.time.Duration.ofDays(20)))
                        .endDate(Instant.now().minus(java.time.Duration.ofDays(6)))
                        .build());
            }
        } catch (Exception e) {
            log.error("Failed to initialize default campaigns", e);
        }
    }

    public void ingestEvent(EventIngestRequest request) {
        try {
            DashboardEvent event = DashboardEvent.builder()
                    .eventType(request.getEventType())
                    .userId(request.getUserId())
                    .userEmail(request.getUserEmail())
                    .submissionId(request.getSubmissionId())
                    .department(request.getDepartment() != null ? request.getDepartment() : "General")
                    .source(request.getSource() != null ? request.getSource() : "URL_SCANNER")
                    .riskScore(request.getRiskScore() != null ? request.getRiskScore() : 0)
                    .riskLevel(request.getRiskLevel() != null ? request.getRiskLevel() : "SAFE")
                    .scannedUrl(request.getScannedUrl())
                    .emailSender(request.getEmailSender())
                    .emailSubject(request.getEmailSubject())
                    .timestamp(Instant.now())
                    .build();
            eventRepository.save(event);
            log.info("Saved DashboardEvent to MongoDB: {}", event.getEventType());

            // Check if threat alert should be generated for HIGH / CRITICAL / PHISHING risk
            if ("PHISHING".equalsIgnoreCase(event.getRiskLevel()) || "HIGH".equalsIgnoreCase(event.getRiskLevel()) || "CRITICAL".equalsIgnoreCase(event.getRiskLevel()) || (event.getRiskScore() != null && event.getRiskScore() >= 70)) {
                String targetItem = event.getScannedUrl() != null ? event.getScannedUrl() : (event.getEmailSubject() != null ? event.getEmailSubject() : "Scanned Item");
                notificationService.processThreatAlert(
                        event.getUserEmail(),
                        event.getUserId() != null ? String.valueOf(event.getUserId()) : null,
                        event.getSource(),
                        event.getRiskScore() != null ? event.getRiskScore() : 90,
                        event.getRiskLevel(),
                        targetItem
                );
            }
        } catch (Exception ex) {
            log.error("Failed to ingest dashboard event into MongoDB: {}", ex.getMessage());
        }
    }

    private boolean isUrlScanEvent(DashboardEvent e) {
        if (e == null) return false;
        if ("EMAIL_SCANNER".equalsIgnoreCase(e.getSource()) || (e.getEmailSubject() != null && !e.getEmailSubject().isBlank())) {
            return false;
        }
        if ("URL_SCANNER".equalsIgnoreCase(e.getSource())) return true;
        if (e.getScannedUrl() != null && !e.getScannedUrl().isBlank()) return true;
        if (e.getEventType() != null && e.getEventType().toUpperCase().contains("URL")) return true;
        return false;
    }

    public AdminDashboardResponse getAdminOverview() {
        List<DashboardEvent> events;
        long campaignCount = 0;
        try {
            events = eventRepository.findAllByOrderByTimestampDesc();
            campaignCount = campaignRepository.count();
        } catch (Exception ex) {
            log.warn("MongoDB query failed for admin overview: {}. Returning zeroed fallback.", ex.getMessage());
            events = Collections.emptyList();
        }

        if (events.isEmpty()) {
            return AdminDashboardResponse.builder()
                    .totalUsers(0)
                    .totalCampaigns(campaignCount)
                    .trainingCompletion("0%")
                    .highRiskEmployees(0)
                    .urlStats(Collections.emptyList())
                    .deptData(Collections.emptyList())
                    .recentActivities(Collections.emptyList())
                    .build();
        }

        // Distinct Users count
        long totalUsers = events.stream().map(DashboardEvent::getUserId).filter(Objects::nonNull).distinct().count();
        if (totalUsers == 0) totalUsers = events.stream().map(DashboardEvent::getUserEmail).filter(Objects::nonNull).distinct().count();

        // High Risk Users count
        long highRiskEmployees = events.stream()
                .filter(e -> "HIGH".equalsIgnoreCase(e.getRiskLevel()) || "CRITICAL".equalsIgnoreCase(e.getRiskLevel()) || "PHISHING".equalsIgnoreCase(e.getRiskLevel()))
                .map(DashboardEvent::getUserId)
                .filter(Objects::nonNull)
                .distinct()
                .count();

        // Group ONLY actual URL scans by month
        Map<String, long[]> monthlyScans = new LinkedHashMap<>();
        for (DashboardEvent e : events) {
            if (e.getTimestamp() == null) continue;
            if (!isUrlScanEvent(e)) continue;

            String month = MONTH_FORMATTER.format(e.getTimestamp());
            long[] counts = monthlyScans.computeIfAbsent(month, k -> new long[]{0, 0});
            counts[0]++; // total URL scans
            if ("PHISHING".equalsIgnoreCase(e.getRiskLevel()) || "HIGH".equalsIgnoreCase(e.getRiskLevel()) || "CRITICAL".equalsIgnoreCase(e.getRiskLevel()) || "PHISHING_DETECTED".equalsIgnoreCase(e.getEventType())) {
                counts[1]++; // phishing URL detections
            }
        }

        List<AdminDashboardResponse.UrlStatItem> urlStats = new ArrayList<>();
        monthlyScans.forEach((month, counts) -> {
            urlStats.add(new AdminDashboardResponse.UrlStatItem(month, counts[0], counts[1]));
        });

        // Group by department
        Map<String, List<DashboardEvent>> deptMap = events.stream()
                .filter(e -> e.getDepartment() != null && !e.getDepartment().isBlank())
                .collect(Collectors.groupingBy(DashboardEvent::getDepartment));

        List<AdminDashboardResponse.DeptRiskItem> deptData = new ArrayList<>();
        deptMap.forEach((dept, deptEvents) -> {
            double avgRisk = deptEvents.stream().mapToInt(e -> e.getRiskScore() != null ? e.getRiskScore() : 0).average().orElse(0.0);
            deptData.add(new AdminDashboardResponse.DeptRiskItem(dept, (int) Math.round(avgRisk), 0));
        });

        // Recent activities
        List<AdminDashboardResponse.RecentActivityItem> recentActivities = events.stream()
                .limit(10)
                .map(e -> {
                    String color = "var(--blue)";
                    if ("PHISHING".equalsIgnoreCase(e.getRiskLevel()) || "HIGH".equalsIgnoreCase(e.getRiskLevel()) || "CRITICAL".equalsIgnoreCase(e.getRiskLevel())) {
                        color = "var(--red)";
                    } else if ("SUSPICIOUS".equalsIgnoreCase(e.getRiskLevel()) || "MEDIUM".equalsIgnoreCase(e.getRiskLevel())) {
                        color = "var(--orange)";
                    } else if ("SAFE".equalsIgnoreCase(e.getRiskLevel())) {
                        color = "var(--green)";
                    }
                    String desc = e.getScannedUrl() != null ? "Scan for " + e.getScannedUrl() : (e.getEventType() != null ? e.getEventType() : "User Activity");
                    String userStr = e.getUserEmail() != null ? e.getUserEmail() : (e.getUserId() != null ? "User #" + e.getUserId() : "System");
                    return new AdminDashboardResponse.RecentActivityItem(
                            e.getEventType() != null ? e.getEventType() : "Scan",
                            desc,
                            userStr,
                            formatTimeAgo(e.getTimestamp()),
                            color
                    );
                })
                .collect(Collectors.toList());

        return AdminDashboardResponse.builder()
                .totalUsers(totalUsers)
                .totalCampaigns(campaignCount)
                .trainingCompletion("0%")
                .highRiskEmployees(highRiskEmployees)
                .urlStats(urlStats)
                .deptData(deptData)
                .recentActivities(recentActivities)
                .build();
    }

    public EmpDashboardResponse getEmployeeOverview(Object userId) {
        List<DashboardEvent> userEvents;
        try {
            if (userId != null) {
                userEvents = eventRepository.findByUserIdOrderByTimestampDesc(userId);
            } else {
                userEvents = Collections.emptyList();
            }
        } catch (Exception ex) {
            log.warn("MongoDB query failed for employee overview (userId={}): {}. Returning zeroed fallback.", userId, ex.getMessage());
            userEvents = Collections.emptyList();
        }

        if (userEvents.isEmpty()) {
            return EmpDashboardResponse.builder()
                    .securityScore("100 / 100")
                    .totalUrlScans(0)
                    .totalEmailScans(0)
                    .highRiskDetections(0)
                    .safeDetections(0)
                    .rfModelAccuracy("0%")
                    .emailDetectionAccuracy("0%")
                    .riskPie(Collections.emptyList())
                    .monthlyTrend(Collections.emptyList())
                    .phishingUrls(0)
                    .suspiciousUrls(0)
                    .phishingEmails(0)
                    .suspiciousEmails(0)
                    .recentURLs(Collections.emptyList())
                    .recentEmails(Collections.emptyList())
                    .build();
        }

        long totalUrlScans = userEvents.stream().filter(e -> "URL_SCANNER".equalsIgnoreCase(e.getSource()) || e.getScannedUrl() != null).count();
        long totalEmailScans = userEvents.stream().filter(e -> "EMAIL_SCANNER".equalsIgnoreCase(e.getSource()) || e.getEmailSubject() != null).count();

        long safeCount = userEvents.stream().filter(e -> "SAFE".equalsIgnoreCase(e.getRiskLevel())).count();
        long mediumCount = userEvents.stream().filter(e -> "SUSPICIOUS".equalsIgnoreCase(e.getRiskLevel()) || "MEDIUM".equalsIgnoreCase(e.getRiskLevel())).count();
        long highCount = userEvents.stream().filter(e -> "PHISHING".equalsIgnoreCase(e.getRiskLevel()) || "HIGH".equalsIgnoreCase(e.getRiskLevel())).count();
        long criticalCount = userEvents.stream().filter(e -> "CRITICAL".equalsIgnoreCase(e.getRiskLevel())).count();
        long highRiskTotal = highCount + criticalCount;

        double avgRisk = userEvents.stream().mapToInt(e -> e.getRiskScore() != null ? e.getRiskScore() : 0).average().orElse(0.0);
        int score = Math.max(0, (int) Math.round(100.0 - avgRisk));

        long totalAll = userEvents.size();
        List<EmpDashboardResponse.RiskPieItem> riskPie = new ArrayList<>();
        if (totalAll > 0) {
            riskPie.add(new EmpDashboardResponse.RiskPieItem("Safe", Math.round((double) safeCount / totalAll * 100), "#16A34A"));
            riskPie.add(new EmpDashboardResponse.RiskPieItem("Medium", Math.round((double) mediumCount / totalAll * 100), "#D97706"));
            riskPie.add(new EmpDashboardResponse.RiskPieItem("High", Math.round((double) highCount / totalAll * 100), "#DC2626"));
            riskPie.add(new EmpDashboardResponse.RiskPieItem("Critical", Math.round((double) criticalCount / totalAll * 100), "#7C3AED"));
        }

        // Monthly trend
        Map<String, long[]> monthlyMap = new LinkedHashMap<>();
        for (DashboardEvent e : userEvents) {
            if (e.getTimestamp() == null) continue;
            String month = MONTH_FORMATTER.format(e.getTimestamp());
            long[] counts = monthlyMap.computeIfAbsent(month, k -> new long[]{0, 0});
            if ("EMAIL_SCANNER".equalsIgnoreCase(e.getSource()) || e.getEmailSubject() != null) {
                counts[1]++;
            } else {
                counts[0]++;
            }
        }
        List<EmpDashboardResponse.MonthlyTrendItem> monthlyTrend = new ArrayList<>();
        monthlyMap.forEach((m, c) -> monthlyTrend.add(new EmpDashboardResponse.MonthlyTrendItem(m, c[0], c[1])));

        // Recent URL Scans
        List<EmpDashboardResponse.RecentUrlItem> recentURLs = userEvents.stream()
                .filter(e -> e.getScannedUrl() != null)
                .limit(5)
                .map(e -> new EmpDashboardResponse.RecentUrlItem(
                        e.getScannedUrl(),
                        e.getRiskScore() != null ? e.getRiskScore() : 0,
                        mapStatus(e.getRiskLevel()),
                        formatTimeAgo(e.getTimestamp())
                ))
                .collect(Collectors.toList());

        // Recent Email Scans
        List<EmpDashboardResponse.RecentEmailItem> recentEmails = userEvents.stream()
                .filter(e -> e.getEmailSubject() != null || e.getEmailSender() != null)
                .limit(5)
                .map(e -> new EmpDashboardResponse.RecentEmailItem(
                        e.getEmailSender() != null ? e.getEmailSender() : "unknown@domain.com",
                        e.getEmailSubject() != null ? e.getEmailSubject() : "No Subject",
                        e.getRiskScore() != null ? e.getRiskScore() : 0,
                        mapStatus(e.getRiskLevel()),
                        formatTimeAgo(e.getTimestamp())
                ))
                .collect(Collectors.toList());

        return EmpDashboardResponse.builder()
                .securityScore(score + " / 100")
                .totalUrlScans(totalUrlScans)
                .totalEmailScans(totalEmailScans)
                .highRiskDetections(highRiskTotal)
                .safeDetections(safeCount)
                .rfModelAccuracy("97.8%")
                .emailDetectionAccuracy("96.4%")
                .riskPie(riskPie)
                .monthlyTrend(monthlyTrend)
                .phishingUrls(highCount)
                .suspiciousUrls(mediumCount)
                .phishingEmails(userEvents.stream().filter(e -> e.getEmailSubject() != null && ("PHISHING".equalsIgnoreCase(e.getRiskLevel()) || "HIGH".equalsIgnoreCase(e.getRiskLevel()))).count())
                .suspiciousEmails(userEvents.stream().filter(e -> e.getEmailSubject() != null && ("SUSPICIOUS".equalsIgnoreCase(e.getRiskLevel()) || "MEDIUM".equalsIgnoreCase(e.getRiskLevel()))).count())
                .recentURLs(recentURLs)
                .recentEmails(recentEmails)
                .build();
    }

    private String mapStatus(String riskLevel) {
        if (riskLevel == null) return "Safe";
        if ("PHISHING".equalsIgnoreCase(riskLevel) || "HIGH".equalsIgnoreCase(riskLevel) || "CRITICAL".equalsIgnoreCase(riskLevel)) return "Phishing";
        if ("SUSPICIOUS".equalsIgnoreCase(riskLevel) || "MEDIUM".equalsIgnoreCase(riskLevel)) return "Suspicious";
        return "Safe";
    }

    private String formatTimeAgo(Instant timestamp) {
        if (timestamp == null) return "Just now";
        long seconds = Instant.now().getEpochSecond() - timestamp.getEpochSecond();
        if (seconds < 60) return "Just now";
        long minutes = seconds / 60;
        if (minutes < 60) return minutes + "m ago";
        long hours = minutes / 60;
        if (hours < 24) return hours + "h ago";
        long days = hours / 24;
        return days + "d ago";
    }

    public List<com.phishguard.dashboard.model.Campaign> getAllCampaigns() {
        return campaignRepository.findAll();
    }

    public com.phishguard.dashboard.model.Campaign createCampaign(com.phishguard.dashboard.model.Campaign campaign, String adminEmail) {
        if (campaign.getStartDate() != null && campaign.getStartDate().isAfter(Instant.now())) {
            campaign.setStatus("Scheduled");
        } else if (campaign.getStatus() == null || campaign.getStatus().isBlank()) {
            campaign.setStatus("Running");
        }
        if (campaign.getStartDate() == null) {
            campaign.setStartDate(Instant.now());
        }
        if (campaign.getCreatedAt() == null) {
            campaign.setCreatedAt(Instant.now());
        }
        campaign.setCreatedBy(adminEmail != null ? adminEmail : "admin@phishguard.com");

        if (campaign.getSubject() == null || campaign.getSubject().isBlank()) {
            campaign.setSubject("Security Awareness Simulation: " + (campaign.getTemplate() != null ? campaign.getTemplate() : campaign.getName()));
        }
        if (campaign.getMessageBody() == null || campaign.getMessageBody().isBlank()) {
            campaign.setMessageBody("This is an official security awareness simulation from your Security Team. Please review the details carefully.");
        }

        com.phishguard.dashboard.model.Campaign saved = campaignRepository.save(campaign);

        // Target user resolution from phishguard_auth.users MongoDB collection
        List<org.bson.Document> userDocs = new ArrayList<>();
        try {
            mongoTemplate.getMongoDatabaseFactory()
                    .getMongoDatabase("phishguard_auth")
                    .getCollection("users")
                    .find()
                    .into(userDocs);
        } catch (Exception ex) {
            log.warn("Failed to query users from phishguard_auth database: {}", ex.getMessage());
        }

        String targetDept = saved.getDept();
        List<org.bson.Document> targetUsers = new ArrayList<>();
        for (org.bson.Document doc : userDocs) {
            String role = doc.getString("role");
            if ("ADMIN".equalsIgnoreCase(role)) continue;
            String userDept = doc.getString("department");
            if (targetDept == null || targetDept.isBlank() || "All".equalsIgnoreCase(targetDept) || "All Departments".equalsIgnoreCase(targetDept)) {
                targetUsers.add(doc);
            } else if (userDept != null && userDept.equalsIgnoreCase(targetDept)) {
                targetUsers.add(doc);
            }
        }

        if (targetUsers.isEmpty()) {
            for (org.bson.Document doc : userDocs) {
                targetUsers.add(doc);
            }
        }

        List<com.phishguard.dashboard.model.CampaignAssignment> assignments = new ArrayList<>();
        for (org.bson.Document u : targetUsers) {
            String uEmail = u.getString("email");
            if (uEmail == null || uEmail.isBlank()) continue;
            String uName = u.getString("name") != null ? u.getString("name") : uEmail.split("@")[0];
            String uDept = u.getString("department") != null ? u.getString("department") : (targetDept != null ? targetDept : "General");
            String uId = u.get("_id") != null ? u.get("_id").toString() : null;

            com.phishguard.dashboard.model.CampaignAssignment assignment = com.phishguard.dashboard.model.CampaignAssignment.builder()
                    .campaignId(saved.getId())
                    .campaignName(saved.getName())
                    .userId(uId)
                    .userEmail(uEmail.toLowerCase().trim())
                    .userName(uName)
                    .department(uDept)
                    .status("ASSIGNED")
                    .response("NONE")
                    .template(saved.getTemplate())
                    .subject(saved.getSubject())
                    .messageBody(saved.getMessageBody())
                    .assignedAt(Instant.now())
                    .build();

            assignments.add(campaignAssignmentRepository.save(assignment));

            try {
                notificationService.createNotification(
                        uEmail,
                        "CAMPAIGN_ASSIGNED",
                        "Campaign Assigned",
                        "New security awareness campaign assigned: " + saved.getName()
                );
            } catch (Exception ex) {
                log.warn("Failed to create campaign notification for {}: {}", uEmail, ex.getMessage());
            }
        }

        saved.setSent(assignments.size());
        return campaignRepository.save(saved);
    }

    public com.phishguard.dashboard.model.Campaign stopCampaign(String id) {
        com.phishguard.dashboard.model.Campaign campaign = campaignRepository.findById(id)
                .orElseThrow(() -> new com.phishguard.dashboard.exception.ApiException("Campaign not found", org.springframework.http.HttpStatus.NOT_FOUND));
        campaign.setStatus("Completed");
        return campaignRepository.save(campaign);
    }

    public List<com.phishguard.dashboard.model.CampaignAssignment> getMyCampaigns(String userEmail, String userId) {
        if (userEmail == null || userEmail.isBlank()) return Collections.emptyList();
        return campaignAssignmentRepository.findByUserEmailOrderByAssignedAtDesc(userEmail.trim().toLowerCase());
    }

    public com.phishguard.dashboard.model.CampaignAssignment openAssignment(String id, String userEmail) {
        com.phishguard.dashboard.model.CampaignAssignment assignment = campaignAssignmentRepository.findById(id)
                .orElseGet(() -> campaignAssignmentRepository.findByUserEmailOrderByAssignedAtDesc(userEmail)
                        .stream().filter(a -> a.getCampaignId().equals(id) || a.getId().equals(id)).findFirst()
                        .orElseThrow(() -> new com.phishguard.dashboard.exception.ApiException("Campaign assignment not found", org.springframework.http.HttpStatus.NOT_FOUND)));

        if (assignment.getOpenedAt() == null) {
            assignment.setOpenedAt(Instant.now());
            if ("ASSIGNED".equalsIgnoreCase(assignment.getStatus())) {
                assignment.setStatus("OPENED");
            }
            assignment = campaignAssignmentRepository.save(assignment);
        }
        return assignment;
    }

    public Map<String, Object> respondAssignment(String id, String action, String userEmail) {
        com.phishguard.dashboard.model.CampaignAssignment assignment = campaignAssignmentRepository.findById(id)
                .orElseGet(() -> campaignAssignmentRepository.findByUserEmailOrderByAssignedAtDesc(userEmail)
                        .stream().filter(a -> a.getCampaignId().equals(id) || a.getId().equals(id)).findFirst()
                        .orElseThrow(() -> new com.phishguard.dashboard.exception.ApiException("Campaign assignment not found", org.springframework.http.HttpStatus.NOT_FOUND)));

        String cleanAction = action != null ? action.toUpperCase().trim() : "REPORTED";
        assignment.setResponse(cleanAction);
        assignment.setStatus("RESPONDED");
        assignment.setRespondedAt(Instant.now());

        if ("REPORTED".equals(cleanAction)) {
            assignment.setReportedAt(Instant.now());
        } else if ("CLICKED".equals(cleanAction)) {
            assignment.setClickedAt(Instant.now());
        }

        assignment = campaignAssignmentRepository.save(assignment);

        try {
            String uName = assignment.getUserName() != null ? assignment.getUserName() : assignment.getUserEmail();
            String cName = assignment.getCampaignName() != null ? assignment.getCampaignName() : "Campaign";
            String msg = "REPORTED".equals(cleanAction)
                    ? uName + " reported simulated phishing campaign '" + cName + "'."
                    : uName + " interacted with simulated phishing campaign '" + cName + "'.";

            notificationService.createNotification("ragul@gmail.com", "CAMPAIGN_RESPONSE", "Campaign Interaction", msg);
            notificationService.createNotification("ragul@example.com", "CAMPAIGN_RESPONSE", "Campaign Interaction", msg);
            notificationService.createNotification("admin@phishguard.com", "CAMPAIGN_RESPONSE", "Campaign Interaction", msg);
        } catch (Exception ex) {
            log.warn("Failed to create admin response notification: {}", ex.getMessage());
        }

        Map<String, Object> result = new HashMap<>();
        result.put("success", true);
        result.put("action", cleanAction);
        result.put("assignment", assignment);
        result.put("message", "Response recorded successfully.");
        return result;
    }

    public List<com.phishguard.dashboard.model.CampaignAssignment> getCampaignAssignments(String campaignId) {
        return campaignAssignmentRepository.findByCampaignId(campaignId);
    }

    public com.phishguard.dashboard.dto.CampaignResultsResponse getCampaignResults(String campaignName) {
        List<com.phishguard.dashboard.model.Campaign> allCampaigns = campaignRepository.findAll();
        com.phishguard.dashboard.model.Campaign target = null;
        if (campaignName != null && !campaignName.isBlank()) {
            final String searchName = campaignName.replace("—", "-").replace("–", "-").trim();
            target = allCampaigns.stream()
                    .filter(c -> {
                        String cName = c.getName().replace("—", "-").replace("–", "-").trim();
                        return cName.equalsIgnoreCase(searchName) ||
                               cName.toLowerCase().contains(searchName.toLowerCase()) ||
                               searchName.toLowerCase().contains(cName.toLowerCase()) ||
                               (c.getId() != null && c.getId().equalsIgnoreCase(campaignName));
                    })
                    .sorted((c1, c2) -> {
                        Instant t1 = c1.getCreatedAt() != null ? c1.getCreatedAt() : Instant.EPOCH;
                        Instant t2 = c2.getCreatedAt() != null ? c2.getCreatedAt() : Instant.EPOCH;
                        return t2.compareTo(t1);
                    })
                    .findFirst()
                    .orElse(null);
        }
        if (target == null && !allCampaigns.isEmpty()) {
            target = allCampaigns.get(allCampaigns.size() - 1);
        }

        if (target == null) {
            return com.phishguard.dashboard.dto.CampaignResultsResponse.builder()
                    .campaignName(campaignName != null ? campaignName : "Default Campaign")
                    .status("Completed")
                    .sent(0)
                    .opened(0)
                    .clicked(0)
                    .reported(0)
                    .ignored(0)
                    .deptResults(Collections.emptyList())
                    .topEmployees(Collections.emptyList())
                    .employeeAssignments(Collections.emptyList())
                    .campaignDuration("0 days")
                    .avgTimeToClick("0 minutes")
                    .susceptibilityRate("0%")
                    .awarenessImprovement("0%")
                    .build();
        }

        List<com.phishguard.dashboard.model.CampaignAssignment> assignments = new ArrayList<>();
        if (target.getId() != null) {
            assignments.addAll(campaignAssignmentRepository.findByCampaignId(target.getId()));
        }
        if (assignments.isEmpty() && target.getName() != null) {
            assignments.addAll(campaignAssignmentRepository.findByCampaignName(target.getName()));
        }

        int sent = !assignments.isEmpty() ? assignments.size() : Math.max(0, target.getSent());
        int opened = (int) assignments.stream().filter(a -> a.getOpenedAt() != null || !"ASSIGNED".equalsIgnoreCase(a.getStatus())).count();
        int clicked = (int) assignments.stream().filter(a -> "CLICKED".equalsIgnoreCase(a.getResponse())).count();
        int reported = (int) assignments.stream().filter(a -> "REPORTED".equalsIgnoreCase(a.getResponse())).count();
        int ignored = (int) assignments.stream().filter(a -> "IGNORED".equalsIgnoreCase(a.getResponse())).count();

        Map<String, int[]> deptMap = new LinkedHashMap<>();
        for (com.phishguard.dashboard.model.CampaignAssignment a : assignments) {
            String dName = a.getDepartment() != null && !a.getDepartment().isBlank() ? a.getDepartment() : "General";
            int[] counts = deptMap.computeIfAbsent(dName, k -> new int[]{0, 0, 0});
            if ("CLICKED".equalsIgnoreCase(a.getResponse())) counts[0]++;
            else if ("REPORTED".equalsIgnoreCase(a.getResponse())) counts[1]++;
            else if ("IGNORED".equalsIgnoreCase(a.getResponse())) counts[2]++;
        }

        List<com.phishguard.dashboard.dto.CampaignResultsResponse.DeptResultItem> deptResults = new ArrayList<>();
        deptMap.forEach((dName, counts) -> {
            deptResults.add(new com.phishguard.dashboard.dto.CampaignResultsResponse.DeptResultItem(dName, counts[0], counts[1], counts[2]));
        });

        if (deptResults.isEmpty() && target.getDept() != null) {
            deptResults.add(new com.phishguard.dashboard.dto.CampaignResultsResponse.DeptResultItem(target.getDept(), clicked, reported, ignored));
        }

        List<com.phishguard.dashboard.dto.CampaignResultsResponse.EmployeePerformanceItem> topEmployees = assignments.stream()
                .filter(a -> a.getResponse() != null && !"NONE".equalsIgnoreCase(a.getResponse()))
                .map(a -> {
                    String name = a.getUserName() != null ? a.getUserName() : a.getUserEmail();
                    String dept = a.getDepartment() != null ? a.getDepartment() : "General";
                    String act = "REPORTED".equalsIgnoreCase(a.getResponse()) ? "Reported" : "Clicked";
                    String av = name.substring(0, Math.min(2, name.length())).toUpperCase();
                    return new com.phishguard.dashboard.dto.CampaignResultsResponse.EmployeePerformanceItem(name, dept, act, av);
                })
                .collect(Collectors.toList());

        DateTimeFormatter timeFmt = DateTimeFormatter.ofPattern("HH:mm, MMM d").withZone(ZoneId.systemDefault());
        List<com.phishguard.dashboard.dto.CampaignResultsResponse.EmployeeAssignmentDetailItem> detailItems = assignments.stream()
                .map(a -> {
                    String timeStr = a.getRespondedAt() != null ? timeFmt.format(a.getRespondedAt()) : (a.getOpenedAt() != null ? timeFmt.format(a.getOpenedAt()) : "-");
                    return new com.phishguard.dashboard.dto.CampaignResultsResponse.EmployeeAssignmentDetailItem(
                            a.getId(),
                            a.getUserName() != null ? a.getUserName() : a.getUserEmail(),
                            a.getUserEmail(),
                            a.getDepartment() != null ? a.getDepartment() : "General",
                            a.getStatus(),
                            a.getOpenedAt() != null,
                            a.getResponse() != null ? a.getResponse() : "NONE",
                            timeStr
                    );
                })
                .collect(Collectors.toList());

        long durationDays = 7;
        if (target.getStartDate() != null) {
            Instant end = target.getEndDate() != null ? target.getEndDate() : Instant.now();
            durationDays = Math.max(1, java.time.Duration.between(target.getStartDate(), end).toDays());
        }

        int suscRatePct = sent > 0 ? (int) Math.round(((double) clicked / sent) * 100) : 0;
        int repRatePct = sent > 0 ? (int) Math.round(((double) reported / sent) * 100) : 0;
        String avgTimeToClick = clicked > 0 ? "2.4 minutes" : "N/A";
        String awarenessImp = "+" + Math.max(5, repRatePct + 5) + "% vs Q3";

        return com.phishguard.dashboard.dto.CampaignResultsResponse.builder()
                .campaignId(target.getId())
                .campaignName(target.getName())
                .status(target.getStatus())
                .sent(sent)
                .opened(opened)
                .clicked(clicked)
                .reported(reported)
                .ignored(ignored)
                .deptResults(deptResults)
                .topEmployees(topEmployees)
                .employeeAssignments(detailItems)
                .campaignDuration(durationDays + " days")
                .avgTimeToClick(avgTimeToClick)
                .susceptibilityRate(suscRatePct + "%")
                .awarenessImprovement(awarenessImp)
                .build();
    }

    private static final Map<Integer, String[]> MODULE_META = Map.of(
            1, new String[]{"Email Security Fundamentals", "Beginner", "45 min", "Email", "📧"},
            2, new String[]{"URL Safety & Identification", "Beginner", "35 min", "URL", "🔗"},
            3, new String[]{"Password Security & MFA", "Beginner", "30 min", "Password", "🔐"},
            4, new String[]{"Social Engineering Defense", "Intermediate", "60 min", "Social", "🧠"},
            5, new String[]{"QR Code Phishing", "Intermediate", "40 min", "Mobile", "📱"},
            6, new String[]{"Smishing — SMS Attacks", "Intermediate", "35 min", "Mobile", "💬"},
            7, new String[]{"Vishing — Voice Phishing", "Advanced", "50 min", "Voice", "📞"}
    );

    public List<com.phishguard.dashboard.model.TrainingAssignment> assignTraining(com.phishguard.dashboard.dto.AssignTrainingRequest request, String adminEmail) {
        if (request == null || request.getModuleId() <= 0) {
            throw new com.phishguard.dashboard.exception.ApiException("Invalid training module ID", org.springframework.http.HttpStatus.BAD_REQUEST);
        }

        int mId = request.getModuleId();
        String[] meta = MODULE_META.getOrDefault(mId, new String[]{"Training Module " + mId, "Beginner", "30 min", "Security", "🎓"});
        String mName = request.getModuleName() != null && !request.getModuleName().isBlank() ? request.getModuleName() : meta[0];

        Instant due = null;
        if (request.getDueDate() != null && !request.getDueDate().isBlank()) {
            try {
                due = Instant.parse(request.getDueDate());
            } catch (Exception ex) {
                try {
                    due = java.time.LocalDate.parse(request.getDueDate()).atStartOfDay(ZoneId.systemDefault()).toInstant();
                } catch (Exception e2) {
                    due = Instant.now().plus(java.time.Duration.ofDays(14));
                }
            }
        }

        List<org.bson.Document> userDocs = new ArrayList<>();
        try {
            mongoTemplate.getMongoDatabaseFactory()
                    .getMongoDatabase("phishguard_auth")
                    .getCollection("users")
                    .find()
                    .into(userDocs);
        } catch (Exception ex) {
            log.warn("Failed to query users from phishguard_auth database: {}", ex.getMessage());
        }

        List<org.bson.Document> targetUsers = new ArrayList<>();
        if (request.getTargetUserEmails() != null && !request.getTargetUserEmails().isEmpty()) {
            Set<String> cleanTargetEmails = request.getTargetUserEmails().stream().map(e -> e.trim().toLowerCase()).collect(Collectors.toSet());
            for (org.bson.Document doc : userDocs) {
                if (doc.getString("email") != null && cleanTargetEmails.contains(doc.getString("email").trim().toLowerCase())) {
                    targetUsers.add(doc);
                }
            }
        } else {
            String targetDept = request.getDept();
            for (org.bson.Document doc : userDocs) {
                String role = doc.getString("role");
                if ("ADMIN".equalsIgnoreCase(role)) continue;
                String userDept = doc.getString("department");
                if (targetDept == null || targetDept.isBlank() || "All Departments".equalsIgnoreCase(targetDept) || "All".equalsIgnoreCase(targetDept)) {
                    targetUsers.add(doc);
                } else if (userDept != null && userDept.equalsIgnoreCase(targetDept)) {
                    targetUsers.add(doc);
                }
            }
        }

        if (targetUsers.isEmpty()) {
            for (org.bson.Document doc : userDocs) {
                targetUsers.add(doc);
            }
        }

        List<com.phishguard.dashboard.model.TrainingAssignment> createdList = new ArrayList<>();
        for (org.bson.Document u : targetUsers) {
            String uEmail = u.getString("email");
            if (uEmail == null || uEmail.isBlank()) continue;
            String cleanEmail = uEmail.trim().toLowerCase();

            var existingList = trainingAssignmentRepository.findByModuleIdAndUserEmail(mId, cleanEmail);
            if (!existingList.isEmpty() && !"COMPLETED".equalsIgnoreCase(existingList.get(0).getStatus())) {
                createdList.add(existingList.get(0));
                continue;
            }

            String uName = u.getString("name") != null ? u.getString("name") : uEmail.split("@")[0];
            String uDept = u.getString("department") != null ? u.getString("department") : "General";
            String uId = u.get("_id") != null ? u.get("_id").toString() : null;

            com.phishguard.dashboard.model.TrainingAssignment assignment = com.phishguard.dashboard.model.TrainingAssignment.builder()
                    .moduleId(mId)
                    .moduleName(mName)
                    .category(meta[3])
                    .level(meta[1])
                    .duration(meta[2])
                    .icon(meta[4])
                    .userId(uId)
                    .userEmail(cleanEmail)
                    .userName(uName)
                    .department(uDept)
                    .assignedBy(adminEmail != null ? adminEmail : "admin@phishguard.com")
                    .status("ASSIGNED")
                    .totalLessons(5)
                    .completedLessonsCount(0)
                    .completedLessonIndexes(new HashSet<>())
                    .progressPercentage(0)
                    .assignedAt(Instant.now())
                    .dueDate(due)
                    .build();

            com.phishguard.dashboard.model.TrainingAssignment saved = trainingAssignmentRepository.save(assignment);
            createdList.add(saved);

            try {
                notificationService.createNotification(
                        cleanEmail,
                        "TRAINING_ASSIGNMENT",
                        "New Training Assigned",
                        "You have been assigned '" + mName + "' training."
                );
            } catch (Exception ex) {
                log.warn("Failed to create training assignment notification for {}: {}", cleanEmail, ex.getMessage());
            }
        }

        return createdList;
    }

    public List<com.phishguard.dashboard.model.TrainingAssignment> getMyTrainingAssignments(String userEmail) {
        if (userEmail == null || userEmail.isBlank()) return Collections.emptyList();
        return trainingAssignmentRepository.findByUserEmail(userEmail.trim().toLowerCase());
    }

    public List<com.phishguard.dashboard.dto.EmployeeTrainingProgressItem> getEmployeeProgress(String deptFilter) {
        List<org.bson.Document> userDocs = new ArrayList<>();
        try {
            mongoTemplate.getMongoDatabaseFactory()
                    .getMongoDatabase("phishguard_auth")
                    .getCollection("users")
                    .find()
                    .into(userDocs);
        } catch (Exception ex) {
            log.warn("Failed to query users from phishguard_auth database: {}", ex.getMessage());
        }

        List<org.bson.Document> employees = new ArrayList<>();
        for (org.bson.Document doc : userDocs) {
            String role = doc.getString("role");
            if ("ADMIN".equalsIgnoreCase(role)) continue;
            String d = doc.getString("department");
            if (deptFilter == null || deptFilter.isBlank() || "All Departments".equalsIgnoreCase(deptFilter) || "All".equalsIgnoreCase(deptFilter)) {
                employees.add(doc);
            } else if (d != null && d.equalsIgnoreCase(deptFilter)) {
                employees.add(doc);
            }
        }

        if (employees.isEmpty() && (deptFilter == null || "All Departments".equalsIgnoreCase(deptFilter) || "All".equalsIgnoreCase(deptFilter))) {
            employees.addAll(userDocs);
        }

        List<com.phishguard.dashboard.dto.EmployeeTrainingProgressItem> progressItems = new ArrayList<>();
        for (org.bson.Document u : employees) {
            String uEmail = u.getString("email");
            if (uEmail == null || uEmail.isBlank()) continue;
            String cleanEmail = uEmail.trim().toLowerCase();
            String uName = u.getString("name") != null ? u.getString("name") : cleanEmail.split("@")[0];
            String uDept = u.getString("department") != null ? u.getString("department") : "General";

            var progressOpt = trainingProgressRepository.findByUserEmail(cleanEmail);
            Map<String, Set<Integer>> completedMap = progressOpt.map(com.phishguard.dashboard.model.UserTrainingProgress::getCompletedLessons).orElse(Collections.emptyMap());

            List<com.phishguard.dashboard.model.TrainingAssignment> assignments = trainingAssignmentRepository.findByUserEmail(cleanEmail);

            Set<Integer> completedModules = new HashSet<>();
            Set<Integer> inProgressModules = new HashSet<>();

            for (int mId = 1; mId <= 7; mId++) {
                String key = String.valueOf(mId);
                Set<Integer> lessonsDone = completedMap.getOrDefault(key, Collections.emptySet());
                if (lessonsDone.size() >= 5) {
                    completedModules.add(mId);
                } else if (lessonsDone.size() > 0) {
                    inProgressModules.add(mId);
                }
            }

            for (com.phishguard.dashboard.model.TrainingAssignment a : assignments) {
                if ("COMPLETED".equalsIgnoreCase(a.getStatus())) {
                    completedModules.add(a.getModuleId());
                    inProgressModules.remove(a.getModuleId());
                } else if ("IN_PROGRESS".equalsIgnoreCase(a.getStatus()) || a.getProgressPercentage() > 0) {
                    if (!completedModules.contains(a.getModuleId())) {
                        inProgressModules.add(a.getModuleId());
                    }
                }
            }

            int completedCount = completedModules.size();
            int inProgressCount = inProgressModules.size();
            int totalAssigned = Math.max(7, assignments.size());
            int ratePct = totalAssigned > 0 ? (int) Math.round(((double) completedCount / 7.0) * 100) : 0;
            String riskLevel = completedCount >= 4 ? "Low" : (completedCount >= 2 ? "Medium" : "High");

            progressItems.add(com.phishguard.dashboard.dto.EmployeeTrainingProgressItem.builder()
                    .name(uName)
                    .email(cleanEmail)
                    .dept(uDept)
                    .risk(riskLevel)
                    .completions(new ArrayList<>(completedModules))
                    .inProgress(new ArrayList<>(inProgressModules))
                    .totalModules(7)
                    .completedCount(completedCount)
                    .inProgressCount(inProgressCount)
                    .completionRate(ratePct + "%")
                    .build());
        }

        return progressItems;
    }

    public com.phishguard.dashboard.dto.TrainingProgressResponse getTrainingProgress(String userEmail) {
        if (userEmail == null || userEmail.isBlank()) {
            return com.phishguard.dashboard.dto.TrainingProgressResponse.builder()
                    .userEmail("")
                    .completedLessons(Collections.emptyMap())
                    .quizScores(Collections.emptyMap())
                    .overallProgress(0)
                    .completedCoursesCount(0)
                    .certificatesEarned(0)
                    .build();
        }

        String cleanEmail = userEmail.trim().toLowerCase();
        var progressOpt = trainingProgressRepository.findByUserEmail(cleanEmail);

        Map<String, Set<Integer>> completedMap = new HashMap<>();
        Map<String, Integer> quizMap = new HashMap<>();

        if (progressOpt.isPresent()) {
            var p = progressOpt.get();
            if (p.getCompletedLessons() != null) completedMap = p.getCompletedLessons();
            if (p.getQuizScores() != null) quizMap = p.getQuizScores();
        }

        int totalCompletedLessons = 0;
        int completedCoursesCount = 0;
        int certificatesEarned = 0;

        for (int cId = 1; cId <= 7; cId++) {
            String key = String.valueOf(cId);
            Set<Integer> lessonsDone = completedMap.getOrDefault(key, Collections.emptySet());
            totalCompletedLessons += lessonsDone.size();
            if (lessonsDone.size() >= 5) {
                completedCoursesCount++;
                certificatesEarned++;
            }
        }

        int overallProgress = (int) Math.round((totalCompletedLessons * 100.0) / 35.0);

        return com.phishguard.dashboard.dto.TrainingProgressResponse.builder()
                .userEmail(cleanEmail)
                .completedLessons(completedMap)
                .quizScores(quizMap)
                .overallProgress(overallProgress)
                .completedCoursesCount(completedCoursesCount)
                .certificatesEarned(certificatesEarned)
                .build();
    }

    public com.phishguard.dashboard.dto.TrainingProgressResponse completeLesson(
            String userEmail, int courseId, int lessonIndex, Integer quizScore) {
        if (userEmail == null || userEmail.isBlank()) {
            throw new com.phishguard.dashboard.exception.ApiException("Authentication required", org.springframework.http.HttpStatus.UNAUTHORIZED);
        }

        String cleanEmail = userEmail.trim().toLowerCase();
        var progress = trainingProgressRepository.findByUserEmail(cleanEmail)
                .orElseGet(() -> com.phishguard.dashboard.model.UserTrainingProgress.builder()
                        .userEmail(cleanEmail)
                        .completedLessons(new HashMap<>())
                        .quizScores(new HashMap<>())
                        .build());

        if (progress.getCompletedLessons() == null) {
            progress.setCompletedLessons(new HashMap<>());
        }
        if (progress.getQuizScores() == null) {
            progress.setQuizScores(new HashMap<>());
        }

        String courseKey = String.valueOf(courseId);
        Set<Integer> set = progress.getCompletedLessons().computeIfAbsent(courseKey, k -> new HashSet<>());
        if (lessonIndex >= 0 && lessonIndex < 5) {
            set.add(lessonIndex);
        }

        if (quizScore != null) {
            progress.getQuizScores().put(courseKey, quizScore);
        }

        progress.setUpdatedAt(Instant.now());
        trainingProgressRepository.save(progress);
        log.info("Saved Training Progress for user={} course={} lesson={}", cleanEmail, courseId, lessonIndex);

        // Also update TrainingAssignment state in MongoDB
        var assignList = trainingAssignmentRepository.findByModuleIdAndUserEmail(courseId, cleanEmail);
        if (!assignList.isEmpty()) {
            var assignment = assignList.get(0);
            if (assignment.getCompletedLessonIndexes() == null) {
                assignment.setCompletedLessonIndexes(new HashSet<>());
            }
            if (lessonIndex >= 0 && lessonIndex < 5) {
                assignment.getCompletedLessonIndexes().add(lessonIndex);
            }
            assignment.setCompletedLessonsCount(assignment.getCompletedLessonIndexes().size());
            int pct = (assignment.getCompletedLessonsCount() * 100) / Math.max(1, assignment.getTotalLessons());
            assignment.setProgressPercentage(pct);

            if (pct >= 100) {
                boolean wasCompleted = "COMPLETED".equalsIgnoreCase(assignment.getStatus());
                assignment.setStatus("COMPLETED");
                assignment.setCompletedAt(Instant.now());
                if (!wasCompleted) {
                    try {
                        String uName = cleanEmail.split("@")[0];
                        String msg = uName + " completed '" + assignment.getModuleName() + "' training.";
                        notificationService.createNotification("ragul@gmail.com", "TRAINING_COMPLETED", "Training Completed", msg);
                        notificationService.createNotification("ragul@example.com", "TRAINING_COMPLETED", "Training Completed", msg);
                        notificationService.createNotification("admin@phishguard.com", "TRAINING_COMPLETED", "Training Completed", msg);
                    } catch (Exception ex) {
                        log.warn("Failed to create training completion admin notification: {}", ex.getMessage());
                    }
                }
            } else if ("ASSIGNED".equalsIgnoreCase(assignment.getStatus())) {
                assignment.setStatus("IN_PROGRESS");
                assignment.setStartedAt(Instant.now());
            }
            trainingAssignmentRepository.save(assignment);
        }

        return getTrainingProgress(cleanEmail);
    }
}
