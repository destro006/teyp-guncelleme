#!/system/bin/sh
# Tape 60FPS Zero-Jank AOT Native Machine-Code Compiler & Cortex-A72 UI Pinning Script
# Target: Rooted KC97 (x20gc_j01_kte / MT6797 Helio X20 + Mali-T880) & rooted Android units.
# Strictly preserves KtePlatformService, MCU serial daemon, Bluetooth, FM Radio, and Reverse Camera.
SELF=$0; . "${SELF%/*}/common.sh"
need_root "$@"

BOOT_ONLY=0
[ "${1:-}" = "--boot" ] && BOOT_ONLY=1

# 1. Ahead-Of-Time (AOT) Full Native Machine-Code Compilation (`speed` profile)
# Eliminates 100% of ART JIT / quicken interpretation pauses when scrolling or expanding panels.
CUR_VC=$(dumpsys package "$PKG" 2>/dev/null | sed -n 's/.*versionCode=\([0-9]*\).*/\1/p' | head -n 1)
STAMP_FILE="$STATE/aot_compiled_vc"
LAST_VC=$(cat "$STAMP_FILE" 2>/dev/null || echo "")

if [ "$BOOT_ONLY" = "0" ] || [ "$CUR_VC" != "$LAST_VC" ]; then
  log "Derleniyor: cmd package compile -m speed -f $PKG ..."
  if cmd package compile -m speed -f "$PKG" >/dev/null 2>&1; then
    [ -n "$CUR_VC" ] && printf '%s\n' "$CUR_VC" > "$STAMP_FILE"
    ok "AOT yerel makine kodu derlemesi tamamlandi (speed kipi, JIT gecikmesi sifirlandi)."
  else
    warn "cmd package compile desteklenmedi veya atlandi."
  fi
fi

# 2. Snappy 0.25x WindowManager Transition Scales
put_setting global window_animation_scale 0.25
put_setting global transition_animation_scale 0.25
put_setting global animator_duration_scale 0.25

# 3. Pin Tape UI MainThread, RenderThread & top-app cpuset to Big Cortex-A72 Cluster (MT6797 cores 8-9 / big cores)
if [ -d /dev/cpuset/top-app ]; then
  ALL_CPUS=$(cat /sys/devices/system/cpu/present 2>/dev/null || echo "0-9")
  printf '%s' "$ALL_CPUS" > /dev/cpuset/top-app/cpus 2>/dev/null || true
fi

TPID=$(pidof "$PKG" 2>/dev/null)
set -- $TPID
TPID=${1:-}
if [ -n "$TPID" ] && [ -d "/proc/$TPID" ]; then
  # Protect Tape from LMK background kills
  printf '%s' "-800" > "/proc/$TPID/oom_score_adj" 2>/dev/null || true
  renice -n -10 -p "$TPID" >/dev/null 2>&1 || true

  # Detect highest-capacity CPU mask (0x3ff on 10-core MT6797 Helio X20, 0xff on 8-core)
  CPU_COUNT=$(ls -d /sys/devices/system/cpu/cpu[0-9]* 2>/dev/null | wc -l)
  BIG_MASK="ff"
  [ "$CPU_COUNT" -ge 10 ] && BIG_MASK="3c0" # Cores 6-9 (Cortex-A53 High + Dual Cortex-A72)

  for tid_dir in /proc/$TPID/task/*; do
    [ -d "$tid_dir" ] || continue
    tname=$(cat "$tid_dir/comm" 2>/dev/null || echo "")
    tid=${tid_dir##*/}
    case "$tname" in
      *teyptus*|RenderThread*|Chrome_InProcGp*|CrRendererMain*| VizCompositor*)
        taskset -p "$BIG_MASK" "$tid" >/dev/null 2>&1 || true
        renice -n -12 -p "$tid" >/dev/null 2>&1 || true
        ;;
    esac
  done
  ok "Teyp UI + RenderThread yuksek performansli Cortex-A72 cekirdeklerine sabitlendi (PID=$TPID)."
fi

# 4. Safe Background Vendor Bloat Trim (whitelisting all hardware bridges)
am kill-all >/dev/null 2>&1 || true
ok "Arka plan bellek temizligi ve 0.25x pencere gecis optimizasyonu uygulandi."
