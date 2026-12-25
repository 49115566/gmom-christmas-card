#!/usr/bin/env bash
# Render the MIDI arrangement to a warm, mastered MP3 using TiMidity++ and ffmpeg.
# Usage: bash tools/render_music.sh
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p tools/build public/audio
SF2="${SF2:-/usr/share/sounds/sf2/FluidR3_GM.sf2}"

timidity -Ow -o tools/build/card-score-raw.wav -s 44100 -A 90 \
  -EFreverb=f,88 -EFchorus=n,24 -EFresample=1 \
  --output-stereo -F "$SF2" tools/build/card-score.mid 2>&1 | tail -2 || true

if [ ! -f tools/build/card-score-raw.wav ]; then
  timidity -Ow -o tools/build/card-score-raw.wav -s 44100 tools/build/card-score.mid
fi

# Gentle room glue, trim to exactly 114 s, fade tail, loudness target -16 LUFS.
ffmpeg -y -hide_banner -loglevel error -i tools/build/card-score-raw.wav \
  -af "aformat=channel_layouts=stereo,highpass=f=28,equalizer=f=220:t=q:w=1.0:g=1.5,equalizer=f=3200:t=q:w=1.2:g=-1.2,aecho=0.8:0.72:55|110:0.22|0.12,atrim=0:114,afade=t=in:st=0:d=0.6,afade=t=out:st=111.6:d=2.4,loudnorm=I=-17:TP=-2:LRA=11" \
  -ar 44100 -ac 2 -c:a libmp3lame -b:a 192k public/audio/silent-night.mp3

ffprobe -v error -show_entries format=duration,bit_rate -of default=nw=1 public/audio/silent-night.mp3
ls -lh public/audio/silent-night.mp3
