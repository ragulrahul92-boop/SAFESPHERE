package com.phishguard.history.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Owned exclusively by history-service. Other services never read or write
 * this table directly - they call the History API instead, and reference
 * users only by their id (no cross-service JPA relationship to the User
 * entity in auth-service).
 */
@Entity
@Table(name = "phishing_scan_history")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PhishingScanHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", length = 64)
    private String userId;

    @Column(nullable = false, length = 2048)
    private String scannedUrl;

    @Column(nullable = false)
    private String result;

    @Column(nullable = false)
    private Integer riskScore;

    @Column(nullable = false)
    private Double confidence;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "scan_history_reasons", joinColumns = @JoinColumn(name = "history_id"))
    @Column(name = "reason", length = 500)
    private List<String> reasons = new ArrayList<>();

    @Column(length = 1000)
    private String recommendation;

    @Column(length = 20)
    private String scanType;

    @Column(length = 50)
    private String modelUsed;

    @Column(nullable = false)
    private LocalDateTime scannedAt = LocalDateTime.now();
}
