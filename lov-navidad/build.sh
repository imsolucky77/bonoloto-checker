#!/bin/sh
# Rebuild the film from scratch: sh build.sh   (needs the Lemo-Opuscar library with its core + music tiers, and ffmpeg 7+)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}
export LIB
export LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}   # cloud VMs drop GPU WebGL contexts
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
PY="$LIB/.venv/bin/python"; NAME=lov_recargate_30s
cd "$LIB"
"$PY" "$HERE/music/score.py"                                                                   # 1. original score → out/score.wav
node core/render/events.mjs "$HERE" --size 1080x1920 --out "$HERE/out/events.json"            # 2. timeline
"$PY" "$HERE/mix.py"                                                                          # 3. foley + ambience + score → out/mix.wav
node "$HERE/tools/video_png.mjs" "$HERE" --size 1080x1920 --fps 24 --workers 4 --out "$HERE/out/video.mp4"   # 4. frames
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 0                       # 5. master, −14 LUFS
node core/render/still.mjs "$HERE" 28 --size 1080x1920 --out "$HERE/out/still" --prefix cv_                  # 6. cover
ffmpeg -v error -y -i "$HERE/$NAME.mp4" -c:v libx264 -preset slow -crf 22 -maxrate 12M -bufsize 24M -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart "$HERE/${NAME}_instagram.mp4"   # 7. Instagram upload size
