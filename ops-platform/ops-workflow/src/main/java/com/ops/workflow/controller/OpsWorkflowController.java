package com.ops.workflow.controller;

import com.ops.common.core.R;
import org.springframework.web.bind.annotation.*;

/** ops-workflow 接口骨架 · 契约见 docs/openapi 与 01_服务划分与接口清单.md */
@RestController
@RequestMapping("/api")
public class OpsWorkflowController {
    /** 我的待办 */
    @GetMapping("/workflow/todo")
    public R<Object> todo() { return R.ok(null); }
    /** 审批通过 */
    @PostMapping("/workflow/tasks/{id}/approve")
    public R<Object> approve() { return R.ok(null); }
}
