import uuid
from typing import Any

from fastapi.responses import JSONResponse


def ok(data: Any = None, msg: str = "ok") -> dict:
    """统一返回体 R<T>：{code, msg, data, traceId}，code=0 成功。"""
    return {"code": 0, "msg": msg, "data": data, "traceId": uuid.uuid4().hex[:16]}


def fail(code: int, msg: str, status: int = 400) -> JSONResponse:
    return JSONResponse(
        status_code=status,
        content={"code": code, "msg": msg, "data": None, "traceId": uuid.uuid4().hex[:16]},
    )


HTTP_TO_RESULT_CODE = {
    400: 40001,
    401: 40101,
    403: 40301,
    404: 40401,
    409: 40901,
}
