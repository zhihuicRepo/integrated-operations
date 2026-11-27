package com.ops.gateway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/** ops-gateway · 统一入口：路由/JWT校验/客户范围/限流/审计 */
@SpringBootApplication
public class OpsGatewayApplication {
    public static void main(String[] args) { SpringApplication.run(OpsGatewayApplication.class, args); }
}
