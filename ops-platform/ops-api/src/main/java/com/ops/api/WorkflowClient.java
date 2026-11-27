package com.ops.api;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;

@FeignClient(name = "ops-workflow", path = "/api")
public interface WorkflowClient {
    /** Feign: start(String processKey, String bizKey) */
    @GetMapping("/workflow/start")
    Object start(String processKey, String bizKey);
}
