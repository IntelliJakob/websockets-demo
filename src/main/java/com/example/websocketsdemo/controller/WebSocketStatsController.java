package com.example.websocketsdemo.controller;

import org.springframework.messaging.simp.user.SimpSession;
import org.springframework.messaging.simp.user.SimpUser;
import org.springframework.messaging.simp.user.SimpUserRegistry;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

@RestController
@RequestMapping("/api")
public class WebSocketStatsController {

    private final SimpUserRegistry simpUserRegistry;

    public WebSocketStatsController(SimpUserRegistry simpUserRegistry) {
        this.simpUserRegistry = simpUserRegistry;
    }

    @GetMapping("/ws-stats")
    public Map<String, Object> getWsStats() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalUsers", simpUserRegistry.getUserCount());
        stats.put("activeUsers", simpUserRegistry.getUsers()
                .stream()
                .map(this::resolveUserLabel)
                .toList());
        stats.put("timestamp", System.currentTimeMillis());
        return stats;
    }

    private String resolveUserLabel(SimpUser user) {
        String fromSessions = user.getSessions().stream()
                .map(SimpSession::getUser)
                .filter(Objects::nonNull)
                .map(principal -> principal.getName())
                .filter(name -> name != null && !name.isBlank())
                .findFirst()
                .orElse(null);
        if (fromSessions != null) {
            return fromSessions;
        }
        return user.getName();
    }

    private String stripUuidSuffix(String name) {
        return name;
    }

    @GetMapping("/ws-health")
    public Map<String, Object> getWsHealth() {
        Map<String, Object> health = new HashMap<>();
        health.put("status", "UP");
        health.put("connectedUsers", simpUserRegistry.getUserCount());
        return health;
    }
}
