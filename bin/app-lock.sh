#!/usr/bin/env bash
# bin/app-lock.sh <shared|exclusive> <apps, comma separated> -- <command…>
# Holds one lock per named app checkout of this slot for as long as the command runs;
# the lock goes when the command exits, however it exits.
#   shared     a walk or drive that changes no code (any number at once)
#   exclusive  a fix trial: try-fix apply … walks … revert, as ONE command
# Each app has a gate of its own: a caller takes the gates of its apps (always in the order
# ojs, omp, ops), then its locks, then lets the gates go. So a waiting fix trial is not
# overtaken by walks on the same app that ask after it (first come, first served per app),
# and a walk on an app nobody waits for is not held behind another app's queue.
#   bin/app-lock.sh status [apps]   who holds each app and who waits, and since when
set -euo pipefail
mode=${1:-}; apps=${2:-}; shift 2 || true
root=$(cd "$(dirname "$0")/.." && pwd)
# Each line's checkouts have locks of their own (PKP_E2E_LINE, as the harness reads it), so a
# stable-line walk never queues behind a fix trial on the main checkouts.
dir=${APPLOCK_DIR:-$root/.reports/locks}
case "${PKP_E2E_LINE:-main}" in main|"") ;; *) dir=$dir/$PKP_E2E_LINE;; esac
mkdir -p "$dir"
# queue <apps> [own waiting file]: who holds each app and who waits ahead, each with its minutes,
# exclusive and shared holders alike ($a.holder, $a.shared.<pid>, $a.waiting.<pid>), so a queue
# reads as a queue and not as a hang; sets busy to the number of them this caller waits for
# (shared holders hold back only an exclusive caller).
busy=0
queue() {
  local a f pid rest mins kind mtime
  busy=0; shown=0
  for a in ojs omp ops; do
    case ",$1," in *",$a,"*)
      for f in "$dir/$a.holder" "$dir/$a".shared.* "$dir/$a".waiting.*; do
        # The pid leads the line; a killed caller leaves its file, which kill -0 skips,
        # and a file its caller removed after the glob read is skipped too.
        [ -s "$f" ] && read -r pid rest 2>/dev/null < "$f" && kill -0 "$pid" 2>/dev/null || continue
        mtime=$(stat -c %Y "$f" 2>/dev/null) || continue
        kind=held
        case "$f" in *.shared.*) [ "$mode" = exclusive ] || busy=$((busy - 1));; esac
        case "$f" in *.waiting.*)
          kind="queued ahead"
          # Given its own file, only the callers that asked before it.
          if [ -n "${2:-}" ] && { [ "$f" = "$2" ] || [ "$f" -nt "$2" ]; }; then continue; fi;;
        esac
        mins=$(( ($(date +%s) - mtime) / 60 ))
        echo "[applock] $a $kind ($mins min): $rest" >&2; busy=$((busy + 1)); shown=$((shown + 1))
      done;;
    esac
  done
}
if [ "$mode" = status ]; then queue "${apps:-ojs,omp,ops}"; [ "$shown" -gt 0 ] || echo "[applock] free" >&2; exit 0; fi
# A space-separated app list ("exclusive ojs omp -- …") would run "omp" as the command: refuse it.
case "$mode" in shared|exclusive) ;; *) echo "usage: bin/app-lock.sh <shared|exclusive> <apps, comma separated> -- <command…> | status [apps]" >&2; exit 2;; esac
[ "${1:-}" = "--" ] || { echo "app-lock: expected -- after the comma-separated apps, got '${1:-}' (usage: bin/app-lock.sh <shared|exclusive> ojs,omp,ops -- <command…>)" >&2; exit 2; }
shift
flag=-s; [ "$mode" = exclusive ] && flag=-x
echo "[applock] $mode $apps: asked $(date +%T)" >&2
queue "$apps"
# A caller killed while it waits (a shell timeout, a background task's time limit) loses its place.
[ "$busy" -eq 0 ] || echo "[applock] $busy ahead: on a busy slot the wait can pass 30 min, so run this with the Bash tool's run_in_background and a 7200000 timeout, never under a shorter limit" >&2
case "$busy,$apps" in 0,*) ;; *,*,*) echo "[applock] names several apps: until the last is free it holds back every later caller of the others, so give each app a call of its own unless one command needs them together" >&2;; esac
waiting=()
for a in ojs omp ops; do
  case ",$apps," in *",$a,"*)
    wf="$dir/$a.waiting.$$"; echo "$$ $mode since $(date +%T) by ${PROBE_AGENT:-pid $$}: ${*:1:4}" > "$wf"; waiting+=("$wf");;
  esac
