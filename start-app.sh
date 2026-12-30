#!/usr/bin/env bash
# Start Matrimonial App - Backend + Frontend
# Run from repo root: ./start-app.sh [--restart]
#
# --restart stops any running backend/frontend first, so the app always
# starts from this checkout instead of reusing a stale instance elsewhere.

set -euo pipefail

BACKEND_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_DIR="$BACKEND_DIR/rn_app"

RESTART=0
for arg in "$@"; do
  case "$arg" in
    --restart|-r) RESTART=1 ;;
    *) echo "Unknown option: $arg" >&2; exit 1 ;;
  esac
done

echo "Repo: $BACKEND_DIR"
echo "Web:  $FRONTEND_DIR"

EXPO_EXTRA_ARGS=""
if [ "$RESTART" = "1" ]; then
  EXPO_EXTRA_ARGS="--clear"
fi

SSL_ENABLED="${SSL_ENABLED:-false}"
if [ "$(printf '%s' "$SSL_ENABLED" | tr '[:upper:]' '[:lower:]')" = "false" ]; then
  BACKEND_SCHEME="http"
  SERVER_PORT="${SERVER_PORT:-8080}"
  CURL_HEALTH_FLAGS="-sf"
else
  BACKEND_SCHEME="https"
  SERVER_PORT="${SERVER_PORT:-8444}"
  CURL_HEALTH_FLAGS="-sfk"
fi
export SSL_ENABLED SERVER_PORT
BACKEND_URL="${BACKEND_SCHEME}://localhost:${SERVER_PORT}"

echo "==> Starting backend (Spring Boot) on ${BACKEND_URL}"

# Detect a JDK (prefer JDK 17, then JAVA_HOME, then common locations)
JAVA_CANDIDATES=()
if [ -n "${MATRIMONIAL_JAVA_HOME:-}" ]; then
  JAVA_CANDIDATES+=("$MATRIMONIAL_JAVA_HOME")
fi
JAVA_CANDIDATES+=(
  "$HOME/.jdks/jdk-17"
  "/usr/lib/jvm/java-17-openjdk"
  "/usr/lib/jvm/java-21-openjdk"
  "/opt/homebrew/opt/openjdk@17"
  "/Library/Java/JavaVirtualMachines/temurin-17.jdk/Contents/Home"
)
if [ -n "${JAVA_HOME:-}" ]; then
  JAVA_CANDIDATES+=("$JAVA_HOME")
fi

select_java_home() {
  local candidate exe major
  for candidate in "${JAVA_CANDIDATES[@]}"; do
    [ -n "$candidate" ] || continue
    if [ -x "$candidate/bin/java.exe" ]; then
      exe="$candidate/bin/java.exe"
    elif [ -x "$candidate/bin/java" ]; then
      exe="$candidate/bin/java"
    else
      continue
    fi
    major="$("$exe" -version 2>&1 | head -n 1 | sed -E 's/.*version "([0-9]+)\..*/\1/')"
    if [ "$major" = "17" ]; then
      printf '%s\n' "$candidate"
      return 0
    fi
  done
  if [ -n "${JAVA_HOME:-}" ] && { [ -x "$JAVA_HOME/bin/java.exe" ] || [ -x "$JAVA_HOME/bin/java" ]; }; then
    printf '%s\n' "$JAVA_HOME"
    return 0
  fi
  return 1
}

if ! JAVA_HOME_VALUE="$(select_java_home)"; then
  echo "ERROR: JDK 17 not found. Install JDK 17 or set MATRIMONIAL_JAVA_HOME." >&2
  exit 1
fi

export JAVA_HOME="$JAVA_HOME_VALUE"
export PATH="$JAVA_HOME/bin:$PATH"

if ! java -version >/dev/null 2>&1; then
  echo "ERROR: unable to run java from $JAVA_HOME." >&2
  exit 1
fi

# Maven: explicit override, local install, then PATH
MAVEN_CMD="${MAVEN_CMD:-}"
if [ -z "$MAVEN_CMD" ]; then
  for candidate in \
    "$HOME/tools/apache-maven-3.9.9/bin/mvn" \
    "$HOME/.m2/wrapper/dists/*/apache-maven-*/bin/mvn" \
    "/usr/share/maven/bin/mvn" \
    "/opt/maven/bin/mvn"; do
    if [ -x "$candidate" ]; then
      MAVEN_CMD="$candidate"
      break
    fi
  done
fi
if [ -z "$MAVEN_CMD" ] && command -v mvn >/dev/null 2>&1; then
  MAVEN_CMD=mvn
fi
if [ -z "$MAVEN_CMD" ] && command -v mvn.cmd >/dev/null 2>&1; then
  MAVEN_CMD=mvn.cmd
fi
if [ -z "$MAVEN_CMD" ]; then
  echo "ERROR: maven (mvn) not found." >&2
  echo "Install Maven 3.9+ or set MAVEN_CMD to your mvn script." >&2
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: node not found on PATH (required for the Expo frontend)." >&2
  exit 1
