#!/usr/bin/env bash
# Tes ketahanan ketiga game: kebocoran memori dan race condition. Pakai: bash ketahanan.sh [bocor|balapan|telemetri]
# telemetri berjalan 75 detik, karena pustaka pelacak baru mencoba mengirim statistik setelah satu menit.
# Butuh Node 22+ dan Chrome. Lokasi lain: CHROME=/path/ke/chrome.
cd "$(dirname "$0")" || exit 1; export HASIL="${HASIL:-$PWD/hasil}"; mkdir -p "$HASIL"; gagal=0
if ! curl -s -o /dev/null --max-time 2 http://127.0.0.1:8124/games/bersama.css; then node csp.mjs & S=$!; trap 'kill $S' EXIT; sleep 1; fi
if [ -z "$1" ] || [ "$1" = bocor ]; then
  daftar=(); for g in warung-berdua sehati tebak-gaya; do GAME=$g node chrome.mjs bocor.js > "$HASIL/bocor-$g.txt" 2>&1 & daftar+=("$!:$g"); done
  for d in "${daftar[@]}"; do wait "${d%%:*}" || gagal=1; cat "$HASIL/bocor-${d#*:}.txt"; done
fi
if [ -z "$1" ] || [ "$1" = balapan ]; then node chrome.mjs balapan.js || gagal=1; fi
if [ -z "$1" ] || [ "$1" = lambat ]; then LAMA=2200 node chrome.mjs lambat.js 390 844 || gagal=1; fi
if [ -z "$1" ] || [ "$1" = telemetri ]; then
  if ! node chrome.mjs telemetri.js 1280 720 "--log-net-log=$HASIL/jaringan.json"; then gagal=1
  elif grep -q 'odml.pa.googleapis.com' "$HASIL/jaringan.json"; then echo "GAGAL pelacak menghubungi Google"; gagal=1
  else echo "LOLOS pelacak tidak menghubungi server luar"; fi
fi
exit $gagal