done
unwait() { [ ${#waiting[@]} -gt 0 ] && rm -f "${waiting[@]}"; waiting=(); }
# Every 5 minutes of waiting the queue ahead is told again; the reporter ends with this script.
reporter=
if [ "$busy" -gt 0 ]; then
  # (stdout and the sleep's stderr away from the caller's pipes: a sleep left over must not hold them open)
  ( asked=$(date +%s); while sleep 300 2>/dev/null && kill -0 $$ 2>/dev/null; do
      echo "[applock] $mode $apps: still waiting ($(( ($(date +%s) - asked) / 60 )) min)" >&2; queue "$apps" "${waiting[0]}"
    done ) >/dev/null & reporter=$!
fi
unreport() { if [ -n "$reporter" ]; then kill "$reporter" 2>/dev/null || true; fi; reporter=; }
# Each wait runs in the background so a signal reaches this script while it waits, and the
# trap ends the waiting flock with it: a killed caller leaves no flock queued on a gate.
waiter=
trap '[ -n "$waiter" ] && kill "$waiter" 2>/dev/null; unreport; unwait; exit 143' TERM INT HUP
take() { flock "$@" & waiter=$!; wait "$waiter"; waiter=; }
# A job of bin/par.sh does not count toward its cap while it waits here (a non-empty slot file).
parwait() { if [ -n "${PAR_SLOT:-}" ] && [ -e "$PAR_SLOT" ]; then printf %s "$1" >"$PAR_SLOT"; fi; }
parwait wait
gates=(); fds=()
for a in ojs omp ops; do
  case ",$apps," in *",$a,"*) exec {g}>>"$dir/$a.gate"; take -x "$g"; gates+=("$g");; esac
done
for a in ojs omp ops; do
  case ",$apps," in *",$a,"*) exec {fd}>>"$dir/$a.lock"; take $flag "$fd"; fds+=("$fd");; esac
done
for g in "${gates[@]}"; do flock -u "$g"; eval "exec $g>&-"; done
trap - TERM INT HUP
unreport; unwait; parwait ''
echo "[applock] $mode $apps: holds $(date +%T)" >&2
held=()
for a in ojs omp ops; do
  case ",$apps," in *",$a,"*)
    hf="$dir/$a.holder"; [ "$mode" = exclusive ] || hf="$dir/$a.shared.$$"
    echo "$$ $mode since $(date +%T) by ${PROBE_AGENT:-pid $$}: ${*:1:4}" > "$hf"; held+=("$hf");;
  esac
done
# The command runs without the lock descriptors, so a server it starts cannot keep a lock.
# It runs in the background so a signal reaches this script meanwhile: a killed caller ends
# the command with everything it started, and only then lets the lock go.
killtree() { local c; for c in $(pgrep -P "$1"); do killtree "$c"; done; kill -TERM "$1" 2>/dev/null || true; }
( for fd in "${fds[@]}"; do eval "exec $fd>&-"; done; exec "$@" ) <&0 & cmd=$!
ended=
trap 'ended=143; killtree "$cmd"' TERM INT HUP
wait "$cmd" && rc=0 || rc=$?
while kill -0 "$cmd" 2>/dev/null; do wait "$cmd" && rc=0 || rc=$?; done
[ -z "$ended" ] || rc=$ended
# A trial whose revert did not run (a trap started from another folder) would leave every fleet on patched code.
if [ "$mode" = exclusive ] && ! (cd "$root" && node bin/try-fix.js status ${apps//,/ }) >&2; then
  echo "[applock] a fix is still applied to $apps: revert it now, from $root, under the exclusive lock" >&2
  [ "$rc" -ne 0 ] || rc=1
fi
for h in "${held[@]}"; do rm -f "$h"; done
exit $rc
