#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
base="$HOME/Library/Application Support/DoocsMD"
runtime="$base/runtime"
if [[ ! -x "$runtime/editor" ]]; then echo '请先运行 personal/scripts/install。' >&2; exit 1; fi
clean() {
  if [[ "$(git branch --show-current)" != personal || -n "$(git status --porcelain)" ]]; then
    echo '请先切换到 personal 并保存所有未提交的工作。' >&2
    exit 1
  fi
}
clean
start="$(git rev-parse HEAD)"
case "${1:-}" in
  '') git fetch --no-tags upstream main ;;
  --local) ;;
  *) echo "Usage: $0 [--local]" >&2; exit 1 ;;
esac
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
candidate="$work/source"
git clone -q --local --branch personal . "$candidate"
if [[ "${1:-}" != --local ]]; then
  upstream="$(git rev-parse upstream/main)"
  git merge-base --is-ancestor main "$upstream" || { echo 'main 无法快进，请检查分叉。' >&2; exit 1; }
  git -C "$candidate" fetch -q "$PWD" refs/remotes/upstream/main
  git -C "$candidate" merge --no-edit "$upstream" || { echo '临时合并失败，请在独立分支解决冲突。' >&2; exit 1; }
fi
commit="$(git -C "$candidate" rev-parse HEAD)"
log="$base/logs/build-$(date +%Y%m%d-%H%M%S).log"
echo "正在构建 ${commit}，日志位于 $log"
personal/scripts/build "$candidate" 2>&1 | tee "$log"
next="$("$runtime/node" "$runtime/release.mjs" stage "$candidate/apps/web/dist" "$commit")"
clean
test "$(git rev-parse HEAD)" = "$start"
if [[ "${1:-}" != --local ]]; then
  git fetch --no-tags "$candidate" refs/heads/personal
  test "$(git rev-parse FETCH_HEAD)" = "$commit"
  git fetch --no-tags . "$upstream:refs/heads/main"
  git merge --ff-only "$commit"
fi
"$runtime/node" "$runtime/release.mjs" activate "$next"
