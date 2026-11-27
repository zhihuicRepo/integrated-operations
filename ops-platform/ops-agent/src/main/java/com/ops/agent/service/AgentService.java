package com.ops.agent.service;

import com.ops.api.CustomerClient;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

/**
 * 运维 Agent：意图识别 → 工具调用（incident / observability Feign）→ 结构化回答。
 * 生产环境可替换为 LLM Function Calling，工具契约保持不变。
 */
@Service
public class AgentService {
    private final CustomerClient customerClient;

    public AgentService(CustomerClient customerClient) { this.customerClient = customerClient; }

    public Map<String, Object> chat(String question, Long customerId) {
        String intent = intentOf(question);
        return switch (intent) {
            case "ALERT_QUERY" -> Map.of("intent", intent, "tool", "ops-incident:/incident/alerts", "answer", "正在查询告警…");
            case "METRIC_QUERY" -> Map.of("intent", intent, "tool", "ops-observability:/obs/metrics", "answer", "正在查询指标…");
            case "LOG_QUERY" -> Map.of("intent", intent, "tool", "ops-observability:/obs/logs", "answer", "正在检索日志…");
            case "ACTION" -> Map.of("intent", intent, "tool", "ops-incident:/incident/alerts/{id}/claim", "answer", "请确认后执行处置");
            default -> Map.of("intent", "GENERAL", "answer", "我可以查询告警、指标、链路、日志，并给出处置建议。");
        };
    }

    private String intentOf(String q) {
        if (q == null) return "GENERAL";
        if (q.contains("告警") || q.contains("alert")) return "ALERT_QUERY";
        if (q.contains("指标") || q.contains("CPU") || q.contains("内存")) return "METRIC_QUERY";
        if (q.contains("日志") || q.contains("log")) return "LOG_QUERY";
        if (q.contains("认领") || q.contains("恢复") || q.contains("处置")) return "ACTION";
        return "GENERAL";
    }
}
