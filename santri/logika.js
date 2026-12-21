// Perhitungan data santri, tanpa tampilan. Diuji oleh scripts/santri.test.mjs.
export const ALASAN = ['Sakit', 'Acara pernikahan', 'Acara keluarga', 'Keluarga sakit', 'Keluarga meninggal', 'Liburan pondok', 'Lainnya'];
const dua = n => String(n).padStart(2, '0');
export const tglLokal = (d = new Date()) => `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
export const tambahHari = (t, n) => new Date(Date.parse(t) + n * 864e5).toISOString().slice(0, 10);
export const selisihHari = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const idBaru = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
export const rupiah = x => Math.min(1e10, Math.max(0, Math.round(Number(x) || 0)));
const tglSah = t => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t) && !isNaN(Date.parse(t)) && new Date(t).toISOString().slice(0, 10) === t;
const teks = (x, n = 120) => typeof x === 'string' || typeof x === 'number' ? String(x).trim().slice(0, n) : '';

export const SEBAGAI = ['Guru', 'Alumni', 'Wali santri', 'Lainnya'];
export const kosong = () => ({ v: 1, santri: [], izin: [], cadang: 0, atur: { fee: 0, ub: 0 } });
// Satu orang: santri (calon null) atau calon santri ('daftar' menunggu, 'batal').
export const orangBaru = o => ({ id: idBaru(), ub: Date.now(), nama: '', jk: '', kelas: '', wali: '', hp: '', keluar: null, calon: null, daftar: null, masuk: null, info: '', infoSbg: '', infoHp: '', bayar: null, bayarRp: 0, ...o });
export const urutNama = (a, b) => a.nama.localeCompare(b.nama, 'id');
export const santriAktif = db => db.santri.filter(s => !s.hapus && !s.keluar && !s.calon).sort(urutNama);
export const calonSantri = (db, st = 'daftar') => db.santri.filter(s => !s.hapus && s.calon === st).sort(urutNama);
export const kunciNama = n => String(n).toLowerCase().replace(/\s+/g, ' ').trim();

// Fee yang menginformasikan: satu santri yang sudah diterima masuk pondok dihitung satu kali.
export function fee(db) {
  const m = new Map();
  for (const s of db.santri) {
    if (s.hapus || s.calon || !s.info) continue;
    const k = kunciNama(s.info), g = m.get(k) || { kunci: k, nama: s.info, sbg: '', hp: '', santri: [], dibayar: 0, belum: 0, rpDibayar: 0, ub: -1 };
    if (s.ub >= g.ub) { g.ub = s.ub; g.nama = s.info; g.sbg = s.infoSbg || g.sbg; g.hp = s.infoHp || g.hp; } else { g.sbg ||= s.infoSbg; g.hp ||= s.infoHp; }
    g.santri.push(s); if (s.bayar) { g.dibayar++; g.rpDibayar += s.bayarRp; } else g.belum++;
    m.set(k, g);
  }
  return [...m.values()].map(g => ({ ...g, santri: g.santri.sort(urutNama) })).sort((a, b) => b.belum - a.belum || a.nama.localeCompare(b.nama, 'id'));
}
export const izinSah = db => db.izin.filter(i => !i.hapus);
export const petaPulang = db => new Map(izinSah(db).filter(i => !i.kembali).map(i => [i.sid, i]));

export function ringkas(db) {
  const pulang = petaPulang(db), r = { total: 0, pondok: 0, pulang: 0, L: { total: 0, pondok: 0, pulang: 0 }, P: { total: 0, pondok: 0, pulang: 0 } };
  for (const s of santriAktif(db)) { const k = pulang.has(s.id) ? 'pulang' : 'pondok'; r.total++; r[k]++; r[s.jk].total++; r[s.jk][k]++; }
  return r;
}

// Rekap berdasarkan tanggal pulang. awalan: '' semua, '2026' setahun, '2026-12' sebulan.
export function rekap(db, awalan = '') {
  const s = new Map(db.santri.filter(x => !x.hapus).map(x => [x.id, x])), alasan = new Map(), per = new Map(), j = { L: 0, P: 0, total: 0 };
  for (const i of izinSah(db)) {
    const o = s.get(i.sid); if (!o || !i.pergi.startsWith(awalan)) continue;
    const a = alasan.get(i.alasan) || { alasan: i.alasan, L: 0, P: 0, total: 0 }; a[o.jk]++; a.total++; alasan.set(i.alasan, a);
    const p = per.get(o.id) || { santri: o, total: 0, alasan: {} }; p.total++; p.alasan[i.alasan] = (p.alasan[i.alasan] || 0) + 1; per.set(o.id, p);
    j[o.jk]++; j.total++;
  }
  return { jumlah: j, alasan: [...alasan.values()].sort((a, b) => b.total - a.total), santri: [...per.values()].sort((a, b) => b.total - a.total || urutNama(a.santri, b.santri)) };
}

// "1. Ahmad" / "- Ahmad" per baris menjadi daftar nama tanpa pengulangan.
export function uraiNama(t) {
  const ada = new Set(), h = [];
  for (const b of String(t).split(/\r?\n/)) {
    const n = b.replace(/^\s*(?:\d+\s*[.)\-:]?\s+|\d+[.)]|[-•*]\s*)/, '').replace(/\s+/g, ' ').trim().slice(0, 120), k = n.toLowerCase();
    if (n && !ada.has(k)) { ada.add(k); h.push(n); }
  }
  return h;
}

// Berkas cadangan bisa rusak atau bukan milik aplikasi ini: hanya isian yang dikenal yang diambil.
export function bersihkan(x) {
  if (!x || x.v !== 1 || !Array.isArray(x.santri) || !Array.isArray(x.izin)) return null;
  const dasar = o => o && teks(o.id, 40) ? { id: teks(o.id, 40), ub: Number(o.ub) || 0 } : null;
  const santri = x.santri.flatMap(o => {
    const d = dasar(o); if (!d) return []; if (o.hapus) return [{ ...d, hapus: true }];
    if (!teks(o.nama) || !['L', 'P'].includes(o.jk)) return [];
    const bayar = tglSah(o.bayar) ? o.bayar : null;
    return [{ ...d, nama: teks(o.nama), jk: o.jk, kelas: teks(o.kelas, 40), wali: teks(o.wali), hp: teks(o.hp, 25), keluar: tglSah(o.keluar) ? o.keluar : null,
      calon: ['daftar', 'batal'].includes(o.calon) ? o.calon : null, daftar: tglSah(o.daftar) ? o.daftar : null, masuk: tglSah(o.masuk) ? o.masuk : null,
      info: teks(o.info), infoSbg: teks(o.infoSbg, 40), infoHp: teks(o.infoHp, 25), bayar, bayarRp: bayar ? rupiah(o.bayarRp) : 0 }];
  });
  const izin = x.izin.flatMap(o => {
    const d = dasar(o); if (!d) return []; if (o.hapus) return [{ ...d, hapus: true }];
    if (!teks(o.sid, 40) || !tglSah(o.pergi)) return [];
    return [{ ...d, sid: teks(o.sid, 40), alasan: teks(o.alasan, 60) || 'Lainnya', ket: teks(o.ket, 200), pergi: o.pergi, janji: tglSah(o.janji) ? o.janji : null, kembali: tglSah(o.kembali) && o.kembali >= o.pergi ? o.kembali : null }];
  });
  return { v: 1, santri, izin, cadang: Number(x.cadang) || 0, atur: { fee: rupiah(x.atur?.fee), ub: Number(x.atur?.ub) || 0 } };
}

// Menggabungkan dua data: untuk catatan yang sama, perubahan terakhir yang dipakai.
export function gabung(a, b) {
  const satu = (p, q) => { const m = new Map(p.map(o => [o.id, o])); for (const o of q) { const l = m.get(o.id); if (!l || o.ub > l.ub) m.set(o.id, o); } return [...m.values()]; };
  return { ...a, santri: satu(a.santri, b.santri), izin: satu(a.izin, b.izin), atur: b.atur.ub > a.atur.ub ? b.atur : a.atur };
}

const sel = x => { let s = String(x ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function csv(db, awalan = '') {
  const s = new Map(db.santri.filter(x => !x.hapus).map(x => [x.id, x]));
  const b = izinSah(db).filter(i => s.has(i.sid) && i.pergi.startsWith(awalan)).sort((a, c) => a.pergi.localeCompare(c.pergi))
    .map(i => { const o = s.get(i.sid); return [o.nama, o.jk === 'L' ? 'Laki-laki' : 'Perempuan', o.kelas, i.alasan, i.ket, i.pergi, i.janji, i.kembali || 'Belum kembali', i.kembali ? selisihHari(i.pergi, i.kembali) : '']; });
  return '\ufeff' + [['Nama', 'Jenis kelamin', 'Kelas', 'Alasan pulang', 'Keterangan', 'Tanggal pulang', 'Janji kembali', 'Tanggal kembali', 'Lama (hari)'], ...b].map(r => r.map(sel).join(';')).join('\r\n');
}

export function csvFee(db) {
  const b = fee(db).flatMap(g => g.santri.map(s => [g.nama, g.sbg, g.hp, s.nama, s.jk === 'L' ? 'Laki-laki' : 'Perempuan', s.wali, s.hp, s.masuk, s.bayar ? 'Sudah dibayar' : 'Belum dibayar', s.bayar, s.bayar ? s.bayarRp : '']));
  return '\ufeff' + [['Yang menginformasikan', 'Sebagai', 'HP yang menginformasikan', 'Nama santri', 'Jenis kelamin', 'Nama wali', 'HP wali', 'Tanggal masuk', 'Fee', 'Tanggal dibayar', 'Jumlah dibayar (Rp)'], ...b].map(r => r.map(sel).join(';')).join('\r\n');
}
