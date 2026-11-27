package com.ops.auth;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/** ops-auth · 认证：登录、令牌刷新、登出、身份切换 */
@SpringBootApplication
public class OpsAuthApplication {
    public static void main(String[] args) { SpringApplication.run(OpsAuthApplication.class, args); }
}
