package com.ops.api;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;

@FeignClient(name = "ops-duty", path = "/api")
public interface DutyClient {
    /** Feign: currentPrimary() */
    @GetMapping("/duty/currentPrimary")
    Object currentPrimary();
}
