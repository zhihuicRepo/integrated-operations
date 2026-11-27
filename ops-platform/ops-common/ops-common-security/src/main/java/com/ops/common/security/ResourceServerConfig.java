package com.ops.common.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

/** 资源服务器骨架：JWT 校验 + RBAC 菜单权限 + 客户数据范围。按服务在 bootstrap 中开启。 */
@Configuration
public class ResourceServerConfig {
    @Bean
    public SecurityFilterChain chain(HttpSecurity http) throws Exception {
        return http.csrf(c -> c.disable())
                .authorizeHttpRequests(a -> a.requestMatchers("/actuator/**").permitAll().anyRequest().authenticated())
                .build();
    }
}
