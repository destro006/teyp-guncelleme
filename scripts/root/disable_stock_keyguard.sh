#!/system/bin/sh
# Safely disables legacy stock Android AOSP Keyguard / Lockscreen on rooted head units (KC97)
# so Tape's instant Direct-Boot Cockpit & themed TapeCockpitLockScreenActivity take over cleanly.
# Automatically checks 4G/LTE SIM Card IMSI PIN state (`gsm.sim.state`) so cellular SIM locks are reported clearly.
# Usage:
#   sh disable_stock_keyguard.sh           (disables stock Android lockscreen; preserves SIM IMSI safety)
#   sh disable_stock_keyguard.sh --restore (re-enables stock Android lockscreen policy)
SELF=$0; . "${SELF%/*}/common.sh"
need_root "$@"

if [ "${1:-}" = "--restore" ]; then
  locksettings set-disabled false >/dev/null 2>&1 || true
  restore_setting secure lockscreen.disabled >/dev/null 2>&1 || settings put secure lockscreen.disabled 0 >/dev/null 2>&1
  ok "Stok Android kilit ekrani (Keyguard) varsayilan durumuna donduruldu."
  exit 0
fi

# 1. Inspect 4G/LTE SIM IMSI state vs Device Keyguard PIN
SIM_STATE=$(getprop gsm.sim.state 2>/dev/null || echo "UNKNOWN")
case "$SIM_STATE" in
  *PIN_REQUIRED*|*PUK_REQUIRED*)
    warn "4G/LTE SIM Kart PIN kilidi algilandi (gsm.sim.state=$SIM_STATE). Teyp icindeki temali 4G SIM PIN ekrani aktif kalacak."
    ;;
  *)
    log "SIM durumu: $SIM_STATE (SIM PIN engeli yok)."
    ;;
esac

# 2. Dismiss active stock keyguard immediately & disable stock AOSP lockscreen
wm dismiss-keyguard >/dev/null 2>&1 || true
locksettings set-disabled true >/dev/null 2>&1 || true
put_setting secure lockscreen.disabled 1

ok "Eski stok Android kilit/PIN ekrani devre disi birakildi (Teyp Direct-Boot & Temali Kokpit PIN aktif)."
