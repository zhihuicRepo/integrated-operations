package com.ops.notify.controller;

import com.ops.common.core.R;
import org.springframework.web.bind.annotation.*;

/** ops-notify 接口骨架 · 契约见 docs/openapi 与 01_服务划分与接口清单.md */
@RestController
@RequestMapping("/api")
public class OpsNotifyController {
    /** 发送通知 */
    @PostMapping("/notify/send")
    public R<Object> send() { return R.ok(null); }
    /** 通知记录 */
    @GetMapping("/notify/records")
    public R<Object> records() { return R.ok(null); }
}
