package com.ops.common.mybatis;

import com.baomidou.mybatisplus.extension.plugins.handler.TenantLineHandler;
import com.ops.common.core.CustomerContext;
import net.sf.jsqlparser.expression.Expression;
import net.sf.jsqlparser.expression.LongValue;

import java.util.Set;

/** 多租户插件：自动为业务表追加 customer_id = ?；平台级表忽略。 */
public class TenantLineHandlerImpl implements TenantLineHandler {
    private static final Set<String> IGNORE = Set.of(
            "customer", "sys_dept", "sys_role", "sys_menu", "sys_role_menu",
            "sys_user", "sys_user_role", "sys_user_scope", "sys_dict");

    @Override public Expression getTenantId() { return new LongValue(CustomerContext.get() == null ? 0L : CustomerContext.get()); }
    @Override public String getTenantIdColumn() { return "customer_id"; }
    @Override public boolean ignoreTable(String tableName) { return IGNORE.contains(tableName.toLowerCase()); }
}
