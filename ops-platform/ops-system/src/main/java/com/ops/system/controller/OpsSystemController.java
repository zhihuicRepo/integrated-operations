package com.ops.system.controller;

import com.ops.common.core.R;
import org.springframework.web.bind.annotation.*;

/** ops-system 接口骨架 · 契约见 docs/openapi 与 01_服务划分与接口清单.md */
@RestController
@RequestMapping("/api")
public class OpsSystemController {
    /** 账号列表 */
    @GetMapping("/system/users")
    public R<Object> users() { return R.ok(null); }
    /** 新建账号 */
    @PostMapping("/system/users")
    public R<Object> users() { return R.ok(null); }
    /** 角色列表 */
    @GetMapping("/system/roles")
    public R<Object> roles() { return R.ok(null); }
    /** 当前用户路由 */
    @GetMapping("/system/menus/routers")
    public R<Object> routers() { return R.ok(null); }
    /** 审计日志 */
    @GetMapping("/system/audit-logs")
    public R<Object> auditlogs() { return R.ok(null); }
}
