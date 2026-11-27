package com.ops.adapter.controller;

import com.ops.common.core.R;
import org.springframework.web.bind.annotation.*;

/** ops-adapter 接口骨架 · 契约见 docs/openapi 与 01_服务划分与接口清单.md */
@RestController
@RequestMapping("/api")
public class OpsAdapterController {
    /** Prometheus 告警接入 */
    @PostMapping("/adapter/webhook/prometheus")
    public R<Object> prometheus() { return R.ok(null); }
    /** Zabbix 告警接入 */
    @PostMapping("/adapter/webhook/zabbix")
    public R<Object> zabbix() { return R.ok(null); }
}
