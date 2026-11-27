package com.ops.optimize.controller;

import com.ops.common.core.R;
import org.springframework.web.bind.annotation.*;

/** ops-optimize 接口骨架 · 契约见 docs/openapi 与 01_服务划分与接口清单.md */
@RestController
@RequestMapping("/api")
public class OpsOptimizeController {
    /** 容量预测 */
    @GetMapping("/optimize/capacity/forecast")
    public R<Object> forecast() { return R.ok(null); }
    /** 健康度 */
    @GetMapping("/optimize/health/{customerId}")
    public R<Object> customerId() { return R.ok(null); }
}
