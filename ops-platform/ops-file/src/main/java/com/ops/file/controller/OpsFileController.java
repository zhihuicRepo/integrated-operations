package com.ops.file.controller;

import com.ops.common.core.R;
import org.springframework.web.bind.annotation.*;

/** ops-file 接口骨架 · 契约见 docs/openapi 与 01_服务划分与接口清单.md */
@RestController
@RequestMapping("/api")
public class OpsFileController {
    /** 上传文件 */
    @PostMapping("/file/upload")
    public R<Object> upload() { return R.ok(null); }
    /** 下载文件 */
    @GetMapping("/file/{id}/download")
    public R<Object> download() { return R.ok(null); }
}
