package com.phishguard.history.repository;

import com.phishguard.history.entity.PhishingScanHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface HistoryRepository extends JpaRepository<PhishingScanHistory, Long> {
    List<PhishingScanHistory> findByUserIdOrderByScannedAtDesc(String userId);
    List<PhishingScanHistory> findByUserIdAndScanTypeOrderByScannedAtDesc(String userId, String scanType);
    Optional<PhishingScanHistory> findByIdAndUserId(Long id, String userId);
    void deleteByIdAndUserId(Long id, String userId);
}
