#!/bin/sh
# Rebuild both edits from scratch: sh build.sh   (needs the Lemo-Opuscar library with its core + music tiers, and ffmpeg 7+)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}
export LIB
[ -f "$LIB/core/render/still.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
PY="$LIB/.venv/bin/python"; mkdir -p "$HERE/out"; cd "$LIB"
for E in reel story; do
  "$PY" "$HERE/music/score.py" $E                                                       # 1. original score → out/score_E.wav
  node core/render/events.mjs "$HERE" --q edit=$E --size 1080x1920 --out "$HERE/out/events_$E.json"   # 2. timeline
  "$PY" "$HERE/mix.py" $E                                                               # 3. foley + ambience + score → out/mix_E.wav
  node "$HERE/tools/video_png.mjs" "$HERE" --q edit=$E --size 1080x1920 --fps 30 --workers 4 --out "$HERE/out/video_$E.mp4"
done
sh core/render/mux.sh "$HERE/out/video_reel.mp4" "$HERE/out/mix_reel.wav" "$HERE/pasticceria_natale_30s.mp4" 30 0      # −14 LUFS
sh core/render/mux.sh "$HERE/out/video_story.mp4" "$HERE/out/mix_story.wav" "$HERE/pasticceria_natale_15s_story.mp4" 30 0
ffmpeg -v error -y -ss 28 -i "$HERE/pasticceria_natale_30s.mp4" -frames:v 1 "$HERE/cover.png"                        # cover
