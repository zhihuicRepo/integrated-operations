#!/usr/bin/env bash
# 一键启动运维一体化平台 Demo：后端 FastAPI(8080) + 前端 Vite(5173)
# 用法：在项目根目录执行  ./start.sh
set -o pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HOST="127.0.0.1"
BACKEND_PORT="${BACKEND_PORT:-8080}"
FRONTEND_PORT="${FRONTEND_PORT:-5173}"
FRONTEND_DIR="$ROOT/app/frontend"
TMP_DIR="$ROOT/tmp/sandbox"
RUNTIME_DIR="$ROOT/tmp/demo-runtime"
LOG_DIR="$RUNTIME_DIR/logs"
BACKEND_PID_FILE="$RUNTIME_DIR/backend.pid"
FRONTEND_PID_FILE="$RUNTIME_DIR/frontend.pid"
BACKEND_LOG="$LOG_DIR/backend.log"
FRONTEND_LOG="$LOG_DIR/frontend.log"

mkdir -p "$LOG_DIR" "$TMP_DIR"
# 每次启动保留干净的日志，便于定位本次运行的问题
: > "$BACKEND_LOG"
: > "$FRONTEND_LOG"
# 让 Python / esbuild 等进程产生的临时文件统一落在项目 tmp/ 下
export TMPDIR="$TMP_DIR" TMP="$TMP_DIR" TEMP="$TMP_DIR"

