#!/system/bin/sh
# Dynamic Helio X20 (MT6797 tri-cluster) performance, LMK/RAM, 0.35x animation & oom_score_adj tuner.
SELF=$(readlink -f "$0"); . "${SELF%/*}/common.sh"
need_root "$@"

kset() {
  [ -f "$1" ] || { skip "$1 yok"; return; }
  grep -q "^$1 " "$STATE/kernel" 2>/dev/null || echo "$1 $(cat "$1")" >> "$STATE/kernel"
  echo "$2" > "$1" 2>/dev/null; [ "$(cat "$1")" = "$2" ] && ok "$1 = $2" || warn "$1 değişmedi"
}

kset ${TAPE_SWAPPINESS:-/proc/sys/vm/swappiness} 20

# Tune LMK cached thresholds conservatively so Tape + YouTube Music / Metrolist + Maps stay resident
MF=${TAPE_MINFREE:-/sys/module/lowmemorykiller/parameters/minfree}
if [ -r "$MF" ]; then
  IFS=, read -r a b c d e f rest < "$MF"
  if [ -n "$f" ] && [ -z "$rest" ]; then
    [ "$e" -gt 34816 ] && e=34816
    [ "$f" -gt 44032 ] && f=44032
    kset "$MF" "$a,$b,$c,$d,$e,$f"
  fi
fi

# Dynamically detect highest-frequency CPU cores (Helio X20 Cortex-A72 big cluster + A53 mid cluster)
ALL_CPUS=""
FAST_MASK=0
for cpu_dir in /sys/devices/system/cpu/cpu[0-9]*; do
  idx=${cpu_dir##*/cpu}
  case "$idx" in ''|*[!0-9]*) continue ;; esac
  [ -e "$cpu_dir/online" ] && echo 1 > "$cpu_dir/online" 2>/dev/null
  ALL_CPUS="${ALL_CPUS:+$ALL_CPUS,}$idx"
  maxf=$(cat "$cpu_dir/cpufreq/cpuinfo_max_freq" 2>/dev/null)
  if [ -n "$maxf" ] && [ "$maxf" -ge 1800000 ] 2>/dev/null; then
    FAST_MASK=$((FAST_MASK | (1 << idx)))
  fi
done

# Ensure top-app cpuset can schedule across all online clusters including Cortex-A72 big cores
if [ -w /dev/cpuset/top-app/cpus ] && [ -n "$ALL_CPUS" ]; then
  total_idx=$(echo "$ALL_CPUS" | sed 's/^.*,//')
  kset /dev/cpuset/top-app/cpus "0-$total_idx"
fi

# Pin Tape UI & protect Tape + active music player from LMK background kills
HEX_MASK=""
[ "$FAST_MASK" -gt 0 ] && HEX_MASK=$(printf '%x' "$FAST_MASK")
for p in $(pidof $PKG); do
  echo -400 > "/proc/$p/oom_score_adj" 2>/dev/null && ok "Teyp LMK koruması aktif (PID $p, oom=-400)"
  if [ -n "$HEX_MASK" ] && command -v taskset >/dev/null 2>&1; then
    taskset -ap "$HEX_MASK" "$p" >/dev/null 2>&1 && ok "Teyp yüksek performans çekirdeklerine bağlandı (mask=0x$HEX_MASK)"
  fi
done
for mp in $(pidof $YTM) $(pidof $METROLIST); do
  echo -200 > "/proc/$mp/oom_score_adj" 2>/dev/null
done

[ "$1" = --boot ] && exit 0

for k in window_animation_scale transition_animation_scale animator_duration_scale; do
  put_setting global "$k" 0.35
done
ok "animasyon ölçekleri 0.35x akıcı kipe alındı"
put_setting global always_finish_activities 0
dumpsys deviceidle whitelist +$PKG >/dev/null 2>&1
installed $YTM && dumpsys deviceidle whitelist +$YTM >/dev/null 2>&1
installed $METROLIST && dumpsys deviceidle whitelist +$METROLIST >/dev/null 2>&1

cmd package compile -m speed -f $PKG >/dev/null 2>&1 && ok "Teyp AOT speed makine koduna derlendi" || skip "AOT derleme"
installed $YTM && cmd package compile -m speed-profile -f $YTM >/dev/null 2>&1
installed $METROLIST && cmd package compile -m speed-profile -f $METROLIST >/dev/null 2>&1

if [ -d /data/adb/service.d ]; then
  mkdir -p /data/adb/tape; cp "${SELF%/*}"/*.sh /data/adb/tape/
  printf '#!/system/bin/sh\nuntil [ "$(getprop sys.boot_completed)" = 1 ]; do sleep 2; done\nsleep 18\nsh /data/adb/tape/optimize_kc97.sh --boot\n' > /data/adb/service.d/tape.sh
  chmod 755 /data/adb/service.d/tape.sh; ok "açılışta otomatik performans kancası kuruldu"
fi
exit 0
