package com.phishguard.phishing.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "DASHBOARD-SERVICE")
public interface DashboardClient {

    @PostMapping("/api/dashboard/events/ingest")
    ResponseEntity<Void> recordEvent(@RequestBody DashboardEventRequest request);
}
