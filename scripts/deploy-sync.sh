#!/usr/bin/env bash
set -euo pipefail

# Independent Frontend + Backend Build, Test, Passenger Restart & GitHub Sync for SmartAgri Analyze (Hssn3/agri313)
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"

COMMIT_MSG="${1:-Deploy SmartAgri Analyze update}"

export GOMAXPROCS="${GOMAXPROCS:-1}"
export UV_THREADPOOL_SIZE="${UV_THREADPOOL_SIZE:-1}"
export RAYON_NUM_THREADS="${RAYON_NUM_THREADS:-1}"

echo "[agri313] 1/4 Building independent Frontend (dist/) & Backend (dist-server/)..."
npm run build
npm run server:build

echo "[agri313] 2/4 Running automated engine & API tests..."
BASE_PATH="" npm run test:all

echo "[agri313] 3/4 Restarting CloudLinux Passenger..."
mkdir -p tmp
date -u +"restarted %Y-%m-%dT%H:%M:%SZ" > tmp/restart.txt

echo "[agri313] 4/4 Syncing latest changes to GitHub (Hssn3/agri313)..."
if [ -n "$(git status --porcelain)" ]; then
  git add -A
  git commit -m "$COMMIT_MSG"
fi
git push origin main

echo "[agri313] Done! Live on /agri and synced with GitHub."