fi
if ! command -v curl >/dev/null 2>&1; then
  echo "ERROR: curl not found on PATH (required for the health check)." >&2
  exit 1
fi
if ! command -v npm >/dev/null 2>&1 && ! command -v npm.cmd >/dev/null 2>&1; then
  echo "ERROR: npm not found on PATH (required for the Expo frontend)." >&2
  exit 1
fi
if command -v npm >/dev/null 2>&1; then
  NPM_CMD=npm
else
  NPM_CMD=npm.cmd
fi

if [ "$RESTART" = "1" ]; then
  echo "==> Restarting services..."
  bash "$BACKEND_DIR/stop-app.sh" >/dev/null 2>&1 || true
  sleep 1
fi

if curl $CURL_HEALTH_FLAGS --max-time 3 "${BACKEND_URL}/api/public/health" >/dev/null 2>&1; then
  if [ "$RESTART" != "1" ]; then
    echo "NOTE: Backend already running; use --restart to pick up backend changes."
  fi
  echo "Backend already running on ${BACKEND_URL}."
else
  # Start backend in background
  (
    cd "$BACKEND_DIR"
    if [ "${BUILD_CLEAN:-0}" = "1" ]; then
      nohup "$MAVEN_CMD" clean spring-boot:run -Dspring-boot.run.jvmArguments="-Dspring.profiles.active=test"  > backend.log 2>&1 &
    else
      nohup "$MAVEN_CMD" spring-boot:run -Dspring-boot.run.jvmArguments="-Dspring.profiles.active=test"  > backend.log 2>&1 &
    fi
    echo $! > backend.pid
  )

  # Wait for backend to be healthy
  BACKEND_READY=false
  for i in $(seq 1 90); do
    if curl $CURL_HEALTH_FLAGS --max-time 3 "${BACKEND_URL}/api/public/health" >/dev/null 2>&1; then
      BACKEND_READY=true
      break
    fi
    sleep 2
  done

  if [ "$BACKEND_READY" != true ]; then
    echo "ERROR: backend did not become healthy. See $BACKEND_DIR/backend.log" >&2
    tail -n 80 "$BACKEND_DIR/backend.log" >&2 || true
    exit 1
  fi
  echo "Backend is healthy."
fi

FRONTEND_READY=false

start_frontend() {
  if [ "${SKIP_FRONTEND:-0}" = "1" ]; then
    echo "Frontend skipped (SKIP_FRONTEND=1)."
    return 0
  fi

  if curl -sf --max-time 3 http://localhost:19006/ >/dev/null 2>&1; then
    if [ "$RESTART" != "1" ]; then
      echo "WARNING: A frontend is already running on http://localhost:19006 and may be from a different checkout."
      echo "Use './start-app.sh --restart' to restart it, or './stop-app.sh' first."
    fi
    echo "Frontend already running on http://localhost:19006."
    FRONTEND_READY=true
    return 0
  fi

  if [ ! -f "$FRONTEND_DIR/node_modules/@expo/cli/package.json" ]; then
    if [ "${INSTALL_FRONTEND:-0}" != "1" ]; then
      echo "Frontend dependencies are not installed. Backend is available at ${BACKEND_URL}."
      echo "Install them with: cd rn_app && npm install  (or rerun with INSTALL_FRONTEND=1)."
      return 1
    fi
    echo "==> Installing frontend dependencies (one-time, can take a few minutes)..."
    if ! (cd "$FRONTEND_DIR" && "$NPM_CMD" install --prefer-offline --legacy-peer-deps --no-audit --no-fund); then
      echo "WARNING: frontend dependency install failed; backend is still available at ${BACKEND_URL}" >&2
      return 1
    fi
  fi

  echo "==> Starting frontend (Expo Web) on http://localhost:19006"

  (
    cd "$FRONTEND_DIR"
    export CI=1
    nohup node node_modules/expo/bin/cli start --web --port 19006 $EXPO_EXTRA_ARGS > frontend.log 2>&1 &
    echo $! > frontend.pid
  )

  for i in $(seq 1 30); do
    if curl -sf --max-time 3 http://localhost:19006/ >/dev/null 2>&1; then
      FRONTEND_READY=true
      break
    fi
    sleep 2
  done

  if [ "$FRONTEND_READY" = true ]; then
    echo "Frontend is healthy."
  else
    echo "WARNING: frontend did not become healthy. See $FRONTEND_DIR/frontend.log" >&2
    tail -n 40 "$FRONTEND_DIR/frontend.log" >&2 || true
  fi
}

start_frontend

echo ""
if [ "$FRONTEND_READY" = true ]; then
  echo "Services started."
  echo "  Backend : ${BACKEND_URL}  (Swagger: /swagger-ui.html)"
  echo "  Frontend: http://localhost:19006"
else
  echo "Backend is running at ${BACKEND_URL} (Swagger: /swagger-ui.html)"
  echo "Frontend is not running (see messages above)."
fi
echo ""
echo "To stop: ./stop-app.sh"
