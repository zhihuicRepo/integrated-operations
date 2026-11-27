package com.ops.cmdb.controller;

import com.ops.common.core.R;
import org.springframework.web.bind.annotation.*;

/** ops-cmdb 接口骨架 · 契约见 docs/openapi 与 01_服务划分与接口清单.md */
@RestController
@RequestMapping("/api")
public class OpsCmdbController {
    /** 资产列表 */
    @GetMapping("/cmdb/assets")
    public R<Object> assets() { return R.ok(null); }
    /** 完成接入 */
    @PostMapping("/cmdb/onboarding")
    public R<Object> onboarding() { return R.ok(null); }
}
