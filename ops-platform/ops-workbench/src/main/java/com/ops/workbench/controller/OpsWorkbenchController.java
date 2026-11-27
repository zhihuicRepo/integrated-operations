package com.ops.workbench.controller;

import com.ops.common.core.R;
import org.springframework.web.bind.annotation.*;

/** ops-workbench 接口骨架 · 契约见 docs/openapi 与 01_服务划分与接口清单.md */
@RestController
@RequestMapping("/api")
public class OpsWorkbenchController {
    /** 客户工作台 */
    @GetMapping("/workbench/customer")
    public R<Object> customer() { return R.ok(null); }
    /** 值班工作台 */
    @GetMapping("/workbench/duty")
    public R<Object> duty() { return R.ok(null); }
}
