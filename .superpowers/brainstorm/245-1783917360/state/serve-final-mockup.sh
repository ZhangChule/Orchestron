#!/usr/bin/env bash
set -euo pipefail

cd /d/.codex/skills/brainstorming/scripts
exec env \
  BRAINSTORM_DIR=/d/PhD/ARPPL_code/.superpowers/brainstorm/245-1783917360 \
  BRAINSTORM_HOST=127.0.0.1 \
  BRAINSTORM_URL_HOST=localhost \
  BRAINSTORM_OWNER_PID=0 \
  node server.cjs
