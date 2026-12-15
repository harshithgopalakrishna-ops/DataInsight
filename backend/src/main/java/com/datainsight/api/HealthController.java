package com.datainsight.api;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@CrossOrigin(origins = "http://localhost:5173")
public class HealthController {

    @GetMapping("/api/health")
    public Map<String, String> health() {

        return Map.of(
            "application", "DataInsight",
            "status", "UP",
            "message", "DataInsight API is running successfully"
        );
    }

    @GetMapping("/api/info")
    public Map<String, String> info() {

        return Map.of(
            "name", "DataInsight",
            "version", "1.0.0",
            "description", "Privacy-first general-purpose analytics platform"
        );
    }
}

