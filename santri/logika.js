// Perhitungan data santri, tanpa tampilan. Diuji oleh scripts/santri.test.mjs.
export const ALASAN = ['Sakit', 'Acara pernikahan', 'Acara keluarga', 'Keluarga sakit', 'Keluarga meninggal', 'Liburan pondok', 'Lainnya'];
const dua = n => String(n).padStart(2, '0');
export const tglLokal = (d = new Date()) => `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
export const tambahHari = (t, n) => new Date(Date.parse(t) + n * 864e5).toISOString().slice(0, 10);
export const selisihHari = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const idBaru = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const tglSah = t => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t) && !isNaN(Date.parse(t)) && new Date(t).toISOString().slice(0, 10) === t;
const teks = (x, n = 120) => typeof x === 'string' || typeof x === 'number' ? String(x).trim().slice(0, n) : '';

export const kosong = () => ({ v: 1, santri: [], izin: [], cadang: 0 });
export const urutNama = (a, b) => a.nama.localeCompare(b.nama, 'id');
export const santriAktif = db => db.santri.filter(s => !s.hapus && !s.keluar).sort(urutNama);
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
    return [{ ...d, nama: teks(o.nama), jk: o.jk, kelas: teks(o.kelas, 40), wali: teks(o.wali), hp: teks(o.hp, 25), keluar: tglSah(o.keluar) ? o.keluar : null }];
  });
  const izin = x.izin.flatMap(o => {
    const d = dasar(o); if (!d) return []; if (o.hapus) return [{ ...d, hapus: true }];
    if (!teks(o.sid, 40) || !tglSah(o.pergi)) return [];
    return [{ ...d, sid: teks(o.sid, 40), alasan: teks(o.alasan, 60) || 'Lainnya', ket: teks(o.ket, 200), pergi: o.pergi, janji: tglSah(o.janji) ? o.janji : null, kembali: tglSah(o.kembali) && o.kembali >= o.pergi ? o.kembali : null }];
  });
  return { v: 1, santri, izin, cadang: Number(x.cadang) || 0 };
}

// Menggabungkan dua data: untuk catatan yang sama, perubahan terakhir yang dipakai.
export function gabung(a, b) {
  const satu = (p, q) => { const m = new Map(p.map(o => [o.id, o])); for (const o of q) { const l = m.get(o.id); if (!l || o.ub > l.ub) m.set(o.id, o); } return [...m.values()]; };
  return { ...a, santri: satu(a.santri, b.santri), izin: satu(a.izin, b.izin) };
}

const sel = x => { let s = String(x ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function csv(db, awalan = '') {
  const s = new Map(db.santri.filter(x => !x.hapus).map(x => [x.id, x]));
  const b = izinSah(db).filter(i => s.has(i.sid) && i.pergi.startsWith(awalan)).sort((a, c) => a.pergi.localeCompare(c.pergi))
    .map(i => { const o = s.get(i.sid); return [o.nama, o.jk === 'L' ? 'Laki-laki' : 'Perempuan', o.kelas, i.alasan, i.ket, i.pergi, i.janji, i.kembali || 'Belum kembali', i.kembali ? selisihHari(i.pergi, i.kembali) : '']; });
  return '\ufeff' + [['Nama', 'Jenis kelamin', 'Kelas', 'Alasan pulang', 'Keterangan', 'Tanggal pulang', 'Janji kembali', 'Tanggal kembali', 'Lama (hari)'], ...b].map(r => r.map(sel).join(';')).join('\r\n');
}
