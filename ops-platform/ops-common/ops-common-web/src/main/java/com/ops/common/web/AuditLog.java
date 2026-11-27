package com.ops.common.web;
import java.lang.annotation.*;
/** @AuditLog(module="监控告警", action="认领") + AOP 异步投递 OPS_AUDIT_LOG。 */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface AuditLog { String module(); String action(); }
