package com.ops.api;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;

@FeignClient(name = "ops-customer", path = "/api")
public interface CustomerClient {
    /** Feign: listVisible(Long userId) */
    @GetMapping("/customer/listVisible")
    Object listVisible(Long userId);
    /** Feign: getSlaTarget(Long customerId) */
    @GetMapping("/customer/getSlaTarget")
    Object getSlaTarget(Long customerId);
}
