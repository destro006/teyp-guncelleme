#!/system/bin/sh
# Master One-Command KC97 Root Overhaul Deployment (`deploy_kc97_overhaul.sh`):
# 1) Grants all privileged permissions (STATUS_BAR, SYSTEM_ALERT_WINDOW, WRITE_SECURE_SETTINGS, NLS, Accessibility)
# 2) Permanently locks out legacy stock SystemUI pull-down shade & starts Tape TopEdgeSwipeOverlayService
# 3) Disables legacy stock Android PIN/Keyguard lockscreen (keeping 4G SIM PIN check safe)
# 4) Backs up stock bootanimation.zip & installs dark minimalist 60fps Tape bootanimation.zip
# 5) Compiles 100% of Tape into AOT `speed` native ARM64 machine code & pins UI/RenderThread to Cortex-A72
SELF=$0; DIR=${SELF%/*}; . "$DIR/common.sh"
need_root "$@"

log "=== TEYP COCKPIT OS TAM SISTEM DEVRALMA VE 60FPS AOT KURULUMU BASLIYOR ==="
sh "$DIR/grant_tape.sh"
sh "$DIR/suppress_stock_systemui.sh"
sh "$DIR/disable_stock_keyguard.sh"
sh "$DIR/install_tape_bootanimation.sh" || warn "Bootanimation bolumu salt-okunur; diger tum adimlar devam ediyor."
sh "$DIR/boost_performance_aot.sh"
ok "=== TUM SISTEM KATMANLARI (UST PERDE + KILIT EKRANI + BOOTANIMATION + AOT 60FPS) TAMAMLANDI ==="
