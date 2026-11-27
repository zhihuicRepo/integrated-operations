package com.ops.observability.controller;

import com.ops.common.core.R;
import org.springframework.web.bind.annotation.*;

/** ops-observability 接口骨架 · 契约见 docs/openapi 与 01_服务划分与接口清单.md */
@RestController
@RequestMapping("/api")
public class OpsObservabilityController {
    /** 观测对象 */
    @GetMapping("/obs/targets")
    public R<Object> targets() { return R.ok(null); }
    /** 指标查询 */
    @GetMapping("/obs/metrics")
    public R<Object> metrics() { return R.ok(null); }
    /** 链路查询 */
    @GetMapping("/obs/traces")
    public R<Object> traces() { return R.ok(null); }
    /** 日志查询 */
    @GetMapping("/obs/logs")
    public R<Object> logs() { return R.ok(null); }
    /** 事件查询 */
    @GetMapping("/obs/events")
    public R<Object> events() { return R.ok(null); }
}
