package com.phishguard.phishing.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;

/**
 * OpenFeign client used for synchronous phishing-service -> history-service
 * communication. Calls the logical "HISTORY-SERVICE" name registered in
 * Eureka rather than a hard-coded host:port, and forwards the caller's own
 * JWT so history-service can independently authenticate/authorize the
 * write - phishing-service never touches history-service's database
 * directly.
 */
@FeignClient(name = "HISTORY-SERVICE")
public interface HistoryClient {

    @PostMapping("/api/history")
    ResponseEntity<Object> saveHistory(
            @RequestHeader("Authorization") String authorizationHeader,
            @RequestBody SaveHistoryRequest request);
}
