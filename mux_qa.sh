#!/bin/bash
# Mux the rendered silent video with the real mix and run QA.
# Usage: mux_qa.sh <silent_video.mp4> <out_final.mp4>
# Paths are relative to this script, so it works from a repo clone anywhere.
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
SILENT="$1"; FINAL="$2"
MIX="$ROOT/audio/mix.wav"
[ -f "$MIX" ] || { echo "ERROR: $MIX not built yet — build the audio mix first (see NOTES.md)"; exit 1; }
ffmpeg -y -v error -i "$SILENT" -i "$MIX" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest "$FINAL"
echo "muxed -> $FINAL"
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate -of default=nw=1 "$FINAL"
mkdir -p "$ROOT/out/mississippi/qa"
python3 "$ROOT/remotion/scripts/short_qa.py" "$FINAL" "$ROOT/out/mississippi/qa" "$ROOT/shots.json"
