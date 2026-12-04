#!/bin/sh
# Rebuild the reel: sh build.sh   (needs the Lemo-Opuscar library with the voice and music tiers, the vcsl + freepats sample packs, ffmpeg 7+)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}; export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
PY="$LIB/.venv/bin/python"; NAME=greglopez_reel_20s
cd "$LIB"
"$PY" core/tts/tts.py "$HERE/lines.json" "$HERE/voices"                                       # 1. voice (Kokoro em_alex, es)
"$PY" "$HERE/music/score.py"                                                                  # 2. score → out/score.wav
node core/render/events.mjs "$HERE" --size 1080x1920 --out "$HERE/out/events.json"           # 3. timeline
"$PY" "$HERE/mix.py"                                                                         # 4. voice + foley + ducked music → out/mix.wav
node core/render/video.mjs "$HERE" --size 1080x1920 --fps 24 --workers 4 --out "$HERE/out/video.mp4"   # 5. frames
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 0                  # 6. master, −14 LUFS, no grain
