package com.ops.auth.controller;

import com.ops.common.core.R;
import org.springframework.web.bind.annotation.*;

/** ops-auth 接口骨架 · 契约见 docs/openapi 与 01_服务划分与接口清单.md */
@RestController
@RequestMapping("/api")
public class OpsAuthController {
    /** 账号密码登录 */
    @PostMapping("/auth/login")
    public R<Object> login() { return R.ok(null); }
    /** 刷新令牌 */
    @PostMapping("/auth/refresh")
    public R<Object> refresh() { return R.ok(null); }
    /** 登出 */
    @PostMapping("/auth/logout")
    public R<Object> logout() { return R.ok(null); }
    /** 当前用户与权限 */
    @GetMapping("/auth/me")
    public R<Object> me() { return R.ok(null); }
}
