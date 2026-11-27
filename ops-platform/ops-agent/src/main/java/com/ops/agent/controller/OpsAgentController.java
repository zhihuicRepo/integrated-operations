package com.ops.agent.controller;

import com.ops.common.core.R;
import org.springframework.web.bind.annotation.*;

/** ops-agent 接口骨架 · 契约见 docs/openapi 与 01_服务划分与接口清单.md */
@RestController
@RequestMapping("/api")
public class OpsAgentController {
    /** 对话问答 */
    @PostMapping("/agent/chat")
    public R<Object> chat() { return R.ok(null); }
    /** 会话列表 */
    @GetMapping("/agent/conversations")
    public R<Object> conversations() { return R.ok(null); }
    /** 推荐问题 */
    @GetMapping("/agent/suggestions")
    public R<Object> suggestions() { return R.ok(null); }
}
