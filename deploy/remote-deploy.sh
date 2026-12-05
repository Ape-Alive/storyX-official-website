#!/usr/bin/env bash
set -euo pipefail

DEPLOY_PATH="${DEPLOY_PATH:-/opt/storyx-official-website}"
RELEASE_DIR="${DEPLOY_PATH}/release"
DIST_DIR="${DEPLOY_PATH}/dist"

echo "==> Deploy path: ${DEPLOY_PATH}"
echo "==> Running as: $(whoami)"

if [[ ! -d "${RELEASE_DIR}/dist" ]]; then
  echo "Release package incomplete under ${RELEASE_DIR}/dist"
  exit 1
fi

mkdir -p "${DIST_DIR}"

if [[ ! -w "${DIST_DIR}" ]]; then
  echo "ERROR: ${DIST_DIR} is not writable by $(whoami)."
  echo "On server as root run:"
  echo "  chown -R deploy:deploy ${DEPLOY_PATH}"
  exit 1
fi

# -a 会尝试改 owner/group；deploy 用户通常无权限，改为不保留属主
RSYNC_OPTS=(-a --no-owner --no-group --delete)

echo "==> Sync static files to ${DIST_DIR}"
rsync "${RSYNC_OPTS[@]}" "${RELEASE_DIR}/dist/" "${DIST_DIR}/"

# 提醒：首页视频依赖 nginx /media-story/ 反代；未配置时线上只能看到首帧
if command -v curl >/dev/null 2>&1; then
  CT="$(curl -sI -m 8 "http://127.0.0.1/media-story/huihuoai-one.mp4" 2>/dev/null | tr -d '\r' | awk -F': ' 'tolower($1)=="content-type"{print tolower($2); exit}')"
  if [[ -n "${CT}" && "${CT}" != video/* && "${CT}" != *octet-stream* ]]; then
    echo "WARNING: /media-story/ 未返回 video/*（当前 Content-Type: ${CT}）"
    echo "         请把 deploy/nginx.storyx-official.conf.example 中的 location /media-story/ 配进站点 nginx 并 reload"
    echo "         若前面还有 Cloudflare，配置后请 Purge 缓存路径 /media-story/*"
  fi
fi

echo "==> Deploy finished"
