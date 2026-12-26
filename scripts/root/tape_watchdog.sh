#!/system/bin/sh
# Anti-bootloop recovery watchdog shield for KC97 / x20gc_j01_kte.
#   --backup   snapshot current healthy launcher & window flags to /sdcard/tape_backup/
#   --guard    background boot health monitor: restores stock launcher & window flags if system_server or Tape fails
#   --restore  immediate emergency restore from /sdcard/tape_backup/
SELF=$(readlink -f "$0"); . "${SELF%/*}/common.sh"
need_root "$@"

mkdir -p "$BACKUP" "$DIAG" || die "Yedek klasörü açılamadı: $BACKUP"

snapshot_healthy_state() {
  echo "$(home_now)" > "$BACKUP/home_pkg.bak"
  other_homes > "$BACKUP/stock_homes.bak"
  settings get global policy_control > "$BACKUP/policy_control.bak" 2>/dev/null
  getprop qemu.hw.mainkeys > "$BACKUP/mainkeys.bak" 2>/dev/null
  dumpsys display 2>/dev/null | grep -i overscan | head -n 2 > "$BACKUP/overscan.bak"
  ok "Kurtarma yedeği alındı: $BACKUP"
}

emergency_recover() {
  reason="$1"
  echo "$(date '+%Y-%m-%d %H:%M:%S') [WATCHDOG_RECOVERY] $reason" >> "$DIAG/watchdog_events.log"
  # 1. Restore window / navigation bar / overscan flags
  wm overscan reset >/dev/null 2>&1
  setprop qemu.hw.mainkeys 0 >/dev/null 2>&1
  settings delete global policy_control >/dev/null 2>&1
  # 2. Re-enable all stock HOME launchers so user never lands on a black screen
  if [ -f "$BACKUP/stock_homes.bak" ]; then
    while read -r hp; do
      [ -n "$hp" ] && pm enable --user 0 "$hp" >/dev/null 2>&1
    done < "$BACKUP/stock_homes.bak"
  fi
  for lp in $(cmd package query-activities -a android.intent.action.MAIN -c android.intent.category.HOME 2>/dev/null | sed -n 's/^ *packageName=//p' | sort -u); do
    pm enable --user 0 "$lp" >/dev/null 2>&1
  done
  [ -f "${SELF%/*}/restore_kc97.sh" ] && sh "${SELF%/*}/restore_kc97.sh" --bar >/dev/null 2>&1
  warn "Watchdog acil kurtarma uyguladı: $reason"
}

case "${1:---backup}" in
  --backup)
    snapshot_healthy_state
    if [ -d /data/adb/service.d ]; then
      mkdir -p /data/adb/tape
      cp "${SELF%/*}"/*.sh /data/adb/tape/ 2>/dev/null
      printf '#!/system/bin/sh\nsh /data/adb/tape/tape_watchdog.sh --guard &\n' > /data/adb/service.d/00_tape_watchdog.sh
      chmod 755 /data/adb/service.d/00_tape_watchdog.sh
      ok "Magisk açılış koruma kalkanı etkinleştirildi"
    fi
    ;;
  --guard)
    # Wait up to 90s for Android sys.boot_completed
    t=0
    while [ "$(getprop sys.boot_completed)" != "1" ] && [ $t -lt 90 ]; do
      sleep 3
      t=$((t + 3))
    done
    if [ "$(getprop sys.boot_completed)" != "1" ] || [ -z "$(pidof system_server)" ]; then
      emergency_recover "boot_completed_timeout_or_system_server_down"
      exit 1
    fi
    sleep 15
    # Verify a valid HOME activity resolves and responds
    cur_home=$(home_now)
    if [ -z "$cur_home" ]; then
      emergency_recover "no_resolvable_home_activity"
      exit 1
    fi
    if [ "$cur_home" = "$PKG" ] && ! installed "$PKG"; then
      emergency_recover "tape_home_missing_after_boot"
      exit 1
    fi
    echo "$(date '+%Y-%m-%d %H:%M:%S') [WATCHDOG_OK] boot healthy (home=$cur_home)" >> "$DIAG/watchdog_events.log"
    ok "Açılış sağlık kontrolü başarılı ($cur_home)"
    ;;
  --restore)
    emergency_recover "manual_restore_requested"
    ;;
  *)
    die "Bilinmeyen seçenek: $1 (--backup | --guard | --restore)"
    ;;
esac
exit 0
