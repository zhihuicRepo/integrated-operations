package com.ops.devops.controller;

import com.ops.common.core.R;
import org.springframework.web.bind.annotation.*;

/** ops-devops 接口骨架 · 契约见 docs/openapi 与 01_服务划分与接口清单.md */
@RestController
@RequestMapping("/api")
public class OpsDevopsController {
    /** 制品列表 */
    @GetMapping("/devops/artifacts")
    public R<Object> artifacts() { return R.ok(null); }
    /** 产研问题 */
    @GetMapping("/devops/rd/issues")
    public R<Object> issues() { return R.ok(null); }
}
