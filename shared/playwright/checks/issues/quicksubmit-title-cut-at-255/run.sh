#!/usr/bin/env bash
# Puts PKP's QuickSubmit plugin (https://github.com/pkp/quickSubmit) into the OJS checkout of the line
# (PKP_E2E_LINE, default main), runs the command given, and takes the plugin out again.
#   run.sh <clone of pkp/quickSubmit> <command…>
# The branch is the line's: main, or stable-3_5_0. It changes files every install of the checkout
# shares, so on a shared machine it runs under bin/app-lock.sh exclusive ojs -- …
set -euo pipefail
clone=$(cd "$1" && pwd); shift
root=$(cd "$(dirname "$0")/../../../../.." && pwd)
line=${PKP_E2E_LINE:-main}
case "$line" in main) ojs=$root/checkouts/ojs;; *) ojs=$root/checkouts/$line/ojs;; esac
dir=$ojs/plugins/importexport/quickSubmit
[ -e "$dir" ] && { echo "run.sh: $dir is already there" >&2; exit 2; }
trap 'rm -rf "$dir"' EXIT
mkdir "$dir"
git -C "$clone" archive "origin/$line" | tar -x -C "$dir"
echo "run.sh: quickSubmit $(git -C "$clone" log -1 --format='%h %cs' "origin/$line") in $dir"
cd "$root"
"$@"
