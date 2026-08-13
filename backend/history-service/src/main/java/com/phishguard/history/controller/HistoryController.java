package com.phishguard.history.controller;

import com.phishguard.history.dto.HistoryResponse;
import com.phishguard.history.dto.SaveHistoryRequest;
import com.phishguard.history.security.AuthenticatedUser;
import com.phishguard.history.service.HistoryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/history")
public class HistoryController {

    private final HistoryService historyService;

    public HistoryController(HistoryService historyService) {
        this.historyService = historyService;
    }

    /**
     * Called by phishing-service (forwarding the caller's JWT) right after
     * a scan completes, so every detection is durably recorded here.
     */
    @PostMapping
    public ResponseEntity<HistoryResponse> save(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody SaveHistoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(historyService.save(user.userId(), request));
    }

    @GetMapping
    public ResponseEntity<List<HistoryResponse>> getHistory(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(value = "scanType", required = false) String scanType) {
        return ResponseEntity.ok(historyService.getHistoryForUser(user.userId(), scanType));
    }

    @GetMapping("/{id}")
    public ResponseEntity<HistoryResponse> getOne(
            @AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id) {
        return ResponseEntity.ok(historyService.getById(user.userId(), id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id) {
        historyService.delete(user.userId(), id);
        return ResponseEntity.noContent().build();
    }
}
