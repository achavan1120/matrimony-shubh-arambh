#!/usr/bin/env bash
# EC2 Deployment Script for Matrimonial App (MySQL + Spring Boot + Expo Web)
# Supports: Ubuntu / Debian and Amazon Linux 2023 / 2
# Usage: chmod +x deploy-ec2.sh && ./deploy-ec2.sh

set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP_DIR"

echo "==> App directory: $APP_DIR"

# ------------------------------------------------------------------------------
# 0. Ensure swap exists on low-RAM EC2 instances (e.g. t2.micro / t3.micro)
# ------------------------------------------------------------------------------
if [ "$(swapon --show | wc -l)" -eq 0 ] && [ "$(awk '/MemTotal/ {print $2}' /proc/meminfo)" -lt 2097152 ]; then
  echo "==> Low RAM detected and no swap active; creating 2G swapfile..."
  sudo fallocate -l 2G /swapfile || sudo dd if=/dev/zero of=/swapfile bs=1M count=2048
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  if ! grep -q '/swapfile' /etc/fstab; then
    echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
  fi
fi

# ------------------------------------------------------------------------------
# 1. Install Docker & Docker Compose plugin if not already installed
# ------------------------------------------------------------------------------
install_docker_ubuntu() {
  echo "==> Installing Docker Engine & Compose plugin (Ubuntu/Debian)..."
  sudo apt-get update -y
  sudo apt-get install -y ca-certificates curl gnupg openssl
  sudo install -m 0755 -d /etc/apt/keyrings
  . /etc/os-release
  curl -fsSL "https://download.docker.com/linux/${ID}/gpg" | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg --yes
  sudo chmod a+r /etc/apt/keyrings/docker.gpg
  echo \
    "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/${ID} ${VERSION_CODENAME} stable" \
    | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
  sudo apt-get update -y
  sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
}

install_docker_amazon() {
  echo "==> Installing Docker Engine & Compose plugin (Amazon Linux)..."
  if command -v dnf >/dev/null 2>&1; then
    sudo dnf update -y
    sudo dnf install -y docker openssl curl
  else
    sudo yum update -y
    sudo yum install -y docker openssl curl
  fi
  sudo systemctl enable --now docker
  # Install Docker Compose v2 plugin if missing
  if ! docker compose version >/dev/null 2>&1; then
    COMPOSE_VERSION="v2.29.7"
    ARCH="$(uname -m)"
    sudo mkdir -p /usr/local/lib/docker/cli-plugins
    sudo curl -SL "https://github.com/docker/compose/releases/download/${COMPOSE_VERSION}/docker-compose-linux-${ARCH}" \
      -o /usr/local/lib/docker/cli-plugins/docker-compose
    sudo chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
  fi
}

if ! command -v docker >/dev/null 2>&1; then
  if [ -f /etc/os-release ]; then
    . /etc/os-release
    case "${ID:-}" in
      ubuntu|debian)
        install_docker_ubuntu
        ;;
      amzn|rhel|centos|rocky|almalinux)
        install_docker_amazon
        ;;
      *)
        echo "ERROR: Unsupported OS '${ID:-unknown}'. Install Docker manually and re-run."
        exit 1
        ;;
    esac
  else
    echo "ERROR: Cannot detect OS (/etc/os-release missing). Install Docker manually."
    exit 1
  fi
fi

# Ensure Docker daemon is running
sudo systemctl enable --now docker

# Allow current user to run docker without sudo (takes effect on next login)
if ! groups "$USER" | grep -q '\bdocker\b'; then
  sudo usermod -aG docker "$USER" || true
  echo "==> Added $USER to 'docker' group (will apply after next SSH login)."
fi

# Choose docker command (use sudo if current session doesn't have socket access yet)
DOCKER="docker"
if ! docker info >/dev/null 2>&1; then
  DOCKER="sudo docker"
fi

