#!/bin/sh
# Rebuild the film from scratch: sh build.sh   (needs the Lemo-Opuscar library with its core + music tiers, and ffmpeg 7+)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
PY="$LIB/.venv/bin/python"; NAME=lov-ferments
cd "$LIB"
"$PY" "$HERE/music/score.py"                                                    # 1. original score → out/score.wav
node core/render/events.mjs "$HERE" --size 1080x1920                           # 2. timeline → events.json
"$PY" "$HERE/mix.py"                                                           # 3. foley + ambience + score → out/mix.wav
node "$HERE/tools/video_png.mjs" "$HERE" --size 1080x1920 --fps 24 --workers 4 --out "$HERE/out/video.mp4"   # 4. frames
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 0                       # 5. master, −14 LUFS, no added grain
node core/render/still.mjs "$HERE" 22.6 --size 1080x1920 --out "$HERE/out/still" --prefix po_ && cp "$HERE/out/still/po_22.6.jpg" "$HERE/poster.jpg"
