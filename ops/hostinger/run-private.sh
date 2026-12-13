#!/usr/bin/env bash
# Private rehearsal only. Run from the prebuilt, administrator-owned Hostinger lab.
set -euo pipefail
umask 077
base=/srv/imad-lab-228
[[ $EUID == 0 && $(hostname) == srv2245841 && $(pwd -P) == "$base" ]]
exec 9< "$base"
flock -n 9
for f in . compile hosts acceptance.py private_pilot.py reconcile.py registry.sql; do
  [[ ! -L "$f" && $(stat -c %u "$f") == 0 && -z $(find "$f" -maxdepth 0 -perm /022 -print) ]]
done
test -f compile/apps/web/.next/BUILD_ID
test -f compile/backend/dist/operator/server.js
job="im228-check-$$"
accounts=()
dir=""
cleanup() {
  systemctl stop "$job.service" 2>/dev/null || true
  if [[ -n "$dir" && "$dir" =~ ^run[0-9]+$ && -d "$dir" && ! -L "$dir" ]]; then
    # Only this invocation's disposable test cluster, keys and private logs.
    python3 -c 'import shutil,sys; shutil.rmtree(sys.argv[1])' "$dir"
  fi
  for service in "${accounts[@]}"; do systemctl stop "$service" || true; done
}
trap cleanup EXIT
trap 'exit 130' HUP INT TERM
for role in db ops shop gate; do
  if id "im228$role" >/dev/null 2>&1; then echo 'Test account conflict'; exit 1; fi
  unit="$job-$role"
  systemd-run --quiet --unit="$unit" -p DynamicUser=yes -p User="im228$role" \
    -p PrivateNetwork=yes -p RuntimeMaxSec=420 /usr/bin/sleep 420
  accounts+=("$unit.service")
  for i in {1..40}; do
    if id "im228$role" >/dev/null 2>&1; then break; fi
    sleep .1
  done
  id "im228$role" >/dev/null
done
mkdir -m711 "run$$"
dir="run$$"
systemd-run --pipe --wait --collect --unit="$job" \
  -p PrivateNetwork=yes -p NoNewPrivileges=yes -p PrivateTmp=yes -p PrivateDevices=yes \
  -p ProtectSystem=strict -p ProtectHome=yes -p ProtectControlGroups=yes -p ProtectKernelTunables=yes \
  -p "InaccessiblePaths=-/srv/imadmode -/srv/imad-operator -/srv/imad-demo -/etc/imadmode -/etc/imad-demo -/etc/imad-operator -/etc/letsencrypt -/var/lib/postgresql -/run/postgresql -/run/docker.sock -/srv/mailu" \
  -p MemoryMax=4G -p CPUQuota=140% -p Nice=15 -p TasksMax=512 \
  -p RuntimeMaxSec=300 -p TimeoutStopSec=15 -p BindReadOnlyPaths="$base/hosts:/etc/hosts" \
  -p WorkingDirectory="$base/$dir" -p ReadWritePaths="$base/$dir" \
  /usr/bin/python3 -Bu "$base/acceptance.py"
