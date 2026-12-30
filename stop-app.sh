#!/usr/bin/env bash
# Stop Matrimonial App - Backend + Frontend
# Run from repo root: ./stop-app.sh

set -euo pipefail

BACKEND_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "==> Stopping backend..."
if [ -f "$BACKEND_DIR/backend.pid" ]; then
  PID=$(cat "$BACKEND_DIR/backend.pid")
  if kill -0 "$PID" 2>/dev/null; then
    kill "$PID" 2>/dev/null || true
    echo "Stopped backend (pid $PID)."
  fi
  rm -f "$BACKEND_DIR/backend.pid"
fi
pkill -f "spring-boot:run" 2>/dev/null || true

echo "==> Stopping frontend..."
if [ -f "$BACKEND_DIR/rn_app/frontend.pid" ]; then
  PID=$(cat "$BACKEND_DIR/rn_app/frontend.pid")
  if kill -0 "$PID" 2>/dev/null; then
    kill "$PID" 2>/dev/null || true
    echo "Stopped frontend (pid $PID)."
  fi
  rm -f "$BACKEND_DIR/rn_app/frontend.pid"
fi
pkill -f "expo" 2>/dev/null || true
pkill -f "metro" 2>/dev/null || true

echo "Stopped backend and frontend processes."
