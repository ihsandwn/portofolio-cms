#!/usr/bin/env bash
# Bot memainkan enam mode satu game anak, tiga Chrome sekaligus. Pakai: HASIL=folder bash bot-anak.sh rimba
# Perlu csp.mjs menyala di port 8124. Mode 0-3 di ukuran laptop, mode 4-5 di ukuran HP tegak dengan tingkat 5-7 tahun.
cd "$(dirname "$0")"; G=$1; export HASIL="${HASIL:-$TEMP}"
MODE=0,1 node chrome.mjs $G.js 1280 720 > "$HASIL/$G-1.txt" 2>&1 & A=$!
MODE=2,3 node chrome.mjs $G.js 1280 720 > "$HASIL/$G-2.txt" 2>&1 & B=$!
MODE=4,5 LEVEL=1 node chrome.mjs $G.js 390 844 > "$HASIL/$G-3.txt" 2>&1 & C=$!
wait $A $B $C; cat "$HASIL/$G"-[123].txt; cd "$HASIL"
A=(); for m in 0-1 0-3 1-2 1-4 2-1 2-3 3-2 3-4; do A+=(-i $G-1280-m$m.jpg); done
ffmpeg -v error -y "${A[@]}" -filter_complex "$(for i in 0 1 2 3 4 5 6 7; do printf "[$i]scale=640:-1[s$i];"; done)[s0][s1][s2][s3][s4][s5][s6][s7]xstack=8:layout=0_0|w0_0|0_h0|w0_h0|0_h0+h1|w0_h0+h1|0_h0+h1+h2|w0_h0+h1+h2" lembar-1280.jpg
A=(); for m in 4-1 4-2 4-4 5-1 5-2 5-4; do A+=(-i $G-390-m$m.jpg); done
ffmpeg -v error -y "${A[@]}" -filter_complex hstack=6,scale=1800:-1 lembar-390.jpg
