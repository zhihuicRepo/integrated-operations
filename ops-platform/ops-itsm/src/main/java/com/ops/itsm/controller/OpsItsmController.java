package com.ops.itsm.controller;

import com.ops.common.core.R;
import org.springframework.web.bind.annotation.*;

/** ops-itsm 接口骨架 · 契约见 docs/openapi 与 01_服务划分与接口清单.md */
@RestController
@RequestMapping("/api")
public class OpsItsmController {
    /** 服务请求 */
    @GetMapping("/itsm/requests")
    public R<Object> requests() { return R.ok(null); }
    /** 资源交付 */
    @GetMapping("/itsm/deliveries")
    public R<Object> deliveries() { return R.ok(null); }
}
