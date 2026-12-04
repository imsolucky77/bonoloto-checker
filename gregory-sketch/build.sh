#!/bin/sh
# Rebuild: sh build.sh   (needs the Lemo-Opuscar library with voice + music tiers, the vcsl + freepats sample packs, ffmpeg 7+)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}; export LIB
PY="$LIB/.venv/bin/python"; NAME=gregory_gracia_a_todo_color
export LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}   # the page is composited in WebGL
sh "$HERE/tools/fonts.sh"
cd "$LIB"
"$PY" core/tts/tts.py "$HERE/lines.json" "$HERE/voices"
node core/render/events.mjs "$HERE" --size 1080x1920 --out "$HERE/out/events.json"
"$PY" "$HERE/music/score.py"
"$PY" "$HERE/mix.py"
node core/render/video.mjs "$HERE" --size 1080x1920 --fps 24 --workers 4 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 0
