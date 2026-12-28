#!/system/bin/sh
# Grants Tape every privileged/runtime permission permanently on KC97 / Android Head Units.
# Runs cleanly from /data/local/tmp/tape_kc97 or via zero-flag su stdin stream.
SELF=$(readlink -f "$0" 2>/dev/null || echo "$0"); . "${SELF%/*}/common.sh"
need_root "$@"
installed $PKG || die "Teyp Tuş kurulu değil."

give() {
  label=$1; shift
  for p in "$@"; do pm grant $PKG android.permission.$p >/dev/null 2>&1 || { warn "$label izni verilemedi ($p)"; return; }; done
  ok "$label izni"
}
give "ses, kullanım ve pencere bilgisi" DUMP PACKAGE_USAGE_STATS READ_LOGS
give "ayarları onarma" WRITE_SECURE_SETTINGS
give "konum" ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION
give "mikrofon" RECORD_AUDIO
give "kamera" CAMERA
give "rehber ve arama" READ_CONTACTS READ_CALL_LOG CALL_PHONE
give "dosya" READ_EXTERNAL_STORAGE WRITE_EXTERNAL_STORAGE
pm grant $PKG android.permission.STATUS_BAR >/dev/null 2>&1 || true
pm grant $PKG android.permission.EXPAND_STATUS_BAR >/dev/null 2>&1 || true

for o in SYSTEM_ALERT_WINDOW REQUEST_INSTALL_PACKAGES RUN_IN_BACKGROUND GET_USAGE_STATS WRITE_SETTINGS; do
  cmd appops set $PKG $o allow >/dev/null 2>&1 || appops set $PKG $o allow >/dev/null 2>&1 || true
done
dumpsys deviceidle whitelist +$PKG >/dev/null 2>&1 || true
installed $YTM && dumpsys deviceidle whitelist +$YTM >/dev/null 2>&1 || true
installed $METROLIST && dumpsys deviceidle whitelist +$METROLIST >/dev/null 2>&1 || true

# Song titles & incoming messages: update both Android 8+ NotificationManager and Settings.Secure
if cmd notification allow_listener $LISTENER >/dev/null 2>&1; then
  ok "şarkı ve bildirim dinleyici izni"
else
  warn "cmd notification allow_listener desteklenmedi, secure ayarı yazılıyor"
fi
nlcur=$(settings get secure enabled_notification_listeners 2>/dev/null); [ "$nlcur" = null ] && nlcur=
case ":$nlcur:" in
  *":$LISTENER:"*|*":$PKG/.MediaWatcher:"*) ;;
  *) settings put secure enabled_notification_listeners "${nlcur:+$nlcur:}$LISTENER" >/dev/null 2>&1 || true ;;
esac

# Bottom strip, WhatsApp send helper and wheel buttons: append to accessibility list
cur=$(settings get secure enabled_accessibility_services); [ "$cur" = null ] && cur=
case ":$cur:" in
  *":$A11Y:"*|*":$PKG/.TusService:"*) ;;
  *) settings put secure enabled_accessibility_services "${cur:+$cur:}$A11Y" ;;
esac
settings put secure accessibility_enabled 1
ok "erişilebilirlik (alt şerit, tuşlar ve otomasyon)"

# Allow direct zero-subprocess rotary/key reading from /dev/input/event*
chmod 0644 /dev/input/event* /proc/bus/input/devices 2>/dev/null || true

put_setting secure location_mode 3; ok "konum: yüksek doğruluk"
put_setting secure lock_screen_allow_private_notifications 1
put_setting secure lock_screen_show_notifications 1
ok "bildirim içeriği: sürüşte tam mesaj görünümü açık"

# KTE force-stops apps missing from these lists at ignition off
for f in accwhitelist recentlist; do
  c=$KSYS/$f.conf
  [ -f "$c" ] || { skip "$c yok"; continue; }
  [ -f "$STATE/$f.orig" ] || cp "$c" "$STATE/$f.orig"
  for p in $PKG $YTM $METROLIST; do
    grep -qx "$p" "$c" && continue
    [ -n "$(tail -c 1 "$c" 2>/dev/null)" ] && echo >> "$c"
    echo "$p" >> "$c"
  done
  grep -qx $PKG "$c" && ok "kontak kapanınca korunur: $f" || warn "$c yazılamadı"
done

cmd package set-home-activity $HOME_ACT >/dev/null 2>&1
[ "$(home_now)" = $PKG ] && ok "varsayılan ana ekran: Teyp Tuş" || warn "Ana ekran seçilemedi: Ayarlar'dan Teyp Tuş'u seçin"
exit 0
