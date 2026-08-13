package com.phishguard.history.service;

import com.phishguard.history.dto.HistoryResponse;
import com.phishguard.history.dto.SaveHistoryRequest;
import com.phishguard.history.entity.PhishingScanHistory;
import com.phishguard.history.exception.ApiException;
import com.phishguard.history.repository.HistoryRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class HistoryService {

    private final HistoryRepository historyRepository;

    public HistoryService(HistoryRepository historyRepository) {
        this.historyRepository = historyRepository;
    }

    @Transactional
    public HistoryResponse save(Object userId, SaveHistoryRequest request) {
        PhishingScanHistory entity = new PhishingScanHistory();
        entity.setUserId(userId != null ? String.valueOf(userId) : null);
        entity.setScannedUrl(request.getScannedUrl());
        entity.setResult(request.getResult());
        entity.setRiskScore(request.getRiskScore());
        entity.setConfidence(request.getConfidence());
        entity.setReasons(request.getReasons());
        entity.setRecommendation(request.getRecommendation());

        String type = request.getScanType();
        if (type == null || type.isBlank()) {
            type = (request.getScannedUrl() != null && (request.getScannedUrl().startsWith("Email (") || !request.getScannedUrl().startsWith("http"))) ? "EMAIL" : "URL";
        }
        entity.setScanType(type.toUpperCase());

        String model = request.getModelUsed();
        if (model == null || model.isBlank()) {
            model = "EMAIL".equalsIgnoreCase(type) ? "BERT" : "Random Forest";
        }
        entity.setModelUsed(model);

        return HistoryResponse.fromEntity(historyRepository.save(entity));
    }

    @Transactional(readOnly = true)
    public List<HistoryResponse> getHistoryForUser(Object userId, String scanType) {
        String strId = userId != null ? String.valueOf(userId) : null;
        List<PhishingScanHistory> list = historyRepository.findByUserIdOrderByScannedAtDesc(strId);
        
        return list.stream()
                .map(HistoryResponse::fromEntity)
                .filter(item -> {
                    if (scanType == null || scanType.isBlank() || "ALL".equalsIgnoreCase(scanType)) {
                        return true;
                    }
                    return scanType.equalsIgnoreCase(item.getScanType());
                })
                .toList();
    }

    public HistoryResponse getById(Object userId, Long id) {
        String strId = userId != null ? String.valueOf(userId) : null;
        PhishingScanHistory entity = historyRepository.findByIdAndUserId(id, strId)
                .orElseThrow(() -> new ApiException("Scan history record not found", HttpStatus.NOT_FOUND));
        return HistoryResponse.fromEntity(entity);
    }

    public void delete(Object userId, Long id) {
        String strId = userId != null ? String.valueOf(userId) : null;
        historyRepository.findByIdAndUserId(id, strId)
                .orElseThrow(() -> new ApiException("Scan history record not found", HttpStatus.NOT_FOUND));
        historyRepository.deleteByIdAndUserId(id, strId);
    }
}
