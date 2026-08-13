package com.phishguard.dashboard.controller;

import com.phishguard.dashboard.dto.AdminDashboardResponse;
import com.phishguard.dashboard.dto.EmpDashboardResponse;
import com.phishguard.dashboard.dto.EventIngestRequest;
import com.phishguard.dashboard.exception.ApiException;
import com.phishguard.dashboard.security.AuthenticatedUser;
import com.phishguard.dashboard.service.DashboardService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @PostMapping("/events/ingest")
    public ResponseEntity<Void> ingestEvent(@Valid @RequestBody EventIngestRequest request) {
        dashboardService.ingestEvent(request);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @GetMapping("/admin/overview")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminDashboardResponse> getAdminOverview(
            @AuthenticationPrincipal AuthenticatedUser user) {
        if (user == null || !user.isAdmin()) {
            throw new ApiException("Access denied: Admin role required", HttpStatus.FORBIDDEN);
        }
        return ResponseEntity.ok(dashboardService.getAdminOverview());
    }

    @GetMapping("/employee/overview")
    public ResponseEntity<EmpDashboardResponse> getEmployeeOverview(
            @AuthenticationPrincipal AuthenticatedUser user) {
        if (user == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        // Always scope strictly to authenticated user's ID
        return ResponseEntity.ok(dashboardService.getEmployeeOverview(user.userId()));
    }

    @GetMapping("/overview")
    public ResponseEntity<Object> getOverview(@AuthenticationPrincipal AuthenticatedUser user) {
        if (user == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        if (user.isAdmin()) {
            return ResponseEntity.ok(dashboardService.getAdminOverview());
        }
        return ResponseEntity.ok(dashboardService.getEmployeeOverview(user.userId()));
    }

    @GetMapping("/campaigns")
    public ResponseEntity<java.util.List<com.phishguard.dashboard.model.Campaign>> getCampaigns() {
        return ResponseEntity.ok(dashboardService.getAllCampaigns());
    }

    @PostMapping("/campaigns")
    public ResponseEntity<com.phishguard.dashboard.model.Campaign> createCampaign(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestBody com.phishguard.dashboard.model.Campaign campaign) {
        String adminEmail = user != null ? user.email() : "admin@phishguard.com";
        return ResponseEntity.status(HttpStatus.CREATED).body(dashboardService.createCampaign(campaign, adminEmail));
    }

    @PostMapping("/campaigns/{id}/stop")
    public ResponseEntity<com.phishguard.dashboard.model.Campaign> stopCampaign(@PathVariable String id) {
        return ResponseEntity.ok(dashboardService.stopCampaign(id));
    }

    @GetMapping("/campaigns/my-campaigns")
    public ResponseEntity<java.util.List<com.phishguard.dashboard.model.CampaignAssignment>> getMyCampaigns(
            @AuthenticationPrincipal AuthenticatedUser user) {
        if (user == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        return ResponseEntity.ok(dashboardService.getMyCampaigns(user.email(), user.userId() != null ? user.userId().toString() : null));
    }

    @PostMapping("/campaigns/assignments/{id}/open")
    public ResponseEntity<com.phishguard.dashboard.model.CampaignAssignment> openAssignment(
            @PathVariable String id,
            @AuthenticationPrincipal AuthenticatedUser user) {
        if (user == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        return ResponseEntity.ok(dashboardService.openAssignment(id, user.email()));
    }

    @PostMapping("/campaigns/assignments/{id}/respond")
    public ResponseEntity<java.util.Map<String, Object>> respondAssignment(
            @PathVariable String id,
            @RequestBody java.util.Map<String, String> body,
            @AuthenticationPrincipal AuthenticatedUser user) {
        if (user == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        String action = body != null ? body.get("action") : "REPORTED";
        return ResponseEntity.ok(dashboardService.respondAssignment(id, action, user.email()));
    }

    @GetMapping("/campaigns/{id}/assignments")
    public ResponseEntity<java.util.List<com.phishguard.dashboard.model.CampaignAssignment>> getCampaignAssignments(
            @PathVariable String id,
            @AuthenticationPrincipal AuthenticatedUser user) {
        if (user == null || !user.isAdmin()) {
            throw new ApiException("Access denied: Admin role required", HttpStatus.FORBIDDEN);
        }
        return ResponseEntity.ok(dashboardService.getCampaignAssignments(id));
    }

    @GetMapping("/campaigns/results")
    public ResponseEntity<com.phishguard.dashboard.dto.CampaignResultsResponse> getCampaignResults(
            @RequestParam(required = false) String name) {
        return ResponseEntity.ok(dashboardService.getCampaignResults(name));
    }

    @GetMapping("/training/progress")
    public ResponseEntity<com.phishguard.dashboard.dto.TrainingProgressResponse> getTrainingProgress(
            @AuthenticationPrincipal AuthenticatedUser user) {
        if (user == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        return ResponseEntity.ok(dashboardService.getTrainingProgress(user.email()));
    }

    @PostMapping({"/training/assign", "/admin/training/assign"})
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<java.util.List<com.phishguard.dashboard.model.TrainingAssignment>> assignTraining(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestBody com.phishguard.dashboard.dto.AssignTrainingRequest request) {
        if (user == null || !user.isAdmin()) {
            throw new ApiException("Access denied: Admin role required", HttpStatus.FORBIDDEN);
        }
        String adminEmail = user.email();
        return ResponseEntity.status(HttpStatus.CREATED).body(dashboardService.assignTraining(request, adminEmail));
    }

    @GetMapping("/training/my-assignments")
    public ResponseEntity<java.util.List<com.phishguard.dashboard.model.TrainingAssignment>> getMyTrainingAssignments(
            @AuthenticationPrincipal AuthenticatedUser user) {
        if (user == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        return ResponseEntity.ok(dashboardService.getMyTrainingAssignments(user.email()));
    }

    @GetMapping("/training/employee-progress")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<java.util.List<com.phishguard.dashboard.dto.EmployeeTrainingProgressItem>> getEmployeeProgress(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) String dept) {
        if (user == null || !user.isAdmin()) {
            throw new ApiException("Access denied: Admin role required", HttpStatus.FORBIDDEN);
        }
        return ResponseEntity.ok(dashboardService.getEmployeeProgress(dept));
    }

    @PostMapping("/training/complete")
    public ResponseEntity<com.phishguard.dashboard.dto.TrainingProgressResponse> completeLesson(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestBody com.phishguard.dashboard.dto.CompleteLessonRequest request) {
        if (user == null) {
            throw new ApiException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        return ResponseEntity.ok(dashboardService.completeLesson(
                user.email(),
                request.getCourseId(),
                request.getLessonIndex(),
                request.getQuizScore()));
    }
}
