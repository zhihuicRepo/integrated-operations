package com.ops.common.core;

/** 客户上下文：网关注入 X-Customer-Id，Feign 透传，MyBatis-Plus 租户插件读取。 */
public final class CustomerContext {
    private static final ThreadLocal<Long> CURRENT = new ThreadLocal<>();
    private CustomerContext() {}
    public static void set(Long customerId) { CURRENT.set(customerId); }
    public static Long get() { return CURRENT.get(); }
    public static void clear() { CURRENT.remove(); }
}
