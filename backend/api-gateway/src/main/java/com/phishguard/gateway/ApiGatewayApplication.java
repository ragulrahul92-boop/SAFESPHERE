package com.phishguard.gateway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;

/**
 * Single entry point for the frontend. Routes /api/auth/**, /api/phishing/**
 * and /api/history/** to the corresponding microservice via Eureka-based
 * load balancing, applies central CORS rules, and rejects requests to
 * protected routes that are missing a valid JWT before they ever reach a
 * downstream service.
 */
@EnableDiscoveryClient
@SpringBootApplication
public class ApiGatewayApplication {
    public static void main(String[] args) {
        SpringApplication.run(ApiGatewayApplication.class, args);
    }
}
