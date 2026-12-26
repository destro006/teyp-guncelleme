#!/system/bin/sh
# Deep read-only hardware/software audit of KC97 / x20gc_j01_kte head unit.
# Writes structured /sdcard/Tape_Diagnostics/hardware_audit.json plus full dump directory.
SELF=$(readlink -f "$0"); . "${SELF%/*}/common.sh"
need_root "$@"

mkdir -p "$DIAG" "$OUT" || die "Teşhis klasörü açılamadı: $DIAG"
D=$OUT/audit-$(date +%Y%m%d-%H%M%S); mkdir -p "$D"
JSON="$DIAG/hardware_audit.json"
run() { f=$1; shift; { echo "# $*"; "$@" 2>&1; } > "$D/$f"; }

jesc() {
  printf '%s' "$1" | tr '\r\n\t' '   ' | sed 's/\\/\\\\/g; s/"/\\"/g'
}

# 1. Platform & SoC clusters
MODEL=$(getprop ro.product.model)
DEVICE=$(getprop ro.product.device)
BOARD=$(getprop ro.board.platform)
SDK=$(getprop ro.build.version.sdk)
REL=$(getprop ro.build.version.release)
DISP=$(getprop ro.build.display.id)
SELINUX=$(getenforce 2>/dev/null)
VERITY=$(getprop ro.boot.veritymode)

{
  for p in ro.product.model ro.product.device ro.board.platform ro.build.display.id ro.build.version.release ro.build.version.sdk ro.build.type \
           ro.debuggable ro.secure ro.boot.veritymode ro.boot.verifiedbootstate ro.control_privapp_permissions qemu.hw.mainkeys; do
    echo "$p=$(getprop $p)"
  done
  echo "selinux=$SELINUX"; echo "su=$(command -v su)"
  for c in /sys/devices/system/cpu/cpu[0-9]*; do
    [ -d "$c/cpufreq" ] || continue
    echo "${c##*/}: cur=$(cat "$c/cpufreq/scaling_cur_freq" 2>/dev/null) max=$(cat "$c/cpufreq/cpuinfo_max_freq" 2>/dev/null) gov=$(cat "$c/cpufreq/scaling_governor" 2>/dev/null)"
  done
  grep -E ' (/|/system|/vendor|/kuser|/ksys|/data) ' /proc/mounts
  df -h /data /system 2>/dev/null
} > "$D/platform.txt"

# 2. Packages with UID and classification
pm list packages -f -U > "$D/packages_raw.txt" 2>/dev/null || pm list packages -f > "$D/packages_raw.txt"
pm list packages -s | sed 's/^package://' | sort > "$D/system.lst"
pm list packages -d | sed 's/^package://' | sort > "$D/disabled.lst"
pm list packages | sed 's/^package://' | sort | while read -r p; do
  c=$(classify "$p"); grep -qx "$p" "$D/system.lst" || c=USER
  s=on; grep -qx "$p" "$D/disabled.lst" && s=off
  echo "$c $s $p"
done | sort > "$D/packages.txt"

# 3. Persistent services, windows (pinpointing bottom bar owner) & input nodes
run services.txt dumpsys activity services
run processes.txt ps -A -o PID,PPID,USER,RSS,NAME
run windows.txt dumpsys window windows
run display.txt wm size
run input_devices.txt cat /proc/bus/input/devices
run input_getevent.txt getevent -lp

BOTTOM_OWNER=$(dumpsys window windows 2>/dev/null | grep -E 'NavigationBar|StatusBar|com\.kte\.|FloatBar|Dock' | head -n 6 | tr '\n' '; ')
INPUT_SUMMARY=$(grep -E '^(N: Name=|H: Handlers=)' /proc/bus/input/devices 2>/dev/null | tr '\n' ' ')
CPU_CLUSTERS=$(for c in /sys/devices/system/cpu/cpu0 /sys/devices/system/cpu/cpu4 /sys/devices/system/cpu/cpu8; do
  [ -r "$c/cpufreq/cpuinfo_max_freq" ] && printf '%s:%s ' "${c##*/}" "$(cat "$c/cpufreq/cpuinfo_max_freq")"
done)

