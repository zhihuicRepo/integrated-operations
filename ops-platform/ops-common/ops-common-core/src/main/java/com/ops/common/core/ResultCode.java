package com.ops.common.core;

import lombok.Getter;

/** 错误码区间：0 成功 / 400xx 参数 / 401xx 认证 / 403xx 授权 / 404xx 不存在 / 409xx 冲突 / 500xx 内部 / 6xxxx 业务域。 */
@Getter
public enum ResultCode {
    SUCCESS(0, "ok"), PARAM_ERROR(40001, "参数校验失败"), STATE_NOT_ALLOWED(40002, "状态不允许该操作"),
    NOT_LOGIN(40101, "未登录"), TOKEN_EXPIRED(40102, "令牌过期"), ACCOUNT_DISABLED(40103, "账号停用"),
    NO_PERMISSION(40301, "无菜单权限"), NO_CUSTOMER_SCOPE(40302, "无该客户数据权限"),
    NOT_FOUND(40401, "资源不存在"), DUPLICATE(40901, "重复提交"), VERSION_CONFLICT(40902, "乐观锁冲突"),
    ACCOUNT_EXISTS(40903, "账号已存在"), INTERNAL_ERROR(50001, "未知异常"), DOWNSTREAM_UNAVAILABLE(50002, "下游服务不可用");

    private final int code;
    private final String msg;
    ResultCode(int code, String msg) { this.code = code; this.msg = msg; }
}
