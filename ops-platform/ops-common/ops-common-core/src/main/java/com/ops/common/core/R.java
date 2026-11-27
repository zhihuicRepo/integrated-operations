package com.ops.common.core;

import lombok.Data;
import java.io.Serializable;

/** 统一返回体：{code, msg, data, traceId}，code=0 成功。见设计分册 00 第 5 节。 */
@Data
public class R<T> implements Serializable {
    private int code;
    private String msg;
    private T data;
    private String traceId;

    public static <T> R<T> ok(T data) {
        R<T> r = new R<>(); r.setCode(0); r.setMsg("ok"); r.setData(data); return r;
    }
    public static <T> R<T> ok() { return ok(null); }
    public static <T> R<T> fail(int code, String msg) {
        R<T> r = new R<>(); r.setCode(code); r.setMsg(msg); return r;
    }
}