# 显式解析 node，避免 .bin/vite 的 #!/usr/bin/env node 在 PATH 缺 node 时失败
resolve_node() {
  local candidate found=""
  if command -v node >/dev/null 2>&1; then
    command -v node
    return 0
  fi
  for candidate in "$HOME"/.workbuddy/binaries/node/versions/*/bin/node /opt/homebrew/bin/node /usr/local/bin/node; do
    [ -x "$candidate" ] && found="$candidate"
  done
  [ -n "$found" ] || return 1
  printf '%s' "$found"
}
NODE_BIN="$(resolve_node || true)"
if [ -z "$NODE_BIN" ]; then
  echo "[ERROR] 未找到 node，请安装 Node.js 或将其加入 PATH"
  exit 1
fi
export PATH="$(dirname "$NODE_BIN"):$PATH"

# 轮换 Vite 缓存：不删除旧缓存，规避沙箱批量删除保护；Vite 会重建缓存
rotate_cache() {
  local src="$1" label="$2" stamp
  [ -e "$src" ] || return 0
  stamp="$(date +%Y%m%d%H%M%S)"
  mkdir -p "$ROOT/tmp/vite-cache-archive"
  if ! mv "$src" "$ROOT/tmp/vite-cache-archive/${label}-${stamp}" 2>/dev/null; then
    echo "[WARN] 无法轮换缓存 $src，可手动移走后重试"
  fi
}

echo "== 运维一体化平台 Demo 启动 =="
echo "Node: $NODE_BIN"
echo "项目根目录: $ROOT"

port_pid() {
  lsof -nP -iTCP:"$1" -sTCP:LISTEN -t 2>/dev/null | head -n 1
}

http_ok() {
  curl -fsS -o /dev/null --max-time 2 "$1" 2>/dev/null
}

record_pid() {
  local pid="$1" file="$2"
  case "$pid" in
    ''|*[!0-9]*) return 0 ;;
  esac
  printf '%s\n' "$pid" > "$file"
}

detect_esbuild() {
  local f
  for f in \
    "$FRONTEND_DIR/node_modules/vite/node_modules/"@esbuild/*/bin/esbuild \
    "$FRONTEND_DIR/node_modules/"@esbuild/*/bin/esbuild; do
    if [ -x "$f" ]; then
      printf '%s' "$f"
      return 0
    fi
  done
  return 1
}

# ---- 依赖检查 ----
if [ ! -x "$ROOT/.venv/bin/uvicorn" ]; then
  echo "[ERROR] 未找到后端运行环境 .venv/bin/uvicorn"
  echo "        请先创建虚拟环境并安装依赖："
  echo "        python3 -m venv .venv && ./.venv/bin/pip install -r app/backend/requirements.txt"
  exit 1
fi

if [ ! -x "$FRONTEND_DIR/node_modules/.bin/vite" ]; then
  echo "[INFO] 前端依赖缺失，正在安装 npm 依赖..."
  (cd "$FRONTEND_DIR" && npm install --no-audit --no-fund) || {
    echo "[ERROR] npm install 失败，请手动安装后重试"
    exit 1
  }
fi

ESBUILD_BIN="$(detect_esbuild || true)"
if [ -n "$ESBUILD_BIN" ]; then
  echo "[INFO] esbuild: $ESBUILD_BIN"
else
  echo "[WARN] 未找到 esbuild 可执行文件；常规环境无需处理，沙箱环境可能导致构建失败"
fi

# ---- 后端 ----
BACKEND_URL="http://$HOST:$BACKEND_PORT/api/health"
if http_ok "$BACKEND_URL"; then
  echo "[SKIP] 后端已在运行: $BACKEND_URL"
  record_pid "$(port_pid "$BACKEND_PORT")" "$BACKEND_PID_FILE"
else
  occupied="$(port_pid "$BACKEND_PORT")"
  if [ -n "$occupied" ]; then
    echo "[ERROR] 端口 $BACKEND_PORT 已被 PID $occupied 占用，但健康检查未通过"
    echo "        请先执行 ./stop.sh 或手动释放该端口"
    exit 1
  fi
  echo "[START] 后端 uvicorn -> $BACKEND_URL"
  (
    cd "$ROOT" || exit 1
    nohup ./.venv/bin/uvicorn app.backend.main:app --host "$HOST" --port "$BACKEND_PORT" \
      >>"$BACKEND_LOG" 2>&1 </dev/null &
    echo "$!" > "$BACKEND_PID_FILE"
  )
fi

# ---- 前端 ----
FRONTEND_URL="http://$HOST:$FRONTEND_PORT/"
if http_ok "$FRONTEND_URL"; then
  echo "[SKIP] 前端已在运行: $FRONTEND_URL"
  record_pid "$(port_pid "$FRONTEND_PORT")" "$FRONTEND_PID_FILE"
else
  occupied="$(port_pid "$FRONTEND_PORT")"
  if [ -n "$occupied" ]; then
    echo "[ERROR] 端口 $FRONTEND_PORT 已被 PID $occupied 占用，但页面访问失败"
    echo "        请先执行 ./stop.sh 或手动释放该端口"
    exit 1
  fi
  echo "[START] 前端 Vite -> $FRONTEND_URL"
  rotate_cache "$FRONTEND_DIR/node_modules/.vite" "node-modules-vite"
  rotate_cache "$ROOT/tmp/vite-cache" "config-vite-cache"
  mkdir -p "$ROOT/tmp/vite-cache"
  (
    cd "$FRONTEND_DIR" || exit 1
    if [ -n "$ESBUILD_BIN" ]; then
      ESBUILD_BINARY_PATH="$ESBUILD_BIN" BACKEND_PORT="$BACKEND_PORT" nohup "$NODE_BIN" ./node_modules/vite/bin/vite.js \
        --host "$HOST" --port "$FRONTEND_PORT" >>"$FRONTEND_LOG" 2>&1 </dev/null &
    else
      BACKEND_PORT="$BACKEND_PORT" nohup "$NODE_BIN" ./node_modules/vite/bin/vite.js \
        --host "$HOST" --port "$FRONTEND_PORT" >>"$FRONTEND_LOG" 2>&1 </dev/null &
    fi
    echo "$!" > "$FRONTEND_PID_FILE"
  )
fi

# ---- 等待就绪 ----
wait_ready() {
  local name="$1" url="$2" pidfile="$3" i pid
  for i in $(seq 1 60); do
    if http_ok "$url"; then
      return 0
    fi
    pid="$(cat "$pidfile" 2>/dev/null)"
    if [ -n "$pid" ] && ! kill -0 "$pid" 2>/dev/null; then
      echo "[ERROR] $name 进程已退出，请查看日志: $pidfile"
      return 1
    fi
    sleep 0.5
  done
  return 1
}

if ! wait_ready "后端" "$BACKEND_URL" "$BACKEND_PID_FILE"; then
  echo "[ERROR] 后端启动超时，日志: $BACKEND_LOG"
  exit 1
fi
if ! wait_ready "前端" "$FRONTEND_URL" "$FRONTEND_PID_FILE"; then
  echo "[ERROR] 前端启动超时，日志: $FRONTEND_LOG"
  exit 1
fi

echo ""
echo "[OK] Demo 已就绪"
echo "  前端页面:     http://localhost:$FRONTEND_PORT"
echo "  后端接口文档: http://localhost:$BACKEND_PORT/docs"
echo "  健康检查:     $BACKEND_URL"
echo "  演示账号:     admin / admin"
echo "  PID 文件:     $BACKEND_PID_FILE , $FRONTEND_PID_FILE"
echo "  日志文件:     $BACKEND_LOG , $FRONTEND_LOG"
echo "  临时目录:     $TMP_DIR"
echo "  停止服务:     ./stop.sh"
