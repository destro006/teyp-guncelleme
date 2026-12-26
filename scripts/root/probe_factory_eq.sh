#!/system/bin/sh
# Deep read-only Factory Equalizer & AudioFlinger DSP probe for KC97 / x20gc_j01_kte.
# Inspects installed vendor EQ/DSP APKs, intents/services, soundfx .so libraries,
# AudioFlinger effect chains, Settings.System EQ keys, and tinymix DSP controls.
# Writes structured JSON report to /sdcard/Tape_Diagnostics/factory_eq_probe.json.
SELF=$0; . "${SELF%/*}/common.sh"
need_root "$@"

DIAG_DIR=${TAPE_DIAG:-/sdcard/Tape_Diagnostics}
mkdir -p "$DIAG_DIR" || die "$DIAG_DIR klasoru acilamadi."
REPORT="$DIAG_DIR/factory_eq_probe.json"

j_esc() {
  printf '%s' "$1" | tr '\r\n\t' '   ' | sed 's/\\/\\\\/g; s/"/\\"/g'
}

MODEL=$(getprop ro.product.model 2>/dev/null)
BOARD=$(getprop ro.product.board 2>/dev/null)
SDK=$(getprop ro.build.version.sdk 2>/dev/null)

EQ_PKGS=""
for p in $(pm list packages 2>/dev/null | sed 's/^package://' | grep -i -E 'eq|dsp|audio|sound|kte|qf|ffd|musicfx'); do
  PPATH=$(pm path "$p" 2>/dev/null | head -n 1 | sed 's/^package://')
  ITEM="{\"package\":\"$(j_esc "$p")\",\"apk\":\"$(j_esc "$PPATH")\"}"
  if [ -z "$EQ_PKGS" ]; then EQ_PKGS="$ITEM"; else EQ_PKGS="$EQ_PKGS,$ITEM"; fi
done

SO_LIST=""
for dir in /system/lib/soundfx /system/lib64/soundfx /vendor/lib/soundfx /vendor/lib64/soundfx; do
  [ -d "$dir" ] || continue
  for so in "$dir"/*.so; do
    [ -f "$so" ] || continue
    SITEM="\"$(j_esc "$so")\""
    if [ -z "$SO_LIST" ]; then SO_LIST="$SITEM"; else SO_LIST="$SO_LIST,$SITEM"; fi
  done
done

SYS_EQ=$(settings list system 2>/dev/null | grep -i -E 'eq|dsp|bass|treble|balance|fader|sound|vol' | head -n 40)
AF_FX=$(dumpsys media.audio_flinger 2>/dev/null | grep -i -E 'Effect|Dynamics|Equalizer|jamesdsp|session' | head -n 45)
MIX_EQ=$(tinymix 2>/dev/null | grep -i -E 'EQ|DSP|Gain|PGA|Volume|IIR|Biquad' | head -n 45)
KTE_SVC=$(dumpsys package com.kte.eqselect 2>/dev/null | grep -i -E 'Activity|Service|Receiver|action\.' | head -n 35)

cat > "$REPORT" <<EOF
{
  "timestamp": "$(date '+%Y-%m-%dT%H:%M:%S' 2>/dev/null)",
  "device": {
    "model": "$(j_esc "$MODEL")",
    "board": "$(j_esc "$BOARD")",
    "sdk": "$(j_esc "$SDK")"
  },
  "eqPackages": [$EQ_PKGS],
  "soundfxLibraries": [$SO_LIST],
  "systemEqSettings": "$(j_esc "$SYS_EQ")",
  "audioFlingerEffects": "$(j_esc "$AF_FX")",
  "tinymixDspControls": "$(j_esc "$MIX_EQ")",
  "kteEqSelectComponents": "$(j_esc "$KTE_SVC")"
}
EOF

ok "Fabrika EQ ve DSP donanim raporu yazildi: $REPORT"
