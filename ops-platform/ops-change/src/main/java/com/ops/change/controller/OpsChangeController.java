package com.ops.change.controller;

import com.ops.common.core.R;
import org.springframework.web.bind.annotation.*;

/** ops-change 接口骨架 · 契约见 docs/openapi 与 01_服务划分与接口清单.md */
@RestController
@RequestMapping("/api")
public class OpsChangeController {
    /** 发布单列表 */
    @GetMapping("/change/releases")
    public R<Object> releases() { return R.ok(null); }
    /** 创建发布单 */
    @PostMapping("/change/releases")
    public R<Object> releases() { return R.ok(null); }
}
