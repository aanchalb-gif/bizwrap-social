#!/bin/bash
# Usage: contact_sheet.sh out.jpg cell_px cols img1 img2 ...  -> one tiled image for quick review
out=$1; cell=$2; cols=$3; shift 3
args=(); for f in "$@"; do args+=(-i "$f"); done
n=$#; fc=""; L=""
for ((i=0;i<n;i++)); do fc+="[$i:v]scale=${cell}:${cell}:force_original_aspect_ratio=decrease,pad=${cell}:${cell}:(ow-iw)/2:(oh-ih)/2:white[v$i];"; done
for ((i=0;i<n;i++)); do fc+="[v$i]"; L+="$(( (i%cols)*cell ))_$(( (i/cols)*cell ))|"; done
if [ "$n" -eq 1 ]; then fc="[0:v]scale=${cell}:${cell}:force_original_aspect_ratio=decrease"; else fc+="xstack=inputs=${n}:layout=${L%|}:fill=white"; fi
$(command -v /opt/homebrew/bin/ffmpeg || command -v ffmpeg) -loglevel error -y "${args[@]}" -filter_complex "$fc" -frames:v 1 "$out"
