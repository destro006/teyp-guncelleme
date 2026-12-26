#!/system/bin/sh
# Reversible bloatware freeze for KC97 / x20gc_j01_kte.
# Strictly whitelists KtePlatformService, MCU, CANBus/SWC, Reverse Camera, BT, FM Radio, DSP, Tape, YTM & Metrolist.
SELF=$(readlink -f "$0"); . "${SELF%/*}/common.sh"
need_root "$@"
APPLY=; LAUNCHER=; ARCHIVE=; LIST="$STATE/disabled"
while [ $# -gt 0 ]; do
  case "$1" in
    --apply) APPLY=1 ;;
    --launcher) LAUNCHER=1 ;;
    --archive) ARCHIVE=1 ;;
    --restrict) shift
      for p in "$@"; do
        [ "$(classify "$p")" = PROTECT ] && { skip "$p donanım korumalı"; continue; }
        installed "$p" || { skip "$p kurulu değil"; continue; }
        cmd appops set "$p" RUN_IN_BACKGROUND ignore && echo "$p" >> "$STATE/restricted" && ok "$p arka plan kısıtlandı"
      done
      exit 0 ;;
    *) die "Bilinmeyen seçenek: $1" ;;
  esac
  shift
done

[ -n "$APPLY" ] && [ -f "${SELF%/*}/tape_watchdog.sh" ] && sh "${SELF%/*}/tape_watchdog.sh" --backup >/dev/null 2>&1

freeze() {
  if [ "$(classify "$1")" = PROTECT ]; then
    skip "$1 donanım köprüsü korunuyor"
    return 0
  fi
  if [ -n "$ARCHIVE" ]; then
    mkdir -p "$OUT/apk-yedek" "$BACKUP/apk-yedek"
    src=$(pm path "$1" | sed -n '1s/^package://p')
    [ -f "$src" ] && cp "$src" "$BACKUP/apk-yedek/$1.apk" 2>/dev/null
  fi
  grep -qx "$1" "$LIST" 2>/dev/null || echo "$1" >> "$LIST"
  grep -qx "$1" "$BACKUP/disabled.bak" 2>/dev/null || echo "$1" >> "$BACKUP/disabled.bak"
  if pm disable-user --user 0 "$1" >/dev/null 2>&1 && is_disabled "$1"; then
    ok "donduruldu: $1"
  else
    grep -vx "$1" "$LIST" > "$LIST.new"; mv "$LIST.new" "$LIST"
    warn "dondurulamadı: $1"
  fi
}

pm list packages -d | sed 's/^package://' > "$STATE/off.now"
n=0
for p in $(pm list packages -s | sed 's/^package://' | sort); do
  [ "$(classify "$p")" = SAFE ] || continue
  grep -qx "$p" "$STATE/off.now" && continue
  n=$((n + 1))
  if [ -n "$APPLY" ]; then freeze "$p"; else echo "  dondurulacak: $p"; fi
done
echo "$n gereksiz paket bulundu."

if [ -n "$LAUNCHER" ]; then
  [ -n "$APPLY" ] || die "--launcher için --apply da gerekir."
  [ "$(home_now)" = "$PKG" ] || die "Önce Teyp varsayılan ana ekran olmalı."
  other_homes > "$STATE/homes"
  cp "$STATE/homes" "$BACKUP/stock_homes.bak" 2>/dev/null
  while read -r p <&3; do
    case "$p" in com.kte.service|com.kte.platform*|com.android.systemui|android) skip "$p korunuyor"; continue ;; esac
    if [ -n "$ARCHIVE" ]; then
      src=$(pm path "$p" | sed -n '1s/^package://p')
      [ -f "$src" ] && mkdir -p "$BACKUP/apk-yedek" && cp "$src" "$BACKUP/apk-yedek/$p.apk" 2>/dev/null
    fi
    grep -qx "$p" "$LIST" 2>/dev/null || echo "$p" >> "$LIST"
    pm disable-user --user 0 "$p" >/dev/null 2>&1 && ok "fabrika ana ekran uyutuldu: $p"
  done 3< "$STATE/homes"
  arm_undo 180 --launcher
fi
[ -n "$APPLY" ] && echo "Tek komutla geri alma: sh ${SELF%/*}/restore_kc97.sh" || echo "Önizleme tamamlandı. Uygulamak için --apply ekleyin."
exit 0
