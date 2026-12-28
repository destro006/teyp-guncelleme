#!/system/bin/sh
# Promotes Tape to privileged system app (/kuser/app/Tape on KTE KC97, Magisk systemless, or dm-verity-checked /system/priv-app/Tape),
# sets Tape as permanent default HOME activity, and auto-grants NotificationListener, Accessibility, Location, Audio & Overlay permissions.
SELF=$(readlink -f "$0" 2>/dev/null || echo "$0"); . "${SELF%/*}/common.sh"
need_root "$@"
KUSER=${TAPE_KUSER:-/kuser/app}; SYS=${TAPE_SYSTEM:-/system}; ADB=${TAPE_ADB:-/data/adb}; MNT=${TAPE_MOUNTS:-/proc/mounts}
XML=${SELF%/*}/privapp-permissions-tape.xml

sys_mountpoint() { grep -q " $SYS " "$MNT" && echo "$SYS" || echo /; }
sys_rw() { mount -o rw,remount "$(sys_mountpoint)" 2>/dev/null; touch "$SYS/.tape" 2>/dev/null && rm -f "$SYS/.tape"; }
sys_ro() { sync; mount -o ro,remount "$(sys_mountpoint)" 2>/dev/null; }

grant_all_tape_permissions() {
  for p in DUMP WRITE_SECURE_SETTINGS PACKAGE_USAGE_STATS READ_LOGS STATUS_BAR EXPAND_STATUS_BAR ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION RECORD_AUDIO CAMERA READ_CONTACTS READ_CALL_LOG CALL_PHONE READ_EXTERNAL_STORAGE WRITE_EXTERNAL_STORAGE; do
    pm grant $PKG android.permission.$p >/dev/null 2>&1 || true
  done
  for o in SYSTEM_ALERT_WINDOW REQUEST_INSTALL_PACKAGES RUN_IN_BACKGROUND GET_USAGE_STATS WRITE_SETTINGS; do
    cmd appops set $PKG $o allow >/dev/null 2>&1 || appops set $PKG $o allow >/dev/null 2>&1 || true
  done
  dumpsys deviceidle whitelist +$PKG >/dev/null 2>&1 || true
  installed $YTM && dumpsys deviceidle whitelist +$YTM >/dev/null 2>&1 || true
  installed $METROLIST && dumpsys deviceidle whitelist +$METROLIST >/dev/null 2>&1 || true
  cmd notification allow_listener $LISTENER >/dev/null 2>&1 && ok "NotificationListenerService izni verildi"
  cur=$(settings get secure enabled_accessibility_services); [ "$cur" = null ] && cur=
  case ":$cur:" in *":$A11Y:"*|*":$PKG/.TusService:"*) ;; *) settings put secure enabled_accessibility_services "${cur:+$cur:}$A11Y" ;; esac
  settings put secure accessibility_enabled 1
  chmod 0644 /dev/input/event* /proc/bus/input/devices 2>/dev/null || true
  put_setting secure location_mode 3
  put_setting secure lock_screen_allow_private_notifications 1
  put_setting secure lock_screen_show_notifications 1
  for f in accwhitelist recentlist; do
    c=$KSYS/$f.conf
    [ -f "$c" ] || continue
    [ -f "$STATE/$f.orig" ] || cp "$c" "$STATE/$f.orig"
    for wp in $PKG $YTM $METROLIST; do
      grep -qx "$wp" "$c" && continue
      [ -n "$(tail -c 1 "$c" 2>/dev/null)" ] && echo >> "$c"
      echo "$wp" >> "$c"
    done
  done
  cmd package set-home-activity $HOME_ACT >/dev/null 2>&1
  [ "$(home_now)" = $PKG ] && ok "Kalıcı HOME etkinliği: Teyp Tuş"
}

if [ "$1" = --remove ]; then
  [ -d "$KUSER/Tape" ] && rm -f "$KUSER/Tape/Tape.apk" && rmdir "$KUSER/Tape" && ok "$KUSER/Tape kaldırıldı"
  [ -d "$ADB/modules/tape" ] && touch "$ADB/modules/tape/remove" && ok "Magisk modülü kaldırılacak"
  if [ -d "$SYS/priv-app/Tape" ]; then
    sys_rw || die "$SYS yazılamıyor"
    rm -f "$SYS/priv-app/Tape/Tape.apk" "$SYS/etc/permissions/privapp-permissions-tape.xml"; rmdir "$SYS/priv-app/Tape"; sys_ro; ok "$SYS/priv-app/Tape kaldırıldı"
  fi
  echo "Yeniden başlatın."; exit 0
fi

[ -f "${SELF%/*}/tape_watchdog.sh" ] && sh "${SELF%/*}/tape_watchdog.sh" --backup >/dev/null 2>&1
APK=$(pm path $PKG | sed -n 's/^package://p' | grep '^/data/' | head -n 1)
[ -f "$APK" ] || APK=$(pm path $PKG | sed -n '1s/^package://p')
[ -f "$APK" ] || die "Kurulu Teyp Tuş APK bulunamadı."
[ -f "$XML" ] || die "$XML yok"
NEED=$(($(wc -c < "$APK") / 1024 + 2048))
room() { free=$(df -k "$1" | tail -n 1 | sed 's/^.* \([0-9][0-9]*\)  *[0-9]*% .*$/\1/'); [ "$free" -gt $NEED ] 2>/dev/null || die "$1 içinde yeterli yer yok"; }
place() {
  [ "$1" = "$2" ] && return 0
  cp "$1" "$2.new" && cmp -s "$1" "$2.new" && chown 0:0 "$2.new" && chmod 644 "$2.new" && mv "$2.new" "$2" || { rm -f "$2.new"; return 1; }
}

if [ "$1" != --system ] && [ -d "$KUSER" ]; then
  room "$KUSER"; mkdir -p "$KUSER/Tape" && chmod 755 "$KUSER/Tape" && place "$APK" "$KUSER/Tape/Tape.apk" || die "$KUSER yazılamadı"
  restorecon -R "$KUSER/Tape" 2>/dev/null
  ok "Sistem uygulaması kaydedildi: $KUSER/Tape ($SYS dokunulmadı)"
elif [ "$1" != --system ] && [ -d "$ADB/modules" ]; then
  M=$ADB/modules/tape; mkdir -p "$M/system/priv-app/Tape" "$M/system/etc/permissions"
  printf 'id=tape\nname=Tape\nversion=1\nversionCode=1\nauthor=Tape\ndescription=Tape privileged head-unit cockpit\n' > "$M/module.prop"
  place "$XML" "$M/system/etc/permissions/privapp-permissions-tape.xml" && place "$APK" "$M/system/priv-app/Tape/Tape.apk" || die "Magisk modülü yazılamadı"
  ok "Magisk priv-app modülü hazır ($SYS dokunulmadı)"
elif [ "$1" = --system ]; then
  dev=; mp=$(sys_mountpoint)
  while read -r d m rest; do [ "$m" = "$mp" ] && dev=$d; done < "$MNT"
  case "$dev" in */dm-*|/dev/block/mapper/*) die "$SYS dm-verity korumalı ($dev); güvenlik için iptal edildi." ;; esac
  [ "$(getprop ro.boot.veritymode)" = enforcing ] && die "dm-verity açık; güvenlik için iptal edildi."
  sys_rw || die "$SYS yazılamıyor; iptal edildi."
  room "$SYS"
  if place "$XML" "$SYS/etc/permissions/privapp-permissions-tape.xml" && mkdir -p "$SYS/priv-app/Tape" && chmod 755 "$SYS/priv-app/Tape" && place "$APK" "$SYS/priv-app/Tape/Tape.apk"; then
    restorecon -R "$SYS/priv-app/Tape" "$SYS/etc/permissions/privapp-permissions-tape.xml" 2>/dev/null; sys_ro
    ok "$SYS/priv-app/Tape kuruldu"
  else
    rm -f "$SYS/priv-app/Tape/Tape.apk" "$SYS/etc/permissions/privapp-permissions-tape.xml"; rmdir "$SYS/priv-app/Tape" 2>/dev/null; sys_ro; die "Yazma yarıda kaldı, geri alındı."
  fi
else
  warn "$KUSER ve Magisk bulunamadı; izinler doğrudan veriliyor."
fi

grant_all_tape_permissions
echo "Kurulum tamamlandı. Yeniden başlatıldığında priv-app katmanı aktif olur."
exit 0
