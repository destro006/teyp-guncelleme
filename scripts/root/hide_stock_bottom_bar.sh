#!/system/bin/sh
# Safely hides/disables the KC97 factory bottom bar without touching SystemUI, Reverse Camera (backcar_satus), or MCU overlays.
#   --find        inspect active windows & bottom panel owner (default)
#   --immersive   hide navigation bar globally + safely freeze com.kte.floatbar if present (with 120s auto-undo shield)
#   --mainkeys    set qemu.hw.mainkeys=1 until reboot (with 240s auto-undo shield)
#   --reserve N   reserve bottom N pixels via wm overscan
#   --restore     restore stock bottom bar immediately
SELF=$(readlink -f "$0"); . "${SELF%/*}/common.sh"
need_root "$@"

case "${1:---find}" in
  --find)
    wm size; wm density
    show() { [ -n "$n" ] && [ "$s" != false ] && echo "$n | $t | $f"; }
    n=
    { dumpsys window windows | sed -n -e 's/^ *Window #[0-9]* Window{[^ ]* [^ ]* \(.*\)}:.*$/N \1/p' -e 's/^.* ty=\([^ ]*\).*$/T \1/p' \
        -e 's/^ *mFrame=\([^ ]*\).*$/F \1/p' -e 's/^.*mHasSurface=\([a-z]*\).*$/S \1/p'; echo "N "; } | while read -r k v; do
      case "$k" in
        N) show; n=$v; t=; f=; s= ;;
        T) [ -z "$t" ] && t=$v ;;
        F) [ -z "$f" ] && f=$v ;;
        S) s=$v ;;
      esac
    done ;;
  --immersive)
    [ -f "${SELF%/*}/tape_watchdog.sh" ] && sh "${SELF%/*}/tape_watchdog.sh" --backup >/dev/null 2>&1
    put_setting global policy_control "immersive.navigation=*"
    if installed com.kte.floatbar && ! is_disabled com.kte.floatbar; then
      echo com.kte.floatbar >> "$STATE/disabled"
      pm disable-user --user 0 com.kte.floatbar >/dev/null 2>&1 && ok "com.kte.floatbar güvenli şekilde uyutuldu"
    fi
    ok "Fabrika alt çubuğu gizlendi (Geri vites kamerası ve MCU katmanı korundu)"
    arm_undo 120 --bar ;;
  --mainkeys)
    [ -f "${SELF%/*}/tape_watchdog.sh" ] && sh "${SELF%/*}/tape_watchdog.sh" --backup >/dev/null 2>&1
    touch "$STATE/mainkeys"; setprop qemu.hw.mainkeys 1
    arm_undo 240 --bar
    warn "Arayüz yeniden başlıyor, ekran kısa süre kararır."
    setsid sh -c 'echo $$ > /acct/cgroup.procs; sleep 2; stop; sleep 2; start' >/dev/null 2>&1 </dev/null & ;;
  --reserve)
    case "$2" in ''|*[!0-9]*) die "Piksel sayısı gerekli" ;; esac
    [ "$2" -le 240 ] || die "En çok 240"
    touch "$STATE/overscan"; wm overscan 0,0,0,"$2" && ok "Alttan $2 piksel boş bırakıldı" ;;
  --restore) sh "${SELF%/*}/restore_kc97.sh" --bar ;;
  *) die "Bilinmeyen seçenek: $1" ;;
esac
exit 0
