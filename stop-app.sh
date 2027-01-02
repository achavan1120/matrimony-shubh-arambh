#!/usr/bin/env bash
# Stop Matrimonial App - Backend + Frontend
# Run from repo root: ./stop-app.sh

set -euo pipefail

BACKEND_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

is_windows() {
  case "$(uname -s 2>/dev/null || echo "")" in
    MINGW*|MSYS*|CYGWIN*) return 0 ;;
    *) return 1 ;;
  esac
}

kill_pid_tree() {
  local pid="$1"
  local label="$2"
  [ -n "$pid" ] || return 0
  if is_windows; then
    if taskkill.exe //PID "$pid" //T //F >/dev/null 2>&1; then
      echo "Stopped $label (pid $pid)."
    fi
  else
    if kill -0 "$pid" 2>/dev/null; then
      pkill -P "$pid" 2>/dev/null || true
      kill "$pid" 2>/dev/null || true
      sleep 1
      if kill -0 "$pid" 2>/dev/null; then
        pkill -9 -P "$pid" 2>/dev/null || true
        kill -9 "$pid" 2>/dev/null || true
      fi
      echo "Stopped $label (pid $pid)."
    fi
  fi
}

kill_port() {
  local port="$1"
  local label="$2"
  if is_windows; then
    local pids
    pids="$(netstat.exe -ano 2>/dev/null | awk -v p=":$port" '$2 ~ p"$" && $4 == "LISTENING" { print $5 }' | tr -d '\r' | sort -u)"
    if [ -n "$pids" ]; then
      for p in $pids; do
        if [ "$p" != "0" ] && taskkill.exe //PID "$p" //T //F >/dev/null 2>&1; then
          echo "Stopped $label on port $port (pid $p)."
        fi
      done
    fi
  else
    if command -v lsof >/dev/null 2>&1; then
      local pids
      pids="$(lsof -ti :"$port" -sTCP:LISTEN 2>/dev/null || true)"
      if [ -n "$pids" ]; then
        echo "$pids" | xargs kill -9 2>/dev/null || true
        echo "Stopped $label on port $port."
      fi
    elif command -v fuser >/dev/null 2>&1; then
      fuser -k "${port}/tcp" 2>/dev/null && echo "Stopped $label on port $port." || true
    fi
  fi
}

echo "==> Stopping backend..."
if [ -f "$BACKEND_DIR/backend.pid" ]; then
  PID="$(tr -d '[:space:]' < "$BACKEND_DIR/backend.pid")"
  kill_pid_tree "$PID" "backend"
  rm -f "$BACKEND_DIR/backend.pid"
fi
if ! is_windows; then
  pkill -f "spring-boot:run" 2>/dev/null || true
  pkill -f "MatrimonialAppApplication" 2>/dev/null || true
fi
kill_port "${SERVER_PORT:-8080}" "backend"
kill_port "8444" "backend-ssl"

echo "==> Stopping frontend..."
if [ -f "$BACKEND_DIR/rn_app/frontend.pid" ]; then
  PID="$(tr -d '[:space:]' < "$BACKEND_DIR/rn_app/frontend.pid")"
  kill_pid_tree "$PID" "frontend"
  rm -f "$BACKEND_DIR/rn_app/frontend.pid"
fi
if ! is_windows; then
  pkill -f "expo/bin/cli" 2>/dev/null || true
  pkill -f "metro" 2>/dev/null || true
fi
kill_port "19006" "frontend"

echo "Stopped backend and frontend processes."
