package com.ops.duty.controller;

import com.ops.common.core.R;
import org.springframework.web.bind.annotation.*;

/** ops-duty 接口骨架 · 契约见 docs/openapi 与 01_服务划分与接口清单.md */
@RestController
@RequestMapping("/api")
public class OpsDutyController {
    /** 当前当班 */
    @GetMapping("/duty/current")
    public R<Object> current() { return R.ok(null); }
    /** 排班表 */
    @GetMapping("/duty/schedule")
    public R<Object> schedule() { return R.ok(null); }
}
