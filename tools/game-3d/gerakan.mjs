// Pindahkan gerakan CC0 (Quaternius Universal Animation Library 1 dan 2) ke berkas kecil yang tidak terikat kerangka tertentu.
// Yang disimpan adalah putaran tiap tulang terhadap pose T di ruang tokoh, 20 gambar per detik, bilangan 16 bit.
// Pakai: node gerakan.mjs <folder aset> <folder keluaran> <three.module.js> [gaya]
// "gaya" menambah gerak seluruh badan untuk Tebak Gaya dan menulis gaya.json/.bin, supaya game lain tidak ikut mengunduhnya.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [aset, keluar, three, paket] = process.argv.slice(2);
const T = await import(pathToFileURL(three));
const FPS = 20;
const PILIH = {
  1: { Idle_Loop: 'diam', Idle_Talking_Loop: 'ngobrol', Dance_Loop: 'joget', Interact: 'sentuh', PickUp_Table: 'ambil', Walk_Loop: 'jalan', Hit_Head: 'kaget' },
  2: { Yes: 'iya', Idle_No_Loop: 'tidak', Consume: 'cicip', Walk_Carry_Loop: 'bawa', Idle_FoldArms_Loop: 'lipat', Idle_Rail_Loop: 'sandar', OverhandThrow: 'lempar' },
};
// Nilai berupa daftar berarti beberapa klip disambung. Klip yang bukan _Loop ditutup halus ke gambar pertamanya.
if (paket === 'gaya') {
  Object.assign(PILIH[1], { Jog_Fwd_Loop: 'lari', Driving_Loop: 'setir', Fixing_Kneeling: 'benerin', Punch_Jab: 'jab', Punch_Cross: 'pukul', Push_Loop: 'dorong', Sitting_Idle_Loop: 'duduk', Swim_Fwd_Loop: 'renang', Swim_Idle_Loop: 'apung', Sword_Attack: 'tebas', Crouch_Fwd_Loop: 'endap', Walk_Formal_Loop: 'tegap', Spell_Simple_Idle_Loop: 'sihir', Roll: 'guling' });
  Object.assign(PILIH[2], { Farm_PlantSeed: 'tanam', Farm_Watering: 'siram', Idle_TalkingPhone_Loop: 'telepon', TreeChopping_Loop: 'tebang', Zombie_Idle_Loop: 'zombi', Zombie_Walk_Fwd_Loop: 'zombijalan', Idle_Shield_Loop: 'tangkis', 'NinjaJump_Start+NinjaJump_Land': 'ninja' });
}
const ALIH = n => {
  if (!n.startsWith('DEF-')) return n === 'Head' ? 'head' : n;
  const s = n.endsWith('.L') ? '_l' : n.endsWith('.R') ? '_r' : ''; const d = n.slice(4).replace(/\.[LR]$/, '');
  const m = { hips: 'pelvis', 'spine.001': 'spine_01', 'spine.002': 'spine_02', 'spine.003': 'spine_03', neck: 'neck_01', head: 'head', shoulder: 'clavicle', upper_arm: 'upperarm', forearm: 'lowerarm', hand: 'hand', thigh: 'thigh', shin: 'calf', foot: 'foot', toe: 'ball' };
  if (m[d]) return m[d] + s; const f = d.match(/^(?:f_)?(\w+)\.(0\d)$/); return f ? `${f[1]}_${f[2]}${s}` : n;
};
const J = ['index', 'middle', 'ring', 'pinky', 'thumb'];
const TULANG = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', ...'lr'.split('').flatMap(s => [...['clavicle', 'upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot', 'ball'].map(x => `${x}_${s}`), ...J.flatMap(j => [1, 2, 3].map(i => `${j}_0${i}_${s}`))])];
function buka(f) {
  const b = fs.readFileSync(f), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n);
  const acc = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], k = { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type]; const o = (v.byteOffset || 0) + (a.byteOffset || 0); if (a.componentType !== 5126) throw 'jenis'; return new Float32Array(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + a.count * k * 4)); };
  const N = j.nodes.map(x => { const o = new T.Object3D(); o.name = ALIH(x.name || ''); if (x.translation) o.position.fromArray(x.translation); if (x.rotation) o.quaternion.fromArray(x.rotation); if (x.scale) o.scale.fromArray(x.scale); return o; });
  j.nodes.forEach((x, i) => (x.children || []).forEach(c => N[i].add(N[c]))); const akar = new T.Object3D(); j.scenes[0].nodes.forEach(i => akar.add(N[i]));
  const klip = {}; for (const a of j.animations) klip[a.name] = a.channels.map(c => ({ n: N[c.target.node], p: c.target.path, t: acc(a.samplers[c.sampler].input), v: acc(a.samplers[c.sampler].output), i: a.samplers[c.sampler].interpolation }));
  return { N, akar, klip, per: Object.fromEntries(N.map(o => [o.name, o])) };
}
const q1 = new T.Quaternion(), q2 = new T.Quaternion();
function pose(k, t) {
  for (const c of k) {
    const K = c.p === 'rotation' ? 4 : 3; let i = 0; while (i < c.t.length - 1 && c.t[i + 1] <= t) i++;
    const j = Math.min(i + 1, c.t.length - 1), w = j === i || c.i === 'STEP' ? 0 : Math.min(1, Math.max(0, (t - c.t[i]) / (c.t[j] - c.t[i])));
    if (K === 4) { q1.fromArray(c.v, i * 4); q2.fromArray(c.v, j * 4); c.n.quaternion.copy(q1.slerp(q2, w)); }
    else { const a = new T.Vector3().fromArray(c.v, i * 3).lerp(new T.Vector3().fromArray(c.v, j * 3), w); if (c.p === 'translation') c.n.position.copy(a); else c.n.scale.copy(a); }
  }
}
const cari = (d, r) => fs.readdirSync(d, { recursive: true }).map(x => path.join(d, x)).find(x => r.test(x));
const meta = { fps: FPS, tulang: TULANG, klip: {}, arah: {} }, buf = [], pq = []; let mulai = 0;
for (const [no, f] of [[1, cari(path.join(aset, 'gerak1'), /Godot.*\.glb$/)], [2, cari(path.join(aset, 'gerak2'), /UAL2.*\.glb$/)]]) {
  const S = buka(f); pose(S.klip.A_TPose, 0); S.akar.updateMatrixWorld(true);
  const hilang = TULANG.filter(n => !S.per[n]); if (hilang.length) throw new Error(no + ' tidak ada ' + hilang);
  const W0 = Object.fromEntries(TULANG.map(n => [n, S.per[n].getWorldQuaternion(new T.Quaternion()).invert()])), P = n => S.per[n].getWorldPosition(new T.Vector3());
  const kaki = P('thigh_l').y - P('foot_l').y, hip = P('pelvis');
  const arah = {}; const d = (a, b) => P(b).sub(P(a)).normalize().toArray().map(x => +x.toFixed(4));
  for (const s of 'lr') { arah['upperarm_' + s] = d('upperarm_' + s, 'lowerarm_' + s); arah['lowerarm_' + s] = d('lowerarm_' + s, 'hand_' + s); arah['hand_' + s] = d('hand_' + s, 'middle_01_' + s); arah['lebar_' + s] = d('pinky_01_' + s, 'index_01_' + s); arah['clavicle_' + s] = d('clavicle_' + s, 'upperarm_' + s); arah['thigh_' + s] = d('thigh_' + s, 'calf_' + s); arah['calf_' + s] = d('calf_' + s, 'foot_' + s); arah['foot_' + s] = d('foot_' + s, 'ball_' + s); for (const j of J) for (const i of [1, 2]) arah[`${j}_0${i}_${s}`] = d(`${j}_0${i}_${s}`, `${j}_0${i + 1}_${s}`); }
  meta.arah[no] = arah; console.log(no, 'tinggi kepala', P('head').y.toFixed(2), 'jari kaki', arah.foot_l, 'lengan', arah.upperarm_l, 'telapak', arah.lebar_l);
  for (const [asal, nm] of Object.entries(PILIH[no])) {
    const bagian = asal.split('+').map(x => S.klip[x]), lama = bagian.map(k => Math.max(...k.map(c => c.t[c.t.length - 1])));
    const dur = lama.reduce((a, b) => a + b), n = Math.max(2, Math.round(dur * FPS) + 1), lalu = {}, awal = buf.length, awalP = pq.length;
    for (let i = 0; i < n; i++) {
      let t = dur * i / (n - 1), b = 0; while (b < lama.length - 1 && t > lama[b]) t -= lama[b++]; pose(bagian[b], t); S.akar.updateMatrixWorld(true); const h = P('pelvis').sub(hip).divideScalar(kaki); pq.push(h.x, h.y, h.z);
      for (const b of TULANG) { S.per[b].getWorldQuaternion(q1).multiply(W0[b]); if (lalu[b] && lalu[b].dot(q1) < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w); lalu[b] = q1.clone(); buf.push(q1.x, q1.y, q1.z, q1.w); }
    }
    if (paket && !/_Loop$|^(Yes|Consume|Interact|PickUp_Table|Hit_Head|OverhandThrow)$/.test(asal)) { // tutup ulangannya
      const m = Math.min(8, n >> 1), L = TULANG.length * 4;
      for (let i = 0; i < m; i++) {
        const w = (i + 1) / m, h = w * w * (3 - 2 * w), f = n - m + i;
        for (let o = 0; o < L; o += 4) { q1.fromArray(buf, awal + f * L + o); q2.fromArray(buf, awal + o); q1.slerp(q2, h).toArray(buf, awal + f * L + o); }
        for (let o = 0; o < 3; o++) pq[awalP + f * 3 + o] += (pq[awalP + o] - pq[awalP + f * 3 + o]) * h;
      }
    }
    meta.klip[nm] = { sumber: no, mulai, n, dur: +dur.toFixed(3) }; mulai += n;
  }
}
const a = new Int16Array(buf.length + pq.length); buf.forEach((x, i) => a[i] = Math.round(x * 32767)); pq.forEach((x, i) => a[buf.length + i] = Math.round(Math.max(-2, Math.min(2, x)) * 16383)); meta.total = mulai;
fs.mkdirSync(keluar, { recursive: true }); fs.writeFileSync(path.join(keluar, (paket || 'gerakan') + '.bin'), Buffer.from(a.buffer)); fs.writeFileSync(path.join(keluar, (paket || 'gerakan') + '.json'), JSON.stringify(meta)); console.log(meta.klip, a.byteLength / 1024 | 0, 'KB');
