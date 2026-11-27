#!/usr/bin/env bash
# 一键停止运维一体化平台 Demo：后端 uvicorn(8080) + 前端 Vite(5173)
# 用法：在项目根目录执行  ./stop.sh
set -o pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HOST="127.0.0.1"
BACKEND_PORT="${BACKEND_PORT:-8080}"
FRONTEND_PORT="${FRONTEND_PORT:-5173}"
RUNTIME_DIR="$ROOT/tmp/demo-runtime"
PID_FILES=("$RUNTIME_DIR/backend.pid" "$RUNTIME_DIR/frontend.pid")

echo "== 运维一体化平台 Demo 停止 =="

# 仅停止本项目目录内运行的进程，避免误杀占用同端口的其他服务
is_demo_pid() {
  local pid="$1" cwd_line
  cwd_line="$(lsof -a -p "$pid" -d cwd -Fn 2>/dev/null | grep '^n' | head -n 1)"
  case "$cwd_line" in
    "n$ROOT"|"n$ROOT/"*) return 0 ;;
    *) return 1 ;;
  esac
}

collect_pids() {
  local f pid port
  for f in "${PID_FILES[@]}"; do
    [ -f "$f" ] || continue
    pid="$(cat "$f" 2>/dev/null)"
    case "$pid" in
      ''|*[!0-9]*) continue ;;
    esac
    if kill -0 "$pid" 2>/dev/null && is_demo_pid "$pid"; then
      echo "$pid"
    fi
  done
  for port in "$BACKEND_PORT" "$FRONTEND_PORT"; do
    pid="$(lsof -nP -iTCP:"$port" -sTCP:LISTEN -t 2>/dev/null | head -n 1)"
    case "$pid" in
      ''|*[!0-9]*) continue ;;
    esac
    if kill -0 "$pid" 2>/dev/null && is_demo_pid "$pid"; then
      echo "$pid"
    fi
  done
}

PIDS="$(collect_pids | sort -un | tr '\n' ' ')"
if [ -z "$(echo "$PIDS" | tr -d ' ')" ]; then
  echo "[SKIP] 未发现正在运行的 Demo 进程"
else
  echo "[STOP] 停止进程: $PIDS"
  for pid in $PIDS; do
    kill -TERM "$pid" 2>/dev/null || true
  done

  # 等待优雅退出，最多约 6 秒
  REMAINING=""
  for i in $(seq 1 20); do
    REMAINING=""
    for pid in $PIDS; do
      if kill -0 "$pid" 2>/dev/null; then
        REMAINING="$REMAINING $pid"
      fi
    done
    [ -z "$(echo "$REMAINING" | tr -d ' ')" ] && break
    sleep 0.3
  done
  if [ -n "$(echo "$REMAINING" | tr -d ' ')" ]; then
    echo "[WARN] 强制终止仍未退出的进程:$REMAINING"
    for pid in $REMAINING; do
      kill -KILL "$pid" 2>/dev/null || true
    done
  fi
fi

# 清空 PID 记录（不删除文件，兼容禁止删除临时文件的沙箱）
for f in "${PID_FILES[@]}"; do
  if [ -f "$f" ]; then
    : > "$f"
  fi
done

# 复核端口
LEFT=""
for port in "$BACKEND_PORT" "$FRONTEND_PORT"; do
  pid="$(lsof -nP -iTCP:"$port" -sTCP:LISTEN -t 2>/dev/null | head -n 1)"
  case "$pid" in
    ''|*[!0-9]*) ;;
    *) if is_demo_pid "$pid"; then LEFT="$LEFT $port(PID $pid)"; fi ;;
  esac
done

if [ -n "$(echo "$LEFT" | tr -d ' ')" ]; then
  echo "[ERROR] 以下端口仍被 Demo 进程占用:$LEFT"
  exit 1
fi

echo "[OK] 后端与前端已停止，端口 $BACKEND_PORT / $FRONTEND_PORT 已释放"
echo "  重新启动: ./start.sh"
