#!/usr/bin/env bash
# تجهيز جهاز جديد: كلود ثانٍ، أو Codex، أو حاوية فارغة. يثبّت الناقص وحده، ويُعاد بلا ضرر. كله مجاني.
#   bash tools/setup.sh           أدوات الاستوديو واختباراتها
#   bash tools/setup.sh scenes    ومعها محرّك المشاهد Blender (بايثون 3.13، ونحو ١٫٥ غ.ب)
#   bash tools/setup.sh all       كل ما يعمله الجهاز الأول: المحرّك، ثم الذاكرة المشتركة، ثم مواد الإنتاج من Drive، ثم فحص كل قدرة.
#                                 يلزمه نحو ١٥ غ.ب فارغة. وإن انقطع يُعاد كما هو: يكمل من حيث وقف
set -uo pipefail
cd "$(dirname "$0")/.."; PY=${PYTHON:-python3}; bad=0; want=${1:-}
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
# المتصفّح: على حاوية كلود موجود. لا يُنزَّل غيره إلا إن لم تُفتح به صفحة فعلاً. وبلا صلاحية مدير يُنزَّل وحده بلا مكتباته
page() { "$PY" -c 'import access, sys; ok, why = access.browser(); print(why); sys.exit(not ok)'; }
page >/dev/null 2>&1 || { "$PY" -m playwright install --with-deps chromium >/dev/null 2>&1; page >/dev/null 2>&1; } || { "$PY" -m playwright install chromium >/dev/null 2>&1; page; } || miss "متصفّح Chromium"

