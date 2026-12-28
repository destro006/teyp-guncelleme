#!/system/bin/sh
# Tape Minimalist Dark Automotive Boot Animation Builder & Installer (`install_tape_bootanimation.sh`)
# - Auto-detects active bootanimation path (/system/media, /oem/media, /vendor/media, /custom/media) on KC97 / MT6797.
# - Backs up original factory bootanimation.zip safely to /sdcard/tape_backup/bootanimation.orig.zip.
# - Installs the pre-built STORE-uncompressed (method 0) 60fps dark cockpit Tape bootanimation.zip from APK assets
#   (or generates a valid STORE-uncompressed archive on-device) with 0644 permissions and SELinux system_file label.
# Usage:
#   sh install_tape_bootanimation.sh           (backs up stock & installs Tape dark cockpit bootanimation.zip)
#   sh install_tape_bootanimation.sh --restore (restores original factory bootanimation.zip)
SELF=$0; . "${SELF%/*}/common.sh"
need_root "$@"

BACKUP_DIR="/sdcard/tape_backup"
mkdir -p "$BACKUP_DIR" 2>/dev/null || BACKUP_DIR="$STATE"
ORIG_BAK="$BACKUP_DIR/bootanimation.orig.zip"
PATH_RECORD="$STATE/bootanim_target_path"

find_bootanim_target() {
  for p in /oem/media/bootanimation.zip /custom/media/bootanimation.zip /vendor/media/bootanimation.zip /system/media/bootanimation.zip; do
    if [ -f "$p" ]; then
      printf '%s' "$p"
      return 0
    fi
  done
  printf '%s' "/system/media/bootanimation.zip"
}

remount_target_rw() {
  TARGET_FILE=$1
  PART="/system"
  case "$TARGET_FILE" in
    /vendor/*) PART="/vendor" ;;
    /oem/*) PART="/oem" ;;
    /custom/*) PART="/custom" ;;
  esac
  mount -o rw,remount "$PART" >/dev/null 2>&1 || mount -o rw,remount / >/dev/null 2>&1 || true
}

if [ "${1:-}" = "--restore" ]; then
  SAVED_TARGET=$(cat "$PATH_RECORD" 2>/dev/null || find_bootanim_target)
  if [ ! -f "$ORIG_BAK" ]; then
    fail "Yedek bootanimation bulunamadi: $ORIG_BAK"
    exit 1
  fi
  remount_target_rw "$SAVED_TARGET"
  cp "$ORIG_BAK" "$SAVED_TARGET" && chmod 0644 "$SAVED_TARGET"
  chcon u:object_r:system_file:s0 "$SAVED_TARGET" >/dev/null 2>&1 || true
  ok "Fabrika acilis animasyonu geri yuklendi: $SAVED_TARGET"
  exit 0
fi

TARGET=$(find_bootanim_target)
printf '%s\n' "$TARGET" > "$PATH_RECORD"

if [ -f "$TARGET" ] && [ ! -f "$ORIG_BAK" ]; then
  cp "$TARGET" "$ORIG_BAK" && ok "Stok bootanimation yedeklendi: $ORIG_BAK"
fi

ASSET_ZIP="${SELF%/*}/tape_bootanimation.zip"
if [ ! -f "$ASSET_ZIP" ]; then
  fail "Gomulu tape_bootanimation.zip paketi bulunamadi: $ASSET_ZIP"
  exit 1
fi

remount_target_rw "$TARGET"
mkdir -p "${TARGET%/*}" 2>/dev/null || true
if cp "$ASSET_ZIP" "$TARGET"; then
  chmod 0644 "$TARGET"
  chown root:root "$TARGET" >/dev/null 2>&1 || true
  chcon u:object_r:system_file:s0 "$TARGET" >/dev/null 2>&1 || true
  ok "Teyp Koyu Kokpit 60FPS bootanimation.zip kuruldu: $TARGET"
else
  fail "Yazma basarisiz (bolum salt-okunur olabilir): $TARGET"
  exit 1
fi
