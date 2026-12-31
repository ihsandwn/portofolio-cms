/*
 * Kata Tebak Gaya. Tiap baris: kata, kategori, dan nama contoh gaya di tebak-contoh.js.
 * MUDAH cocok untuk anak-anak. Tingkat "Campur" memakai semuanya.
 */
const buka = (mudah, s) => s.trim().split('\n').map(b => { const [kata, kategori, gaya] = b.split('|').map(x => x.trim()); return { kata, kategori, gaya, mudah }; });

const MUDAH = buka(true, `
Ayam | Hewan | ayam
Burung | Hewan | burung
Kelinci | Hewan | kelinci
Monyet | Hewan | monyet
Gajah | Hewan | gajah
Ular | Hewan | ular
Kucing | Hewan | kucing
Harimau | Hewan | harimau
Katak | Hewan | katak
Kepiting | Hewan | kepiting
Pinguin | Hewan | pinguin
Buaya | Hewan | buaya
Menyetir mobil | Kegiatan | setir
Berenang | Kegiatan | renang
Menelepon | Kegiatan | telepon
Tidur | Kegiatan | tidur
Sikat gigi | Kegiatan | sikat
Keramas | Kegiatan | keramas
Makan bakso | Kegiatan | makan
Minum | Kegiatan | minum
Membaca buku | Kegiatan | baca
Menulis | Kegiatan | tulis
Menyanyi | Kegiatan | nyanyi
Menari | Kegiatan | joget
Menangis | Kegiatan | nangis
Foto selfie | Kegiatan | selfie
Menyapu lantai | Kegiatan | sapu
Menyisir rambut | Kegiatan | sisir
Menggendong bayi | Kegiatan | gendong
Main gitar | Kegiatan | gitar
Main piano | Kegiatan | piano
Main drum | Kegiatan | drum
Main layangan | Kegiatan | layangan
Naik kuda | Kegiatan | kuda
Naik motor | Kegiatan | motor
Lompat tali | Kegiatan | lompattali
Menyiram tanaman | Kegiatan | siram
Tentara | Pekerjaan | tentara
Polisi lalu lintas | Pekerjaan | polisi
Tinju | Olahraga | tinju
Lari | Olahraga | lari
Basket | Olahraga | basket
Angkat besi | Olahraga | angkat
Robot | Tokoh | robot
Zombi | Tokoh | zombi
Pesawat terbang | Benda | pesawat
Pohon | Benda | pohon
Kereta api | Benda | kereta
`);

const SERU = buka(false, `
Digigit nyamuk | Kegiatan | nyamuk
Memancing | Kegiatan | pancing
Mendorong mobil mogok | Kegiatan | dorong
Menebang pohon | Kegiatan | tebang
Memanjat pohon | Kegiatan | panjat
Tarik tambang | Kegiatan | tambang
Kehujanan | Kegiatan | hujan
Kedinginan | Kegiatan | dingin
Kepanasan | Kegiatan | panas
Sakit gigi | Kegiatan | sakitgigi
Sakit perut | Kegiatan | sakitperut
Menyetrika baju | Kegiatan | setrika
Menghitung uang | Kegiatan | uang
Meniup balon | Kegiatan | balon
Main biola | Kegiatan | biola
Main suling | Kegiatan | suling
Yoga | Kegiatan | yoga
Memijat | Kegiatan | pijat
Petani | Pekerjaan | tanam
Montir | Pekerjaan | montir
Fotografer | Pekerjaan | foto
Pelukis | Pekerjaan | lukis
Dirigen paduan suara | Pekerjaan | dirigen
Koki | Pekerjaan | koki
Dokter | Pekerjaan | dokter
Pesulap | Pekerjaan | sulap
Badut sirkus | Pekerjaan | juggling
Detektif | Pekerjaan | detektif
Pencuri | Tokoh | endap
Ninja | Tokoh | ninja
Astronaut | Tokoh | astronaut
Superhero | Tokoh | superhero
Pocong | Tokoh | pocong
Pendekar pedang | Tokoh | pedang
Patung Liberty | Tokoh | liberty
Golf | Olahraga | golf
Panahan | Olahraga | panah
Voli | Olahraga | voli
Bowling | Olahraga | bowling
Kiper | Olahraga | kiper
Main catur | Olahraga | catur
Selancar | Olahraga | selancar
Pencak silat | Olahraga | silat
Guling depan | Olahraga | guling
Helikopter | Benda | heli
Teko | Benda | teko
Gunting | Benda | gunting
Jam dinding | Benda | jam
`);

export const KATA = [...MUDAH, ...SERU];
export const pilihKata = mudah => (mudah ? MUDAH : KATA);