# 4. AudioFlinger, tinymix, mixer_paths & vendor EQ / KTE nodes
run audio_flinger.txt dumpsys media.audio_flinger
run audio_policy.txt dumpsys media.audio_policy
TINYMIX_BIN=""
for t in tinymix /system/bin/tinymix /vendor/bin/tinymix /system/xbin/tinymix; do
  if command -v "$t" >/dev/null 2>&1; then TINYMIX_BIN=$t; run tinymix.txt "$t"; break; fi
done
cat /proc/asound/cards /proc/asound/pcm > "$D/asound.txt" 2>/dev/null
mkdir -p "$D/audio_etc"
MIXER_FILES=""
for r in /vendor/etc /system/etc /odm/etc; do
  for f in $(find $r -maxdepth 2 \( -name 'mixer_paths*' -o -name 'audio_device*' -o -name 'audio_policy*' -o -name 'audio_effects*' -o -name 'audio_param*' \) -type f 2>/dev/null); do
    cp "$f" "$D/audio_etc/$(echo "$f" | tr / _)"
    MIXER_FILES="$MIXER_FILES $f"
  done
done
getprop | grep -i -E 'bt|bluetooth|hfp|sco|audio|mic|kte|mcu|dsp|eq' > "$D/props_audio_bt.txt"
KTE_PKGS=$(pm list packages 2>/dev/null | sed 's/^package://' | grep -i -E 'kte|mcu|dsp|eq|radio|bt' | tr '\n' ' ')

PROTECT_CNT=$(grep -c '^PROTECT' "$D/packages.txt" 2>/dev/null)
SAFE_CNT=$(grep -c '^SAFE on' "$D/packages.txt" 2>/dev/null)
USER_CNT=$(grep -c '^USER' "$D/packages.txt" 2>/dev/null)
rm -f "$D/system.lst" "$D/disabled.lst"

# 5. Write structured JSON straight to /sdcard/Tape_Diagnostics/hardware_audit.json
cat > "$JSON.tmp" <<EOF
{
  "timestamp": "$(jesc "$(date '+%Y-%m-%d %H:%M:%S')")",
  "auditDir": "$(jesc "$D")",
  "platform": {
    "model": "$(jesc "$MODEL")",
    "device": "$(jesc "$DEVICE")",
    "board": "$(jesc "$BOARD")",
    "androidRelease": "$(jesc "$REL")",
    "sdk": "$(jesc "$SDK")",
    "buildDisplay": "$(jesc "$DISP")",
    "selinux": "$(jesc "$SELINUX")",
    "verity": "$(jesc "$VERITY")",
    "cpuClustersMaxKhz": "$(jesc "$CPU_CLUSTERS")"
  },
  "launcher": {
    "currentHome": "$(jesc "$(home_now)")",
    "otherHomes": "$(jesc "$(other_homes | tr '\n' ' ')")"
  },
  "windowAndInput": {
    "bottomBarCandidates": "$(jesc "$BOTTOM_OWNER")",
    "inputDevices": "$(jesc "$INPUT_SUMMARY")"
  },
  "audioAndVendor": {
    "tinymixPath": "$(jesc "$TINYMIX_BIN")",
    "mixerConfigFiles": "$(jesc "$MIXER_FILES")",
    "vendorAudioAndKtePackages": "$(jesc "$KTE_PKGS")"
  },
  "packageCounts": {
    "protected": ${PROTECT_CNT:-0},
    "freezableBloat": ${SAFE_CNT:-0},
    "userInstalled": ${USER_CNT:-0}
  }
}
EOF
mv "$JSON.tmp" "$JSON"

ok "Donanım denetim JSON yazıldı: $JSON"
ok "Ayrıntılı döküm klasörü: $D"
exit 0
