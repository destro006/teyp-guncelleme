#!/system/bin/sh
# Single-command rollback for KC97 / x20gc_j01_kte root changes.
SELF=$(readlink -f "$0"); . "${SELF%/*}/common.sh"
need_root "$@"
LIST="$STATE/disabled"

enable_pkg() {
  if pm enable --user 0 "$1" >/dev/null 2>&1; then ok "açıldı: $1"; else warn "açılamadı: $1"; return 1; fi
}
restore_launcher() {
  for hf in "$STATE/homes" "$BACKUP/stock_homes.bak"; do
    [ -f "$hf" ] || continue
    while read -r p <&3; do
      [ -n "$p" ] && enable_pkg "$p" && if [ -f "$LIST" ]; then grep -vx "$p" "$LIST" > "$LIST.new" 2>/dev/null; mv "$LIST.new" "$LIST"; fi
    done 3< "$hf"
  done
  rm -f "$STATE/homes"
}
restore_bar() {
  restore_setting global policy_control
  is_disabled com.kte.floatbar && pm enable --user 0 com.kte.floatbar >/dev/null 2>&1
  [ -f "$STATE/overscan" ] && { wm overscan reset; rm -f "$STATE/overscan"; }
  if [ -f "$STATE/mainkeys" ]; then
    setprop qemu.hw.mainkeys 0; rm -f "$STATE/mainkeys"
    if [ -n "$TAPE_ID" ]; then stop; sleep 2; start; else warn "Alt çubuk yeniden başlatınca geri gelir."; fi
  fi
  ok "Alt çubuk ayarı geri alındı"
}

case "$1" in
  --keep) rm -f "$STATE/pending"; ok "Değişiklik kalıcı olarak onaylandı"; exit 0 ;;
  --launcher) rm -f "$STATE/pending"; restore_launcher; exit 0 ;;
  --bar) rm -f "$STATE/pending"; restore_bar; exit 0 ;;
  --all|'') ;;
  *) die "Bilinmeyen seçenek: $1" ;;
esac

rm -f "$STATE/pending"
restore_launcher
if [ "$1" = --all ]; then
  pm list packages -d | sed 's/^package://' > "$STATE/todo"
else
  cat "$LIST" "$BACKUP/disabled.bak" 2>/dev/null | sort -u > "$STATE/todo"
fi
: > "$LIST.new"
while read -r p <&3; do [ -n "$p" ] && { enable_pkg "$p" || echo "$p" >> "$LIST.new"; }; done 3< "$STATE/todo"
mv "$LIST.new" "$LIST"; rm -f "$STATE/todo" "$BACKUP/disabled.bak"
if [ -f "$STATE/restricted" ]; then
  while read -r p <&3; do cmd appops set "$p" RUN_IN_BACKGROUND allow; done 3< "$STATE/restricted"
  rm -f "$STATE/restricted"
fi
restore_bar
if [ -f "$STATE/settings" ]; then
  cp "$STATE/settings" "$STATE/todo"
  while read -r ns key rest <&3; do restore_setting "$ns" "$key"; done 3< "$STATE/todo"
  rm -f "$STATE/todo"
fi
if [ -f "$STATE/kernel" ]; then
  while read -r f v <&3; do echo "$v" > "$f" 2>/dev/null; done 3< "$STATE/kernel"
  rm -f "$STATE/kernel"
fi
rm -f /data/adb/service.d/tape.sh /data/adb/service.d/00_tape_watchdog.sh
ok "Geri alma tamamlandı. Teyp Tuş kurulu kalır."
exit 0