# محرّك المشاهد لا يعمل إلا ببايثون 3.13. حيث لا يوجد، ولا صلاحية لتثبيته، يأتي من conda-forge بأداة واحدة مثبّتة ببصمتها
MM=https://conda.anaconda.org/conda-forge/linux-64/micromamba-2.10.0-1.tar.bz2 MMSUM=ac4e93e4e20c41525042e7c789efc6a3a615a954dfed52afebe83ddafe4199ad; SIDE="$HOME/.local/share/studio-conda"
side() {   # side ENV PACKAGES…: بيئة جانبية بلا صلاحية مدير
  local t to="$SIDE/$1"; shift
  if [ ! -x "$SIDE/micromamba" ]; then
    mkdir -p "$SIDE" && t=$(mktemp -d) || return 1
    curl -fsSL --retry 3 -o "$t/m.tar.bz2" "$MM" && echo "$MMSUM  $t/m.tar.bz2" | sha256sum -c --quiet - && "$PY" -I -c 'import sys, tarfile; f = tarfile.open(sys.argv[1]).extractfile("bin/micromamba"); open(sys.argv[2], "wb").write(f.read())' "$t/m.tar.bz2" "$SIDE/micromamba" && chmod +x "$SIDE/micromamba" || { rm -rf "$t"; return 1; }
    rm -rf "$t"
  fi
  MAMBA_ROOT_PREFIX="$SIDE/root" "$SIDE/micromamba" create -y -q -p "$to" --override-channels -c conda-forge "$@" >/dev/null && rm -rf "$SIDE/root/pkgs"
}
py13() {
  local p
  for p in python3.13 "$PY" "$HOME"/.pyenv/versions/3.13*/bin/python "$SIDE/py/bin/python"; do
    p=$(command -v "$p" 2>/dev/null) && "$p" -c 'import sys, venv, ensurepip; sys.exit(sys.version_info[:2] != (3, 13))' 2>/dev/null && { echo "$p"; return; }
  done
  side py python=3.13 >&2 && echo "$SIDE/py/bin/python"
}
XLIBS="libx11-6 libxrender1 libxfixes3 libxi6 libxkbcommon0 libxext6 libsm6 libice6 libgl1"
engine() {
  local e=lux/env/bin/python py site; try() { $e -c 'import bpy, contourpy, cv2, fontTools, scipy, segno, shapely, skimage, uharfbuzz, zxingcpp'; }
  [ "$(uname -s) $(uname -m)" = "Linux x86_64" ] || { say "محرّك المشاهد: لا نسخة منه لهذا المعالج ($(uname -m)). يلزم جهاز x86_64"; return 1; }
  if ! $e -c '' 2>/dev/null; then
    [ "$(df -Pm . | awk 'NR==2{print $4}')" -ge 2500 ] || { say "محرّك المشاهد: القرص لا يكفي (يلزمه نحو ٢٫٥ غ.ب أثناء التركيب)"; return 1; }
    py=$(py13) && [ -n "$py" ] || { say "محرّك المشاهد: تعذّر بايثون 3.13"; return 1; }
    "$py" -m venv --clear lux/env || return 1
  fi
  try 2>/dev/null && return
  lux/env/bin/pip install --quiet --disable-pip-version-check --no-cache-dir -r lux/requirements.txt || return 1
  try 2>/dev/null && return
  # المكتبات الرسومية التي يفتحها Blender ولو بلا شاشة: من مدير الحزم، وإلا فمن conda-forge وصلاتٍ داخل مجلده
  if root apt-get update -qq 2>/dev/null; then root apt-get install -y -qq $XLIBS >/dev/null 2>&1; try 2>/dev/null && return; fi
  side x xorg-libx11 xorg-libxrender xorg-libxfixes xorg-libxi xorg-libxext xorg-libsm xorg-libice libxkbcommon libgl libglx || return 1
  site=$($e -c 'import sysconfig; print(sysconfig.get_path("platlib"))')/bpy/lib
  for f in "$SIDE"/x/lib/lib{X11,Xrender,Xfixes,Xi,Xext,xkbcommon,SM,ICE,GL,GLX,GLdispatch,xcb,Xau,Xdmcp,bsd,md,uuid}.so.*; do [ -e "$f" ] && [ ! -e "$site/$(basename "$f")" ] && ln -s "$f" "$site/"; done
  try
}
[ "$want" != all ] || "$PY" -c 'import cv2, fontTools, scipy, segno, shapely, zxingcpp' 2>/dev/null || pip opencv-python-headless fonttools scipy segno shapely zxing-cpp || miss "حزم القياس لبايثون"
case "$want" in scenes|all) engine || miss "محرّك المشاهد: لا صور ولا أفلام من هذا الجهاز قبله";; esac
[ "$want" != all ] || "$PY" tools/sfx.py setup || miss "مؤثرات الأفلام (tools/sfx.py)"
[ "$want" != all ] || "$PY" tools/music.py setup || miss "موسيقى الأفلام (tools/music.py)"
if [ "$want" = all ]; then
  for v in GDRIVE_CLIENT_ID GDRIVE_CLIENT_SECRET GDRIVE_REFRESH_TOKEN; do [ -n "${!v:-}" ] || miss "$v في متغيّرات بيئة هذا الجهاز (docs/Together.md، والقيمة لا تُكتب في المحادثة)"; done
  if [ -n "${GDRIVE_CLIENT_ID:-}" ] && [ -n "${GDRIVE_CLIENT_SECRET:-}" ] && [ -n "${GDRIVE_REFRESH_TOKEN:-}" ]; then
    "$PY" together.py join && "$PY" tools/equip.py || bad=1
  fi
fi
# node وُضع في مجلد المستخدم: يُكتب مساره في ملفّي بدء الصدفة، فتجده كل جلسة ومهمة بعدها
[ -z "$path" ] || for f in "$HOME/.profile" "$HOME/.bashrc"; do grep -qsF "$path:" "$f" || printf '\nexport PATH="%s:$PATH"\n' "$path" >> "$f"; done
if [ $bad != 0 ]; then say "الباقي يعمل. راجع الناقص أعلاه، ثم أعد الأمر نفسه."; elif [ "$want" = all ]; then say "الجهاز جاهز لكل شيء. الخطوة التالية: اقرأ studio-state/studio-overview/plans/START.md"; else say "الجهاز جاهز. الخطوة التالية: $PY together.py join"; fi
exit $bad
