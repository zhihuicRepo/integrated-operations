/** 后端 API 客户端：统一 R<T> 返回体、JWT 注入、错误提示。 */
export const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://127.0.0.1:8080';

export interface ApiResult<T> {
  code: number;
  msg: string;
  data: T;
  traceId: string;
}

export class ApiError extends Error {
  code: number;
  constructor(code: number, msg: string) {
    super(msg);
    this.code = code;
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('ops-access-token');
  const headers = new Headers(init.headers);
  if (init.body) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(50002, '无法连接后端服务，请确认 API 已启动');
  }
  const body = (await response.json().catch(() => null)) as ApiResult<T> | null;
  if (!body) throw new ApiError(50001, '后端返回格式异常');
  if (body.code !== 0) throw new ApiError(body.code, body.msg || '请求失败');
  return body.data;
}

export const get = <T,>(path: string) => api<T>(path);
export const post = <T,>(path: string, data?: unknown) =>
  api<T>(path, { method: 'POST', body: data === undefined ? undefined : JSON.stringify(data) });
