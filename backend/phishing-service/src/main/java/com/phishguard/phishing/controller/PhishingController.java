package com.phishguard.phishing.controller;

import com.phishguard.phishing.dto.DetectRequest;
import com.phishguard.phishing.dto.DetectResponse;
import com.phishguard.phishing.service.PhishingDetectionService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/phishing")
public class PhishingController {

    private final PhishingDetectionService detectionService;

    public PhishingController(PhishingDetectionService detectionService) {
        this.detectionService = detectionService;
    }

    @PostMapping("/detect")
    public ResponseEntity<DetectResponse> detect(
            @Valid @RequestBody DetectRequest request,
            @RequestHeader("Authorization") String authorizationHeader) {
        return ResponseEntity.ok(detectionService.detect(request, authorizationHeader));
    }

    @PostMapping("/detect-email")
    public ResponseEntity<com.phishguard.phishing.dto.DetectEmailResponse> detectEmail(
            @Valid @RequestBody com.phishguard.phishing.dto.DetectEmailRequest request,
            @RequestHeader("Authorization") String authorizationHeader) {
        return ResponseEntity.ok(detectionService.detectEmail(request, authorizationHeader));
    }
}
