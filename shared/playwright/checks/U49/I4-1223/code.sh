#!/usr/bin/env bash
# code.sh <dir> <app>: copies the app's checkout of main, 3.5, 3.4 and 3.3 into <dir>/<line>/<app> for check.js (CODE=<dir>).
# Each copy is made under that line's shared lock and given back at once, so check.js itself holds no lock while it upgrades.
set -euo pipefail
dir=$(realpath -m "$1"); app=$2
repo=$(cd "$(dirname "$0")/../../../../.." && pwd)
for line in stable-3_3_0 stable-3_4_0 stable-3_5_0 main; do
  from=$repo/checkouts/$app; [ "$line" = main ] || from=$repo/checkouts/$line/$app
  mkdir -p "$dir/$line/$app"
  PKP_E2E_LINE=$([ "$line" = main ] || echo "$line") "$repo/bin/app-lock.sh" shared "$app" -- \
    rsync -a --delete --exclude=node_modules --exclude=.git --exclude='/cache/*' --exclude='/config.*test*' --exclude='/public-*' "$from/" "$dir/$line/$app/" </dev/null
  mkdir -p "$dir/$line/$app/cache/t_cache" "$dir/$line/$app/cache/t_compile" "$dir/$line/$app/cache/_db"
done
