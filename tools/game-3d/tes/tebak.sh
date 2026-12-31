#!/usr/bin/env bash
# Semua tes Tebak Gaya: aturan main, lalu empat tes browser di bawah CSP asli. Pakai: bash tebak.sh [layar|kamera]
# Tes kamera dijalankan terpisah dari tes layar, karena pelacak badan butuh CPU yang longgar. Tiap bagian sekitar satu menit.
# Butuh Node 22+ dan Chrome. Lokasi lain: CHROME=/path/ke/chrome. Hasil foto: folder HASIL (bawaan: ./hasil, diabaikan git).
cd "$(dirname "$0")" || exit 1; export HASIL="${HASIL:-$PWD/hasil}"; mkdir -p "$HASIL"; gagal=0
node tebak-aturan.mjs || exit 1
if ! curl -s -o /dev/null --max-time 2 http://127.0.0.1:8124/games/bersama.css; then node csp.mjs & S=$!; trap 'kill $S' EXIT; sleep 1; fi
bersama() { # jalankan bersamaan, lalu tampilkan hasilnya berurutan
  local d t daftar=(); for t in "$@"; do node chrome.mjs $t > "$HASIL/${t// /-}.txt" 2>&1 & daftar+=("$!:$t"); done
  for d in "${daftar[@]}"; do t=${d#*:}; wait "${d%%:*}" || gagal=1; echo "== $t"; cat "$HASIL/${t// /-}.txt"; done
}
[ "$1" = kamera ] || bersama "tebak-pc.js 1280 720" "tebak-hp.js 390 844" "tebak-hp.js 844 390"
[ "$1" = layar ] || bersama "tebak-kamera.js 1280 720"
exit $gagal
