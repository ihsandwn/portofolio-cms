#!/usr/bin/env bash
# Semua tes Warung Berdua: aturan main, lalu tiga tes browser bersamaan di bawah CSP asli. Sekitar 45 detik.
# Butuh Node 22+ dan Chrome. Lokasi lain: CHROME=/path/ke/chrome. Hasil foto: folder HASIL (bawaan: ./hasil, diabaikan git).
cd "$(dirname "$0")" || exit 1; export HASIL="${HASIL:-$PWD/hasil}"; mkdir -p "$HASIL"
node aturan.mjs || exit 1
if ! curl -s -o /dev/null --max-time 2 http://127.0.0.1:8124/games/warung.js; then node csp.mjs & S=$!; trap "kill $S" EXIT; sleep 1; fi
node chrome.mjs pc.js & A=$!; node chrome.mjs hp-kamera.js 390 844 & B=$!; node chrome.mjs keluarga.js 844 390 & C=$!; wait $A && wait $B && wait $C
