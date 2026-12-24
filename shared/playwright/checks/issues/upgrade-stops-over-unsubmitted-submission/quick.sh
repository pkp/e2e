#!/usr/bin/env bash
# Puts PKP's QuickSubmit plugin (https://github.com/pkp/quickSubmit), which OJS does not ship, into the OJS checkout of the
# line (PKP_E2E_LINE), runs the command given, and takes the plugin out again: for walk.js here, MODE=quick.
#   PKP_E2E_LINE=stable-3_5_0 bin/app-lock.sh exclusive ojs -- <this file> <clone of pkp/quickSubmit> <command…>
set -euo pipefail
clone=$(cd "$1" && pwd); shift
root=$(cd "$(dirname "$0")/../../../../.." && pwd)
line=${PKP_E2E_LINE:?names the line, e.g. stable-3_5_0}
dir=$root/checkouts/$line/ojs/plugins/importexport/quickSubmit
[ -e "$dir" ] && { echo "quick.sh: $dir is already there" >&2; exit 2; }
trap 'rm -rf "$dir"' EXIT
mkdir "$dir"
git -C "$clone" archive "origin/$line" | tar -x -C "$dir"
echo "quick.sh: quickSubmit $(git -C "$clone" log -1 --format='%h %cs' "origin/$line")"
cd "$root"
"$@"
