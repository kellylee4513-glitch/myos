#!/usr/bin/env bash
# GitHub Pages 용 정적 빌드 → v2/out-pages/
# 서버 전용 경로(app/api, app/auth, 결제 승인 페이지)는 빼고, 서버 기능은 Supabase Edge Function 주소를 쓴다.
set -euo pipefail
cd "$(dirname "$0")/.."
BASE_PATH="${NEXT_PUBLIC_BASE_PATH:-/myos}"
API_BASE="${NEXT_PUBLIC_API_BASE:-https://iamtsstikiorzyyuvzfd.supabase.co/functions/v1}"  # 앱 코드가 /api/... 를 붙인다
TMP="$PWD/.pages-build"; rm -rf "$TMP"; mkdir -p "$TMP"  # v2 안에 둬야 node_modules·lockfile 을 그대로 쓴다
tar --exclude=./node_modules --exclude=./.next --exclude=./out --exclude=./out-pages --exclude=./test-results --exclude=./.pages-build --exclude=./package-lock.json --exclude=./edge -cf - . | tar -xf - -C "$TMP"
rm -rf "$TMP/app/api" "$TMP/app/auth"
for p in success fail; do cp edge/pages-stubs/result-page.tsx "$TMP/app/pricing/$p/page.tsx"; done
sed -i "/export const dynamic = 'force-dynamic';/d" "$TMP/app/(main)/settings/page.tsx"
( cd "$TMP" && GH_PAGES=1 NEXT_PUBLIC_BASE_PATH="$BASE_PATH" NEXT_PUBLIC_API_BASE="$API_BASE" npx next build )
rm -rf out-pages && cp -r "$TMP/out" out-pages && rm -rf "$TMP"
# 시안 그대로 쓴 /assets·/apps·/results·/icons 경로에 basePath 붙이기
find out-pages -type f \( -name '*.html' -o -name '*.js' -o -name '*.css' -o -name '*.txt' -o -name '*.webmanifest' \) -print0 |
  xargs -0 sed -i -E "s#([\"'(=])/(assets|apps|results|icons)/#\1${BASE_PATH}/\2/#g; s#\"start_url\":\"/\"#\"start_url\":\"${BASE_PATH}/\"#; s#\"scope\":\"/\"#\"scope\":\"${BASE_PATH}/\"#"
touch out-pages/.nojekyll
cp out-pages/404.html out-pages/404.html 2>/dev/null || true
echo "out-pages 준비됨 (basePath ${BASE_PATH})"
