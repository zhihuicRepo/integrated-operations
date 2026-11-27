package com.ops.common.core;

import lombok.Getter;

@Getter
public class BizException extends RuntimeException {
    private final int code;
    public BizException(ResultCode rc) { super(rc.getMsg()); this.code = rc.getCode(); }
    public BizException(int code, String msg) { super(msg); this.code = code; }
}
