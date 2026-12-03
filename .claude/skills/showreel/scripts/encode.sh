#!/usr/bin/env bash
# Encodes <outDir>/work/frames/*.jpg + <outDir>/work/music.wav into
# <outDir>/showreel.mp4, with <outDir>/poster.jpg baked in as frame 0.
#
#   bash encode.sh <outDir> <posterFrameIndex> [fps=30]
#
# ffmpeg: uses $FFMPEG, then PATH, then a static build from
# `uv run --with imageio-ffmpeg` (cached by uv; nothing installed system-wide).
set -euo pipefail

OUT=${1:?usage: encode.sh <outDir> <posterFrameIndex> [fps]}
POSTER=${2:?poster frame index required}
FPS=${3:-30}
FRAMES="$OUT/work/frames"

if [[ -n "${FFMPEG:-}" ]]; then FF=$FFMPEG
elif command -v ffmpeg >/dev/null; then FF=ffmpeg
else FF=$(uv run --quiet --with imageio-ffmpeg python3 -c 'import imageio_ffmpeg as f; print(f.get_ffmpeg_exe())')
fi

COUNT=$(ls "$FRAMES" | grep -c '\.jpg$')
POSTER_FILE=$(printf '%s/%04d.jpg' "$FRAMES" "$POSTER")
[[ -f "$POSTER_FILE" ]] || { echo "no frame $POSTER_FILE" >&2; exit 1; }

# Poster: keep the original first frame, then replace it (not insert), so the
# duration and audio sync are unchanged.
cp "$POSTER_FILE" "$OUT/poster.jpg"
[[ -f "$OUT/work/frame0-original.jpg" ]] || cp "$FRAMES/0000.jpg" "$OUT/work/frame0-original.jpg"
cp "$POSTER_FILE" "$FRAMES/0000.jpg"

DURATION=$(awk "BEGIN { printf \"%.3f\", $COUNT / $FPS }")
# JPEG frames are full range; convert to TV range BT.709 so browsers don't
# show them washed out (yuvj420p).
"$FF" -loglevel error -y -framerate "$FPS" -i "$FRAMES/%04d.jpg" -i "$OUT/work/music.wav" \
  -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p" \
  -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:v libx264 -preset slow -crf 20 -c:a aac -b:a 192k -t "$DURATION" \
  -movflags +faststart "$OUT/showreel.mp4"

GOT=$("$FF" -i "$OUT/showreel.mp4" -map 0:v -c copy -f null - 2>&1 | grep -o 'frame= *[0-9]*' | tail -1 | tr -dc 0-9)
echo "showreel.mp4: $GOT frames (expected $COUNT), ${DURATION}s, $(du -h "$OUT/showreel.mp4" | cut -f1)"
[[ "$GOT" == "$COUNT" ]] || { echo "frame count mismatch" >&2; exit 1; }
