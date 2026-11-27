package com.ops.api;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;

@FeignClient(name = "ops-system", path = "/api")
public interface SystemClient {
    /** Feign: getUserScope(Long userId) */
    @GetMapping("/system/getUserScope")
    Object getUserScope(Long userId);
    /** Feign: listUsersByRole(String roleCode) */
    @GetMapping("/system/listUsersByRole")
    Object listUsersByRole(String roleCode);
}
