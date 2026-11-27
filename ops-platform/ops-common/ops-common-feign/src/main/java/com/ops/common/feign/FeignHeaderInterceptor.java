package com.ops.common.feign;

import com.ops.common.core.CustomerContext;
import feign.RequestInterceptor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Feign 调用透传 Authorization / X-Customer-Id / X-Request-Id。 */
@Configuration
public class FeignHeaderInterceptor {
    @Bean
    public RequestInterceptor headerInterceptor() {
        return template -> {
            if (CustomerContext.get() != null) template.header("X-Customer-Id", String.valueOf(CustomerContext.get()));
        };
    }
}
