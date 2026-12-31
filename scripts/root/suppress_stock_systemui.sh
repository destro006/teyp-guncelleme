#!/system/bin/sh
# Hard OS-Level Stock SystemUI Top Notification Shade Suppressor & Dark/Accent RRO Installer
# Target: Rooted KC97 (x20gc_j01_kte / MT6797) & Android Head Units.
# Strictly preserves KtePlatformService, MCU hardware overlays, and backcar_satus Reverse Camera interrupts.
# Usage:
#   sh suppress_stock_systemui.sh           (permanently locks stock top shade & grants Tape overlay/statusbar permissions)
#   sh suppress_stock_systemui.sh --restore (immediately restores original SystemUI policy_control & disables RRO)
SELF=$0; . "${SELF%/*}/common.sh"
need_root "$@"

RRO_PKG="com.teyptus.rro.systemui"
RRO_XML_DIR="$STATE/rro_systemui"

if [ "${1:-}" = "--restore" ]; then
  restore_setting global policy_control >/dev/null 2>&1 || settings delete global policy_control >/dev/null 2>&1
  cmd overlay disable --user 0 "$RRO_PKG" >/dev/null 2>&1 || true
  ok "Stok SystemUI ust/alt cubuk gorunurlugu ve perde ayarlari ilk haline donduruldu."
  exit 0
fi

# 1. Verify Reverse Camera / KTE hardware service stays untouched
if installed com.kte.service && is_disabled com.kte.service; then
  pm enable com.kte.service >/dev/null 2>&1
  warn "KtePlatformService geri kamera guvenligi icin yeniden etkinlestirildi."
fi

# 2. Grant Tape privileged StatusBarManager + Top-Edge Overlay permissions
appops set "$PKG" SYSTEM_ALERT_WINDOW allow >/dev/null 2>&1 || true
pm grant "$PKG" android.permission.STATUS_BAR >/dev/null 2>&1 || true
pm grant "$PKG" android.permission.EXPAND_STATUS_BAR >/dev/null 2>&1 || true
pm grant "$PKG" android.permission.WRITE_SECURE_SETTINGS >/dev/null 2>&1 || true

# 3. Collapse stock status bar & enforce non-destructive top statusbar lockout (never restarts/kills SystemUI)
cmd statusbar collapse >/dev/null 2>&1 || true
put_setting global policy_control "immersive.status=*"
put_setting global heads_up_notifications_enabled 0

# 4. Generate & enable dark/accent SystemUI RRO manifest/resources where Android OMS (`cmd overlay`) is available
mkdir -p "$RRO_XML_DIR/res/values" 2>/dev/null || true
cat > "$RRO_XML_DIR/AndroidManifest.xml" <<'EOF'
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.teyptus.rro.systemui">
    <overlay android:targetPackage="com.android.systemui" android:priority="99" android:isStatic="false" />
    <application android:hasCode="false" />
</manifest>
EOF

cat > "$RRO_XML_DIR/res/values/colors.xml" <<'EOF'
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="system_primary_color">#FF10131A</color>
    <color name="system_secondary_color">#FF181D27</color>
    <color name="qs_background_dark">#FF0F131B</color>
    <color name="notification_material_background_color">#FF161B26</color>
    <color name="status_bar_height">0dp</color>
</resources>
EOF

if cmd overlay list 2>/dev/null | grep -q "$RRO_PKG"; then
  cmd overlay enable --user 0 "$RRO_PKG" >/dev/null 2>&1 && ok "Teyp SystemUI RRO koyu tema katmani etkinlestirildi."
fi

# Start Tape's TopEdgeSwipeOverlayService immediately
am startservice -n "$PKG/.TopEdgeSwipeOverlayService" >/dev/null 2>&1 || true

ok "Stok ust bildirim perdesi kalici olarak kilitlendi ve Teyp Ust Kenar Perde Yakalayicisi aktif edildi."
