#!/system/bin/sh
# Safely suppresses legacy stock SystemUI top status/pull-down shade & navigation chrome
# on rooted KC97 / x20gc_j01_kte head units while strictly preserving KtePlatformService,
# MCU hardware overlays, and backcar_satus Reverse Camera interrupts.
# Usage:
#   sh suppress_stock_systemui.sh           (applies immersive takeover with 120s safety auto-undo)
#   sh suppress_stock_systemui.sh --restore (immediately restores original SystemUI policy_control)
SELF=$0; . "${SELF%/*}/common.sh"
need_root "$@"

if [ "${1:-}" = "--restore" ]; then
  restore_setting global policy_control >/dev/null 2>&1 || settings delete global policy_control >/dev/null 2>&1
  ok "Stok SystemUI ust/alt cubuk gorunurlugu ilk haline donduruldu."
  exit 0
fi

# Verify Reverse Camera / KTE hardware service stays untouched
if installed com.kte.service && is_disabled com.kte.service; then
  pm enable com.kte.service >/dev/null 2>&1
  warn "KtePlatformService geri kamera guvenligi icin yeniden etkinlestirildi."
fi

cmd statusbar collapse >/dev/null 2>&1
put_setting global policy_control "immersive.full=*"
ok "Stok ust bildirim perdesi ve sistem cubugu bastirildi (Teyp Ust Perde + Super Alt Ada aktif)."
arm_undo 120
