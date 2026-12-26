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
for t in ffmpeg:ffmpeg age:age git:git; do
  command -v "${t%%:*}" >/dev/null || { root apt-get update -qq && root apt-get install -y -qq "${t##*:}" >/dev/null; } || miss "${t%%:*}"
done
if command -v npm >/dev/null; then [ -d motion/node_modules ] || (cd motion && npm ci --no-audit --no-fund --loglevel=error) || miss "حزم motion"
else miss "node 20 أو أحدث ومعه npm"; fi
# المتصفّح: على حاوية كلود موجود. لا يُنزَّل غيره إلا إن لم تُفتح به صفحة فعلاً
page() { "$PY" -c 'import access, sys; ok, why = access.browser(); print(why); sys.exit(not ok)'; }
page >/dev/null 2>&1 || { "$PY" -m playwright install --with-deps chromium >/dev/null 2>&1; page; } || miss "متصفّح Chromium"

if [ "${1:-}" = scenes ]; then
  py=$(command -v python3.13 || true); [ -n "$py" ] || miss "بايثون 3.13: محرّك المشاهد لا يعمل بغيره"
  [ -z "$py" ] || [ -x lux/env/bin/python ] || "$py" -m venv lux/env
  [ -z "$py" ] || lux/env/bin/python -c 'import bpy, contourpy, shapely, cv2' 2>/dev/null || lux/env/bin/pip install --quiet pillow numpy contourpy shapely opencv-python-headless bpy==5.3.1 || miss "bpy"
fi
[ $bad = 0 ] && say "الجهاز جاهز. الخطوة التالية: $PY together.py join" || say "الباقي يعمل. راجع الناقص أعلاه."
exit $bad
