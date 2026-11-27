package com.ops.customer.controller;

import com.ops.common.core.R;
import org.springframework.web.bind.annotation.*;

/** ops-customer 接口骨架 · 契约见 docs/openapi 与 01_服务划分与接口清单.md */
@RestController
@RequestMapping("/api")
public class OpsCustomerController {
    /** 客户列表 */
    @GetMapping("/customer/customers")
    public R<Object> customers() { return R.ok(null); }
    /** 客户全景 */
    @GetMapping("/customer/customers/{id}/overview")
    public R<Object> overview() { return R.ok(null); }
}
