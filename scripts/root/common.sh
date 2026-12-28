# Shared helpers for the KC97 / x20gc_j01_kte root scripts. Sourced, never run directly.
# Compatible with Android 8.0 / 9.0 mksh + toybox (zero bashisms, zero dash-c flags on su).
PKG=com.teyptus.app
YTM=com.google.android.apps.youtube.music
METROLIST=com.metrolist.music
HOME_ACT=$PKG/$PKG.HomeActivity
LISTENER=$PKG/$PKG.MediaWatcher
A11Y=$PKG/$PKG.TusService
STATE=${TAPE_STATE:-/data/local/tmp/tape}
OUT=${TAPE_OUT:-/sdcard/TeypTus}
DIAG=${TAPE_DIAG:-/sdcard/Tape_Diagnostics}
BACKUP=${TAPE_BACKUP:-/sdcard/tape_backup}
KSYS=${TAPE_KSYS:-/ksys/etc}
NL='
'

log()  { echo "$*"; }
ok()   { echo "[TAMAM] $*"; }
skip() { echo "[ATLANDI] $*"; }
warn() { echo "[DİKKAT] $*"; }
fail() { echo "[HATA] $*"; }
die()  { echo "[HATA] $*"; exit 1; }

# Elevates cleanly using AOSP su (uid 0 arg or stdin pipe) with ZERO '-c' flags.
need_root() {
  if [ "$(id -u)" = 0 ]; then
    setenforce 0 >/dev/null 2>&1 || true
    umask 022
    mkdir -p "$STATE" "$DIAG" "$BACKUP" 2>/dev/null
    chmod 700 "$STATE" 2>/dev/null
    return 0
  fi
  [ -n "$TAPE_SU" ] && die "Root alınamadı."
  export TAPE_SU=1
  if [ "$(su 0 id -u 2>/dev/null </dev/null)" = 0 ]; then
    exec su 0 env TAPE_SU=1 sh "$SELF" "$@"
  fi
  if [ "$(printf 'id -u\nexit\n' | su 2>/dev/null | tr -d '\r ')" = 0 ]; then
    printf 'TAPE_SU=1 sh "%s" %s\nexit\n' "$SELF" "$*" | exec su
  fi
  die "Root alınamadı: su yok ya da izin vermedi."
}

installed() { pm path "$1" >/dev/null 2>&1; }
is_disabled() { pm list packages -d | grep -qx "package:$1"; }

# Hardware safety whitelist: PROTECT (core hardware bridges & media), SAFE (reversible bloat freeze), REVIEW (manual).
classify() {
  case "$1" in
    com.kte.floatbar) echo SAFE ;;
    $PKG|com.teyptus.*|android|com.kte.*|com.qf.*|com.syu.*|com.microntek.*|com.tw.*|com.ts.*) echo PROTECT ;;
    com.mediatek.mtklogger|com.mediatek.mtklogger.*|com.debug.loggerui|com.adups.*|com.redstone.ota.*) echo SAFE ;;
    com.mediatek.*) echo PROTECT ;;
    com.android.egg|com.android.dreams.*|com.android.wallpaper.livepicker|com.android.printspooler|com.android.printservice.*|com.android.bips) echo SAFE ;;
    com.android.email|com.android.exchange|com.android.quicksearchbox|com.android.bookmarkprovider|com.android.traceur|com.android.music) echo SAFE ;;
    com.google.android.apps.tachyon|com.google.android.videos|com.google.android.music|com.google.android.apps.magazines|com.google.android.apps.plus) echo SAFE ;;
    com.google.android.play.games|com.google.android.apps.books|com.google.android.keep|com.google.android.apps.cloudprint|com.google.android.printservice.*) echo SAFE ;;
    com.google.android.feedback|com.google.android.apps.wellbeing|com.google.android.apps.docs*) echo SAFE ;;
    com.autonavi.*|com.baidu.BaiduMap*|com.baidu.netdisk|com.baidu.searchbox|com.tencent.qqmusic*|com.tencent.qqlive*|com.tencent.news) echo SAFE ;;
    com.kugou.*|cn.kuwo.*|com.netease.cloudmusic|com.netease.newsreader*|com.qiyi.*|com.youku.*|com.ximalaya.*|com.sohu.*) echo SAFE ;;
    com.android.launcher*|com.android.calendar|com.android.deskclock|com.android.gallery3d|com.android.musicfx|com.android.stk|com.android.mms|com.android.contacts|com.android.dialer|com.android.camera*) echo REVIEW ;;
    com.android.*|com.google.android.gms*|com.google.android.gsf*|com.google.android.webview|com.google.android.ext.*|com.google.android.packageinstaller) echo PROTECT ;;
    com.google.android.inputmethod.*|com.google.android.tts|com.google.android.googlequicksearchbox|$YTM|$METROLIST|com.google.android.youtube|com.ffd.dsp*) echo PROTECT ;;
    *) echo REVIEW ;;
  esac
}

other_homes() {
  cmd package query-activities -a android.intent.action.MAIN -c android.intent.category.HOME 2>/dev/null \
    | sed -n 's/^ *packageName=//p' | sort -u | grep -vx -e "$PKG" -e com.android.settings
}
home_now() {
  cmd package resolve-activity -a android.intent.action.MAIN -c android.intent.category.HOME 2>/dev/null \
    | sed -n 's/^ *packageName=//p' | head -n 1
}

save_setting() {
  grep -q "^$1 $2 " "$STATE/settings" 2>/dev/null || echo "$1 $2 $(settings get "$1" "$2")" >> "$STATE/settings"
  mkdir -p "$BACKUP" 2>/dev/null
  grep -q "^$1 $2 " "$BACKUP/settings.bak" 2>/dev/null || echo "$1 $2 $(settings get "$1" "$2")" >> "$BACKUP/settings.bak"
}
put_setting() { save_setting "$1" "$2"; settings put "$1" "$2" "$3"; }
restore_setting() {
  old=$(sed -n "s/^$1 $2 //p" "$STATE/settings" 2>/dev/null | head -n 1)
  [ -z "$old" ] && old=$(sed -n "s/^$1 $2 //p" "$BACKUP/settings.bak" 2>/dev/null | head -n 1)
  [ -z "$old" ] && return 1
  if [ "$old" = null ]; then settings delete "$1" "$2" >/dev/null; else settings put "$1" "$2" "$old"; fi
  if [ -f "$STATE/settings" ]; then
    grep -v "^$1 $2 " "$STATE/settings" > "$STATE/settings.new"; mv "$STATE/settings.new" "$STATE/settings"
  fi
}

arm_undo() {
  id=$$; echo "$id" > "$STATE/pending"
  export TAPE_ID=$id TAPE_WAIT=$1 TAPE_ARG=$2 TAPE_PENDING=$STATE/pending TAPE_RESTORE=${SELF%/*}/restore_kc97.sh
  setsid sh -c 'echo $$ > /acct/cgroup.procs; sleep "$TAPE_WAIT"; [ "$(cat "$TAPE_PENDING")" = "$TAPE_ID" ] && sh "$TAPE_RESTORE" "$TAPE_ARG"' >/dev/null 2>&1 </dev/null &
  warn "$1 saniye içinde onaylanmazsa değişiklik kendiliğinden geri alınır."
  echo "Onay: sh ${SELF%/*}/restore_kc97.sh --keep"
}