echo "==> Docker version: $($DOCKER --version)"
echo "==> Compose version: $($DOCKER compose version)"

# ------------------------------------------------------------------------------
# 2. Ensure .env file exists with EC2 public IP / generated secrets
# ------------------------------------------------------------------------------
detect_public_ip() {
  # Try EC2 IMDSv2 first, then fall back to public IP echo
  local token
  token="$(curl -sf -m 2 -X PUT "http://169.254.169.254/latest/api/token" \
    -H "X-aws-ec2-metadata-token-ttl-seconds: 60" || true)"
  if [ -n "$token" ]; then
    curl -sf -m 2 -H "X-aws-ec2-metadata-token: $token" \
      "http://169.254.169.254/latest/meta-data/public-ipv4" && return 0
  fi
  curl -sf -m 3 https://checkip.amazonaws.com || echo "localhost"
}

if [ ! -f .env ]; then
  PUBLIC_IP="$(detect_public_ip | tr -d '[:space:]')"
  echo "==> Creating .env from .env.ec2.example (detected host: ${PUBLIC_IP})..."
  if [ -f .env.ec2.example ]; then
    cp .env.ec2.example .env
  else
    touch .env
  fi
  JWT_VAL="$(openssl rand -base64 48 | tr -d '\n')"
  DB_PASS="$(openssl rand -hex 12)"
  ROOT_PASS="$(openssl rand -hex 12)"

  sed -i "s|<EC2_PUBLIC_IP_OR_DOMAIN>|${PUBLIC_IP}|g" .env
  sed -i "s|replace-with-strong-base64-secret|${JWT_VAL}|g" .env
  sed -i "s|change-this-db-password|${DB_PASS}|g" .env
  sed -i "s|change-this-root-password|${ROOT_PASS}|g" .env
  echo "==> Generated .env with random DB & JWT secrets. Review it anytime with: nano .env"
fi

# ------------------------------------------------------------------------------
# 3. Validate compose config & deploy containers
# ------------------------------------------------------------------------------
echo "==> Validating docker-compose.yml..."
$DOCKER compose config -q

echo "==> Building and starting services (db, backend, frontend)..."
$DOCKER compose up -d --build --remove-orphans

# ------------------------------------------------------------------------------
# 4. Wait for backend health check
# ------------------------------------------------------------------------------
echo "==> Waiting for backend health endpoint..."
for i in $(seq 1 30); do
  if curl -sf http://localhost:8080/api/public/health >/dev/null 2>&1; then
    echo "==> Backend is healthy!"
    break
  fi
  if [ "$i" -eq 30 ]; then
    echo "WARNING: Backend health check did not pass in time. Check logs with: $DOCKER compose logs -f backend"
  fi
  sleep 3
done

# ------------------------------------------------------------------------------
# 5. Summary
# ------------------------------------------------------------------------------
set -a
# shellcheck disable=SC1091
source .env
set +a

echo ""
echo "=============================================================="
echo " Deployment Complete!"
echo "--------------------------------------------------------------"
$DOCKER compose ps
echo "--------------------------------------------------------------"
echo " Frontend : ${EXPO_PUBLIC_API_BASE_URL/:8080/:${FRONTEND_PORT:-19006}}"
echo " Backend  : ${EXPO_PUBLIC_API_BASE_URL}"
echo " Swagger  : ${EXPO_PUBLIC_API_BASE_URL}/swagger-ui.html"
echo ""
echo " Make sure EC2 Security Group allows inbound TCP:"
echo "   - ${FRONTEND_PORT:-19006} (Frontend Web)"
echo "   - ${BACKEND_PORT:-8080} (Backend API)"
echo "   - Do NOT open port 3306 publicly (bound to 127.0.0.1 only)."
echo ""
echo " Useful commands:"
echo "   Logs    : $DOCKER compose logs -f"
echo "   Restart : $DOCKER compose restart"
echo "   Stop    : $DOCKER compose down"
echo "=============================================================="
