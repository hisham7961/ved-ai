#!/usr/bin/env bash
# تجهيز جهاز جديد: كلود ثانٍ، أو Codex، أو حاوية فارغة. يثبّت الناقص وحده، ويُعاد بلا ضرر. كله مجاني.
#   bash tools/setup.sh           أدوات الاستوديو واختباراتها
#   bash tools/setup.sh scenes    ومعها محرّك المشاهد Blender (بايثون 3.13، ونحو ١٫٥ غ.ب)
set -uo pipefail
cd "$(dirname "$0")/.."; PY=${PYTHON:-python3}; bad=0
say() { printf '%s\n' "$*"; }
miss() { say "ناقص: $*"; bad=1; }
root() { if [ "$(id -u)" = 0 ]; then "$@"; elif command -v sudo >/dev/null; then sudo -n "$@"; else return 1; fi; }
pip() { "$PY" -m pip install --quiet --disable-pip-version-check "$@" 2>/dev/null || "$PY" -m pip install --quiet --disable-pip-version-check --break-system-packages "$@"; }

"$PY" -c 'import sys; sys.exit(sys.version_info < (3, 11))' || { miss "بايثون 3.11 أو أحدث"; exit 1; }
"$PY" -c 'import PIL, numpy, playwright' 2>/dev/null || pip pillow numpy playwright || miss "حزم بايثون: pillow numpy playwright"
get() { command -v "$1" >/dev/null || { root apt-get update -qq && root apt-get install -y -qq "$1" >/dev/null; } 2>/dev/null; command -v "$1" >/dev/null; }
for t in ffmpeg git; do get $t || miss "$t"; done
get age || say "بلا age: لا تُحفظ جلسة دخول مشفّرة من هذا الجهاز، وكل ما عداها يعمل"

# node من موقعه الرسمي حين لا يوجد: بلا صلاحية مدير، وبالنسخة التي جُرّبت عليها اختباراتنا، وببصمتها المنشورة
NODE=v22.23.5; path=
node_new() { command -v npm >/dev/null && node -e 'process.exit(+(process.versions.node.split(".")[0] < 20))' 2>/dev/null; }
node_get() {
  local a sum f t to n
  case "$(uname -s) $(uname -m)" in
    "Linux x86_64") a=x64; sum=c54118104acc524633b5abe106bbf44a53126ec8b4e5fa105cb92b5d7de8a1a1;;
    "Linux aarch64") a=arm64; sum=8bd3dc69eee8f3f226315a80d7d1d4faccf217a4c8fae500168ac2e38f3bdba3;;
    *) return 1;;
  esac
  f=node-$NODE-linux-$a; t=$(mktemp -d) || return 1; mkdir -p "$HOME/.local/share"
  curl -fsSL --retry 3 -o "$t/n.tar.gz" "https://nodejs.org/dist/$NODE/$f.tar.gz" && echo "$sum  $t/n.tar.gz" | sha256sum -c --quiet - && tar -xzf "$t/n.tar.gz" -C "$HOME/.local/share" || { rm -rf "$t"; return 1; }
  rm -rf "$t"; to=/usr/local/bin; [ -w $to ] || { to=$HOME/.local/bin; mkdir -p "$to"; }
  for n in node npm npx; do ln -sf "$HOME/.local/share/$f/bin/$n" "$to/$n"; done
  case ":$PATH:" in *":$to:"*) ;; *) export PATH="$to:$PATH"; path=$to;; esac
}
node_new || node_get || miss "node 20 أو أحدث ومعه npm"
# حزم الأفلام نحو ٨٠٠ م.ب. جهاز ضيّق لا يصنع فيلماً، فلا يُملأ بها
if [ ! -d motion/node_modules ] && node_new; then
  if [ "$(df -Pm . | awk 'NR==2{print $4}')" -lt 3000 ]; then say "القرص ضيّق: تُركت حزم الأفلام (motion)، وكل ما عداها يعمل"
  else (cd motion && npm ci --no-audit --no-fund --loglevel=error) || miss "حزم motion"; fi
fi
# المتصفّح: على حاوية كلود موجود. لا يُنزَّل غيره إلا إن لم تُفتح به صفحة فعلاً
page() { "$PY" -c 'import access, sys; ok, why = access.browser(); print(why); sys.exit(not ok)'; }
page >/dev/null 2>&1 || { "$PY" -m playwright install --with-deps chromium >/dev/null 2>&1; page; } || miss "متصفّح Chromium"

if [ "${1:-}" = scenes ]; then
  py=$(command -v python3.13 || true); [ -n "$py" ] || miss "بايثون 3.13: محرّك المشاهد لا يعمل بغيره"
  [ -z "$py" ] || [ -x lux/env/bin/python ] || "$py" -m venv lux/env
  [ -z "$py" ] || lux/env/bin/python -c 'import bpy, contourpy, shapely, cv2' 2>/dev/null || lux/env/bin/pip install --quiet pillow numpy contourpy shapely opencv-python-headless bpy==5.3.1 || miss "bpy"
fi
[ -z "$path" ] || say "أضف هذا في أول كل جلسة: export PATH=\"$path:\$PATH\""
[ $bad = 0 ] && say "الجهاز جاهز. الخطوة التالية: $PY together.py join" || say "الباقي يعمل. راجع الناقص أعلاه."
exit $bad
