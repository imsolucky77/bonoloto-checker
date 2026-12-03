#!/bin/sh
# Rebuild the film from scratch: sh build.sh   (needs the Lemo-Opuscar library with its core + music tiers, and ffmpeg 7+)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
PY="$LIB/.venv/bin/python"; NAME=promo_pasticceria_v1
cd "$LIB"
"$PY" "$HERE/music/score.py"                                                    # 1. original score → out/score.wav
node core/render/events.mjs "$HERE" --size 1080x1920                           # 2. timeline → events.json
"$PY" "$HERE/mix.py"                                                           # 3. foley + ambience + score → out/mix.wav
node "$HERE/tools/video_png.mjs" "$HERE" --size 1080x1920 --fps 30 --workers 4 --out "$HERE/out/video.mp4"   # 4. frames
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 30 0                       # 5. master, −14 LUFS
node core/render/still.mjs "$HERE" 41.5 --size 1080x1920 --out "$HERE/out/still" --prefix po_                 # 6. cover
"$PY" -c "from PIL import Image; Image.open('$HERE/out/still/po_41.5.jpg').save('$HERE/cover.png')"
