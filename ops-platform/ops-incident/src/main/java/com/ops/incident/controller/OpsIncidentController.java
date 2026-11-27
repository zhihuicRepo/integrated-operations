package com.ops.incident.controller;

import com.ops.common.core.R;
import org.springframework.web.bind.annotation.*;

/** ops-incident 接口骨架 · 契约见 docs/openapi 与 01_服务划分与接口清单.md */
@RestController
@RequestMapping("/api")
public class OpsIncidentController {
    /** 告警列表 */
    @GetMapping("/incident/alerts")
    public R<Object> alerts() { return R.ok(null); }
    /** 认领告警 */
    @PostMapping("/incident/alerts/{id}/claim")
    public R<Object> claim() { return R.ok(null); }
    /** 告警统计 */
    @GetMapping("/incident/alerts/stats")
    public R<Object> stats() { return R.ok(null); }
    /** 告警接入 */
    @PostMapping("/incident/alerts/ingest")
    public R<Object> ingest() { return R.ok(null); }
}
