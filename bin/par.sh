#!/usr/bin/env bash
# bin/par.sh <jobs file | -> [name]
# Runs independent commands side by side, one per line of the file, under one cap that every
# caller of this slot shares: a checker's parts, one report's walks on different fleets.
#   PART=menus PROBE_RUN=r1 PROBE_FEATURE=U09 PROBE_AGENT=ccK1 bin/app-lock.sh shared ojs -- node bin/probe.js ojs <script>
# A line starts when fewer than PAR_JOBS (default 6) jobs of the slot run, PAR_MEM MB (default 2000)
# of memory are free and the machine's load is under PAR_LOAD (default 1.5 a core). Give it only jobs that do not write the same
# context or the same record names; one app's probe server answers one request at a time, so more
# than two or three jobs on one app gain little. Each job's output goes to .reports/par/<name>/<n>.log; the
# summary at the end lists every job's exit code and time, and the exit code is 1 when any failed.
# A job that only waits for its app lock (bin/app-lock.sh, which marks it through PAR_SLOT) does not count
# toward PAR_JOBS, so it cannot keep back a job whose lock is free; three times PAR_JOBS may be started in all.
# A bundle of parts hands this script a jobs file; it never writes to .reports/par/.slots itself, which overtakes the queue.
# Empty lines and lines starting with # are skipped. Run it with the Bash tool's run_in_background.
set -uo pipefail
root=$(cd "$(dirname "$0")/.." && pwd); cd "$root"
[ $# -ge 1 ] || { sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'; exit 1; }
name=${2:-$(date +%H%M%S)-$$}
out=.reports/par/$name; slots=.reports/par/.slots
mkdir -p "$out" "$slots"; rm -f "$out"/*.log "$out"/*.rc
cap=${PAR_JOBS:-6}; mem=${PAR_MEM:-2000}; load=${PAR_LOAD:-$(awk -v n="$(nproc)" 'BEGIN{print n*1.5}')}
mapfile -t jobs < <(cat -- "${1/#-/\/dev\/stdin}" | grep -vE '^[[:space:]]*(#|$)')

running() { # live jobs of every par.sh of this slot, "<not waiting for a lock> <all>"; a killed caller's files are dropped
  local f pid n=0 all=0
  for f in "$slots"/*; do
    [ -e "$f" ] || continue
    pid=${f##*/}
    if kill -0 "$pid" 2>/dev/null; then all=$((all + 1)); [ -s "$f" ] || n=$((n + 1)); else rm -f "$f"; fi
  done
  echo "$n $all"
}
free_enough() {
  [ "$2" -lt $((cap * 3)) ] || return 1
  # One free start is always allowed: a machine other slots keep busy must not starve this one.
  [ "$1" -eq 0 ] && return 0
  [ "$1" -lt "$cap" ] || return 1
  [ "$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)" -ge "$mem" ] || return 1
  awk -v l="$load" '{exit !($1 < l)}' /proc/loadavg
}
i=0
for job in "${jobs[@]}"; do
  i=$((i + 1))
  exec 9>"$slots.gate"; flock 9 # one start at a time over the whole slot, so the cap holds
  until free_enough $(running); do sleep 2; done
  (
    exec 9>&-
    start=$(date +%s); export PAR_SLOT=$root/$slots/$BASHPID; : >"$PAR_SLOT"
    bash -c "$job" >"$out/$i.log" 2>&1; rc=$?
    echo "$rc $(($(date +%s) - start))" >"$out/$i.rc"
    rm -f "$slots/$BASHPID"
  ) &
  sleep 1 # the job has made its slot file by now; the new job shows in the load and the memory before the next is weighed
  flock -u 9
done
wait
bad=0
for ((i = 1; i <= ${#jobs[@]}; i++)); do
  read -r rc secs <"$out/$i.rc" || { rc='?'; secs='?'; }
  [ "$rc" = 0 ] || bad=1
  printf 'exit %s  %ss  %s/%s.log  %s\n' "$rc" "$secs" "$out" "$i" "$(cut -c1-140 <<<"${jobs[i - 1]}")"
done
exit $bad
