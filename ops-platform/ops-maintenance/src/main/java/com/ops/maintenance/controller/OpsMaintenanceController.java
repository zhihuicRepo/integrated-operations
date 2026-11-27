package com.ops.maintenance.controller;

import com.ops.common.core.R;
import org.springframework.web.bind.annotation.*;

/** ops-maintenance 接口骨架 · 契约见 docs/openapi 与 01_服务划分与接口清单.md */
@RestController
@RequestMapping("/api")
public class OpsMaintenanceController {
    /** 巡检任务 */
    @GetMapping("/maintenance/inspections")
    public R<Object> inspections() { return R.ok(null); }
    /** 大屏数据 */
    @GetMapping("/maintenance/screens/{customerId}")
    public R<Object> customerId() { return R.ok(null); }
}
