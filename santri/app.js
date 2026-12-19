import { ALASAN, tglLokal, tambahHari, selisihHari, idBaru, kosong, santriAktif, izinSah, petaPulang, ringkas, rekap, uraiNama, bersihkan, gabung, csv, urutNama } from './logika.js';

const KUNCI = 'babussalam-data-santri', $ = s => document.querySelector(s), isi = $('#isi'), L = $('#lembar');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sv = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  beranda: sv('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'), santri: sv('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 5a3.5 3.5 0 010 6.5M18 14.500c2.300.8 3.500 2.700 3.500 5.500"/>'),
  rekap: sv('<path d="M6 3h12v18H6zM9.500 8h5M9.500 12h5M9.500 16h3"/>'), data: sv('<path d="M12 4v11M8 11l4 4 4-4M4 19h16"/>'),
  pergi: sv('<path d="M10 4H5v16h5M9 12h11M16 8l4 4-4 4"/>'), masuk: sv('<path d="M14 4h5v16h-5M4 12h11M11 8l4 4-4 4"/>'), cek: sv('<path d="M5 12.500l4.500 4.500L19 7.500"/>'), x: sv('<path d="M6 6l12 12M18 6L6 18"/>')
};
const JK = { L: 'Laki-laki', P: 'Perempuan' };
const tgl = (t, o = { day: 'numeric', month: 'short', year: 'numeric' }) => new Intl.DateTimeFormat('id-ID', { ...o, timeZone: 'UTC' }).format(new Date(t));
const hari = () => tglLokal();

/* ---------- penyimpanan ---------- */
let rusak = false;
function muat() {
  const t = localStorage.getItem(KUNCI); if (!t) return kosong();
  let x = null; try { x = bersihkan(JSON.parse(t)); } catch {}
  if (!x) { rusak = true; localStorage.setItem(KUNCI + '-rusak', t); return kosong(); }
  return x;
}
let db = muat(), hal = 'beranda', cari = '', saring = '', masa = 'bulan', lihatKeluar = false;
function simpan(baru, pesan) {
  const lama = db;
  try { localStorage.setItem(KUNCI, JSON.stringify(baru)); } catch { kabar('Gagal menyimpan: penyimpanan HP penuh.'); return false; }
  db = baru; if (L.open) L.close(); gambar();
  if (pesan) kabar(pesan, () => { localStorage.setItem(KUNCI, JSON.stringify(lama)); db = lama; gambar(); kabar('Dibatalkan.'); });
  navigator.storage?.persist?.().catch(() => {});
  return true;
}
let jam;
function kabar(t, batal) {
  const p = $('#pesan'); clearTimeout(jam); p.innerHTML = `<span>${esc(t)}</span>${batal ? '<button>Batalkan</button>' : ''}`;
  if (batal) p.querySelector('button').onclick = batal; jam = setTimeout(() => { p.innerHTML = ''; }, batal ? 9000 : 5000);
}
const ubah = (daftar, id, isian) => daftar.map(o => o.id === id ? { ...o, ...isian, ub: Date.now() } : o);
const cariSantri = id => db.santri.find(s => s.id === id && !s.hapus);
const cocok = (s, q) => `${s.nama} ${s.kelas}`.toLowerCase().includes(q.trim().toLowerCase());

/* ---------- halaman ---------- */
const sub = s => esc([JK[s.jk], s.kelas].filter(Boolean).join(' · '));
function ketPulang(i) {
  const n = selisihHari(i.pergi, hari()), telat = i.janji ? selisihHari(i.janji, hari()) : 0;
  return `<small>${esc(i.alasan)}${i.ket ? ': ' + esc(i.ket) : ''} · ${n < 1 ? 'hari ini' : n + ' hari'}</small>` + (telat > 0 ? `<small class="awas">Terlambat kembali ${telat} hari</small>` : i.janji ? `<small>Janji kembali ${tgl(i.janji, { day: 'numeric', month: 'short' })}</small>` : '');
}
const H = {
  beranda() {
    const r = ringkas(db), pp = petaPulang(db), s = santriAktif(db).filter(x => pp.has(x.id)).sort((a, b) => pp.get(a.id).pergi.localeCompare(pp.get(b.id).pergi) || urutNama(a, b));
    const galat = rusak ? '<div class="info">Data lama tidak terbaca, salinannya tetap disimpan. Pulihkan dari berkas cadangan di menu Data.</div>' : '';
    if (!r.total) return `${galat}<div class="utama"><h2 style="margin:6px 0 8px">Mulai dengan memasukkan santri</h2><p>Cukup sekali di awal. Nama bisa dimasukkan sekaligus banyak.</p><div class="tumpuk"><button class="tb" data-a="banyak">Masukkan banyak nama</button><button class="tb g" data-a="tambah">Tambah satu santri</button><button class="tb g" data-a="pulihkan">Ambil dari berkas cadangan</button></div></div>`;
    const jk = k => `<div class="jk">${JK[k]}<b>${r[k].pondok}</b><small>dari ${r[k].total} · pulang ${r[k].pulang}</small></div>`;
    const basi = Date.now() - (db.cadang || 0) > 7 * 864e5 && izinSah(db).length;
    return `${galat}<section class="utama"><p>Ada di pondok sekarang</p><div class="n" id="npondok">${r.pondok}</div><p>dari ${r.total} santri · sedang pulang ${r.pulang}</p><div class="dua">${jk('L')}${jk('P')}</div></section>
<div class="dua"><button class="besar pergi" data-a="pulang">${I.pergi}Santri Pulang</button><button class="besar" data-a="kembali" ${r.pulang ? '' : 'disabled style="opacity:.5"'}>${I.masuk}Santri Kembali</button></div>
${basi ? '<div class="info">Data belum dicadangkan minggu ini. Bila HP hilang atau rusak, data ikut hilang.<button class="tb k" data-a="cadangkan">Cadangkan sekarang</button></div>' : ''}
<h2>Sedang pulang (${r.pulang})</h2><div class="kartu">${s.map(x => `<div class="baris"><button class="t" style="text-align:left" data-a="lihat" data-id="${x.id}"><b>${esc(x.nama)}</b>${ketPulang(pp.get(x.id))}</button><button class="tb g k" data-a="kembali1" data-id="${x.id}" aria-label="${esc(x.nama)} sudah kembali">Kembali</button></div>`).join('') || '<p class="kosong">Semua santri ada di pondok.</p>'}</div>`;
  },
  santri() {
    const ada = db.santri.some(s => !s.hapus && s.keluar);
    return `<input class="cari" id="cari" type="search" placeholder="Cari nama santri" aria-label="Cari nama santri" value="${esc(cari)}"><div class="pil">${[['', 'Semua'], ['L', 'Laki-laki'], ['P', 'Perempuan']].map(([k, n]) => `<button data-a="saring" data-v="${k}" aria-pressed="${!lihatKeluar && saring === k}">${n}</button>`).join('')}${ada ? `<button data-a="keluar" aria-pressed="${lihatKeluar}">Sudah keluar</button>` : ''}</div>
<div class="dua" style="margin-bottom:14px"><button class="tb g" data-a="tambah">Tambah santri</button><button class="tb g" data-a="banyak">Tambah banyak</button></div><div id="daftar">${daftarSantri()}</div>`;
  },
  rekap() {
    const a = awalan(), r = rekap(db, a), nm = namaMasa();
    const bulan = [...new Set(izinSah(db).map(i => i.pergi.slice(0, 7)))].filter(b => b !== hari().slice(0, 7)).sort().reverse();
    return `<label for="masa" style="margin-top:0">Waktu</label><select id="masa"><option value="bulan">Bulan ini</option><option value="tahun">Tahun ini</option><option value="semua">Semua waktu</option>${bulan.map(b => `<option value="${b}">${tgl(b + '-01', { month: 'long', year: 'numeric' })}</option>`).join('')}</select>
<h2>Pulang karena apa</h2><div class="kartu">${r.jumlah.total ? `<table><thead><tr><th>Alasan</th><th>Putra</th><th>Putri</th><th>Jumlah</th></tr></thead><tbody>${r.alasan.map(x => `<tr><td>${esc(x.alasan)}</td><td>${x.L}</td><td>${x.P}</td><td>${x.total}</td></tr>`).join('')}<tr><td><b>Total pulang</b></td><td><b>${r.jumlah.L}</b></td><td><b>${r.jumlah.P}</b></td><td>${r.jumlah.total}</td></tr></tbody></table>` : `<p class="kosong">Belum ada santri pulang (${esc(nm)}).</p>`}</div>
${r.santri.length ? `<h2>Santri pulang berapa kali</h2><div class="kartu">${r.santri.map(x => `<button class="baris" data-a="lihat" data-id="${x.santri.id}"><span class="t"><b>${esc(x.santri.nama)}</b><small>${rincian(x.alasan)}</small></span><span class="kali">${x.total}<small>kali</small></span></button>`).join('')}</div>` : ''}
<div class="tumpuk"><button class="tb" data-a="laporan">Kirim laporan ke WhatsApp</button><button class="tb g" data-a="excel">Simpan untuk Excel</button></div>`;
  },
  data() {
    return `<h2 style="margin-top:0">Cadangan data</h2><div class="kartu" style="padding:16px"><p>Data santri hanya ada di HP ini. Simpan cadangan ke Google Drive atau WhatsApp Anda sendiri, minimal seminggu sekali.</p><p class="ket">Terakhir dicadangkan: ${db.cadang ? tgl(tglLokal(new Date(db.cadang))) : 'belum pernah'}</p><div class="tumpuk"><button class="tb" data-a="cadangkan">Cadangkan data</button><button class="tb g" data-a="pulihkan">Ambil dari berkas cadangan</button></div></div>
<h2>Dipakai di dua HP</h2><div class="kartu" style="padding:16px"><p>Cadangkan di HP pertama, kirim berkasnya, lalu ambil di HP kedua. Catatan kedua HP digabung, tidak saling menghapus. HP tidak tersambung otomatis, jadi ulangi setiap kali ada perubahan.</p></div>
<h2>Pasang di HP</h2><div class="kartu" style="padding:16px"><p>Buka menu browser, lalu pilih <b>Tambahkan ke Layar Utama</b>. Setelah dipasang, aplikasi bisa dibuka tanpa internet.</p></div>`;
  }
};
const rincian = a => Object.entries(a).sort((x, y) => y[1] - x[1]).map(([k, n]) => `${esc(k)} ${n}×`).join(' · ');
const awalan = () => masa === 'bulan' ? hari().slice(0, 7) : masa === 'tahun' ? hari().slice(0, 4) : masa === 'semua' ? '' : masa;
const namaMasa = () => masa === 'semua' ? 'semua waktu' : awalan().length === 4 ? 'tahun ' + awalan() : tgl(awalan() + '-01', { month: 'long', year: 'numeric' });
function daftarSantri() {
  const pp = petaPulang(db), k = new Map(); for (const i of izinSah(db)) k.set(i.sid, (k.get(i.sid) || 0) + 1);
  const d = (lihatKeluar ? db.santri.filter(s => !s.hapus && s.keluar).sort(urutNama) : santriAktif(db).filter(s => !saring || s.jk === saring)).filter(s => cocok(s, cari));
  return `<p class="ket" style="margin:0 0 8px">${d.length} santri</p><div class="kartu">${d.map(s => `<button class="baris" data-a="lihat" data-id="${s.id}"><span class="t"><b>${esc(s.nama)}</b><small>${sub(s)} · pulang ${k.get(s.id) || 0} kali</small></span>${!s.keluar && pp.has(s.id) ? '<span class="tanda">Pulang</span>' : ''}</button>`).join('') || '<p class="kosong">Tidak ada santri yang cocok.</p>'}</div>`;
}
const MENU = { beranda: 'Beranda', santri: 'Santri', rekap: 'Rekap', data: 'Data' };
function gambar() {
  const dash = hal === 'beranda'; document.body.classList.toggle('dash', dash); $('#anak').textContent = dash ? 'Pondok Pesantren' : 'Pondok Pesantren Babussalam';
  $('#judul').textContent = { beranda: 'Babussalam', santri: 'Daftar Santri', rekap: 'Rekap Pulang', data: 'Data dan Cadangan' }[hal];
  isi.innerHTML = H[hal](); if (hal === 'rekap') { const m = $('#masa'); m.value = masa; if (!m.value) { masa = 'bulan'; return gambar(); } }
  $('#nav').innerHTML = Object.entries(MENU).map(([k, n]) => `<button data-a="ke" data-v="${k}" ${k === hal ? 'aria-current="page"' : ''}>${I[k]}${n}</button>`).join('');
}

/* ---------- lembar isian ---------- */
let F = {};
function lembar(judul, badan, kaki = '', penuh = false) {
  L.className = penuh ? 'penuh' : '';
  L.innerHTML = `<div class="lk"><h2 id="lj">${esc(judul)}</h2><button data-a="tutup" aria-label="Tutup">${I.x}</button></div><div class="li">${badan}</div>${kaki ? `<div class="lf"><p class="galat" role="alert"></p>${kaki}</div>` : ''}`;
  if (!L.open) L.showModal(); L.querySelector('.li').scrollTop = 0;
}
const galat = t => { $('#lembar .galat').textContent = t; };
const nilai = id => $('#' + id)?.value.trim() ?? '';
const pilihan = (nama, daftar, v) => `<div class="pil" role="radiogroup" data-g="${nama}">${daftar.map(([k, n]) => `<button role="radio" data-a="pil" data-v="${esc(k)}" aria-checked="${k === v}">${esc(n)}</button>`).join('')}</div>`;

// Langkah 1: centang santri. Dipakai untuk pulang maupun kembali.
function pilihSantri(mode) {
  F = { mode, pilih: new Set(), cari: '' };
  if (!santriAktif(db).length) return isiSantri();
  lembar(mode === 'pulang' ? 'Siapa yang pulang?' : 'Siapa yang kembali?', `<input class="cari" id="cari2" type="search" placeholder="Cari nama" aria-label="Cari nama"><div id="pilihan"></div>`,
    (mode === 'kembali' ? `<label for="tk" style="margin-top:0">Tanggal kembali</label><input type="date" id="tk" value="${hari()}" max="${hari()}" style="margin-bottom:12px">` : '') + '<button class="tb" id="lanjut" data-a="lanjut"></button>', true);
  gambarPilihan();
}
const calon = () => { const pp = petaPulang(db); return santriAktif(db).filter(s => pp.has(s.id) === (F.mode === 'kembali') && cocok(s, F.cari)); };
function gambarPilihan() {
  const d = calon(), pp = petaPulang(db), semua = d.length > 1 && d.every(s => F.pilih.has(s.id));
  $('#pilihan').innerHTML = `<div class="kartu" style="border:1px solid var(--garis)">${d.length > 1 ? `<button class="baris" role="checkbox" data-a="semua" aria-checked="${semua}"><span class="cek">${I.cek}</span><span class="t"><b>Pilih semua (${d.length})</b></span></button>` : ''}${d.map(s => `<button class="baris" role="checkbox" data-a="centang" data-id="${s.id}" aria-checked="${F.pilih.has(s.id)}"><span class="cek">${I.cek}</span><span class="t"><b>${esc(s.nama)}</b>${F.mode === 'kembali' ? ketPulang(pp.get(s.id)) : `<small>${sub(s)}</small>`}</span></button>`).join('') || '<p class="kosong">Nama tidak ditemukan.</p>'}</div>`;
  const b = $('#lanjut'), n = F.pilih.size; b.disabled = !n; b.textContent = !n ? 'Pilih nama dulu' : F.mode === 'pulang' ? `Lanjut (${n} santri)` : `Simpan, ${n} santri kembali`;
}
// Langkah 2: alasan pulang.
function isiPulang() {
  const n = [...F.pilih].map(id => cariSantri(id).nama), h = hari();
  Object.assign(F, { alasan: '', janji: '' });
  lembar('Pulang karena apa?', `<p>${esc(n.slice(0, 3).join(', '))}${n.length > 3 ? ` dan ${n.length - 3} lainnya` : ''}</p><div style="margin-top:12px">${pilihan('alasan', ALASAN.map(a => [a, a]), '')}</div>
<label for="ket">Keterangan <i>(boleh kosong)</i></label><input id="ket" maxlength="200" placeholder="Contoh: demam, kakak menikah">
<div class="lb">Janji kembali <i>(boleh kosong)</i></div>${pilihan('janji', [[tambahHari(h, 1), 'Besok'], [tambahHari(h, 3), '3 hari'], [tambahHari(h, 7), '1 minggu'], [tambahHari(h, 14), '2 minggu']], '')}<input type="date" id="janji" aria-label="Tanggal janji kembali" style="margin-top:8px">
<label for="tp">Tanggal pulang</label><input type="date" id="tp" value="${h}" max="${h}">`, '<button class="tb" data-a="simpanPulang">Simpan</button>', true);
}
function isiSantri(s) {
  F = { id: s?.id, jk: s?.jk || (saring || '') };
  lembar(s ? 'Ubah data santri' : 'Tambah santri', `<label for="nama">Nama lengkap</label><input id="nama" maxlength="120" autocomplete="off" value="${esc(s?.nama)}"><div class="lb">Jenis kelamin</div>${pilihan('jk', Object.entries(JK), F.jk)}
<label for="kelas">Kelas atau kamar <i>(boleh kosong)</i></label><input id="kelas" maxlength="40" value="${esc(s?.kelas)}"><label for="wali">Nama wali <i>(boleh kosong)</i></label><input id="wali" maxlength="120" value="${esc(s?.wali)}"><label for="hp">Nomor HP wali <i>(boleh kosong)</i></label><input id="hp" type="tel" maxlength="25" value="${esc(s?.hp)}">`, '<button class="tb" data-a="simpanSantri">Simpan</button>');
}
function isiBanyak() {
  F = { jk: saring || '' };
  lembar('Tambah banyak santri', `<p>Tulis atau tempel daftar nama, satu nama per baris. Masukkan laki-laki dan perempuan bergantian.</p><div class="lb">Jenis kelamin</div>${pilihan('jk', Object.entries(JK), F.jk)}<label for="nama2">Daftar nama</label><textarea id="nama2" placeholder="Nama santri pertama&#10;Nama santri kedua"></textarea><label for="kelas">Kelas atau kamar <i>(boleh kosong)</i></label><input id="kelas" maxlength="40">`, '<button class="tb" data-a="simpanBanyak">Simpan semua</button>');
}
function lihat(id) {
  const s = cariSantri(id); if (!s) return; const z = izinSah(db).filter(i => i.sid === id).sort((a, b) => b.pergi.localeCompare(a.pergi) || b.ub - a.ub), kini = z.find(i => !i.kembali), a = {};
  for (const i of z) a[i.alasan] = (a[i.alasan] || 0) + 1;
  const telp = s.hp.replace(/\D/g, '').replace(/^0/, '62');
  lembar(s.nama, `<p>${sub(s)}</p>${s.wali || s.hp ? `<p class="ket">Wali: ${esc(s.wali || '-')}${telp ? ` · <a href="https://wa.me/${telp}" target="_blank" rel="noopener">${esc(s.hp)}</a>` : ''}</p>` : ''}
<div class="dua"><div class="jk"><small>Pulang</small><b>${z.length} kali</b></div><div class="jk"><small>Sekarang</small><b style="font-size:22px;line-height:37px">${s.keluar ? 'Sudah keluar' : kini ? 'Pulang' : 'Di pondok'}</b></div></div>${z.length ? `<p class="ket">${rincian(a)}</p>` : ''}
<div class="tumpuk">${s.keluar ? `<button class="tb" data-a="aktifkan" data-id="${id}">Jadikan santri aktif lagi</button>` : kini ? `<button class="tb" data-a="kembali1" data-id="${id}">Sudah kembali hari ini</button>` : `<button class="tb" data-a="pulang1" data-id="${id}">Catat pulang</button>`}</div>
<h2>Riwayat pulang</h2><div class="kartu" style="border:1px solid var(--garis)">${z.map(i => `<button class="baris" data-a="ubahIzin" data-id="${i.id}"><span class="t"><b>${esc(i.alasan)}</b>${i.ket ? `<small>${esc(i.ket)}</small>` : ''}<small>${tgl(i.pergi)} – ${i.kembali ? `${tgl(i.kembali)} (${selisihHari(i.pergi, i.kembali)} hari)` : 'belum kembali'}</small></span><span style="color:var(--hijau);font-weight:600">Ubah</span></button>`).join('') || '<p class="kosong">Belum pernah pulang.</p>'}</div>
<div class="tumpuk"><button class="tb g" data-a="ubahSantri" data-id="${id}">Ubah data santri</button>${s.keluar ? '' : `<button class="tb g" data-a="keluarkan" data-id="${id}">Tandai lulus atau keluar dari pondok</button>`}<button class="tb m" data-a="hapusSantri" data-id="${id}">Hapus santri dan riwayatnya</button></div>`);
}
function ubahIzin(id) {
  const i = db.izin.find(x => x.id === id); F = { id, sid: i.sid, alasan: i.alasan };
  lembar('Ubah catatan pulang', `<div class="lb">Alasan</div>${pilihan('alasan', [...new Set([...ALASAN, i.alasan])].map(a => [a, a]), i.alasan)}<label for="ket">Keterangan</label><input id="ket" maxlength="200" value="${esc(i.ket)}"><label for="tp">Tanggal pulang</label><input type="date" id="tp" value="${i.pergi}" max="${hari()}"><label for="janji">Janji kembali <i>(boleh kosong)</i></label><input type="date" id="janji" value="${i.janji || ''}"><label for="tk">Tanggal kembali <i>(kosongkan bila belum kembali)</i></label><input type="date" id="tk" value="${i.kembali || ''}" max="${hari()}"><div class="tumpuk"><button class="tb m" data-a="hapusIzin">Hapus catatan ini</button></div>`, '<button class="tb" data-a="simpanIzin">Simpan</button>');
}
const pulangkan = (ids, t) => { const pp = petaPulang(db), z = new Map([...ids].map(s => [pp.get(s)?.id, 1])); return { ...db, izin: db.izin.map(i => z.has(i.id) ? { ...i, kembali: t, ub: Date.now() } : i) }; };
async function kirim(nama, isiB, jenis) {
  const f = new File([isiB], nama, { type: jenis });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nama; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return true;
}

/* ---------- tindakan ---------- */
const A = {
  ke(b) { hal = b.dataset.v; cari = ''; gambar(); scrollTo(0, 0); }, tutup() { L.close(); },
  saring(b) { saring = b.dataset.v; lihatKeluar = false; gambar(); }, keluar() { lihatKeluar = !lihatKeluar; gambar(); },
  tambah: () => isiSantri(), banyak: isiBanyak, lihat: b => lihat(b.dataset.id), ubahSantri: b => isiSantri(cariSantri(b.dataset.id)), ubahIzin: b => ubahIzin(b.dataset.id),
  pulang: () => pilihSantri('pulang'), kembali: () => pilihSantri('kembali'), pulang1(b) { F = { mode: 'pulang', pilih: new Set([b.dataset.id]) }; isiPulang(); },
  kembali1(b) { simpan(pulangkan([b.dataset.id], hari()), `${cariSantri(b.dataset.id).nama} sudah kembali.`); },
  centang(b) { const i = b.dataset.id; F.pilih.has(i) ? F.pilih.delete(i) : F.pilih.add(i); gambarPilihan(); L.querySelector(`[data-id="${i}"]`)?.focus({ preventScroll: true }); },
  semua() { const d = calon(), s = d.every(x => F.pilih.has(x.id)); d.forEach(x => s ? F.pilih.delete(x.id) : F.pilih.add(x.id)); gambarPilihan(); },
  pil(b) { const g = b.parentNode; F[g.dataset.g] = b.dataset.v; for (const x of g.children) x.setAttribute('aria-checked', x === b); if (g.dataset.g === 'janji') $('#janji').value = b.dataset.v; galat(''); },
  lanjut() {
    if (F.mode === 'pulang') return isiPulang();
    const t = nilai('tk'), pp = petaPulang(db); if (!t || t > hari()) return galat('Isi tanggal kembali, paling akhir hari ini.');
    const salah = [...F.pilih].find(i => pp.get(i).pergi > t); if (salah) return galat(`${cariSantri(salah).nama} baru pulang ${tgl(pp.get(salah).pergi)}. Periksa tanggalnya.`);
    simpan(pulangkan(F.pilih, t), `${F.pilih.size} santri sudah kembali.`);
  },
  simpanPulang() {
    const t = nilai('tp'), j = nilai('janji'), pp = petaPulang(db);
    if (!F.alasan) return galat('Pilih alasan pulang dulu.'); if (!t || t > hari()) return galat('Isi tanggal pulang, paling akhir hari ini.'); if (j && j < t) return galat('Janji kembali tidak boleh sebelum tanggal pulang.');
    const z = [...F.pilih].filter(s => !pp.has(s)).map(sid => ({ id: idBaru(), ub: Date.now(), sid, alasan: F.alasan, ket: nilai('ket'), pergi: t, janji: j || null, kembali: null }));
    simpan({ ...db, izin: [...db.izin, ...z] }, z.length === 1 ? `${cariSantri(z[0].sid).nama} dicatat pulang.` : `${z.length} santri dicatat pulang.`);
  },
  simpanSantri() {
    const nama = nilai('nama').replace(/\s+/g, ' '); if (!nama) return galat('Isi nama santri dulu.'); if (!F.jk) return galat('Pilih laki-laki atau perempuan.');
    const o = { nama, jk: F.jk, kelas: nilai('kelas'), wali: nilai('wali'), hp: nilai('hp') };
    if (!F.yakin && santriAktif(db).some(s => s.id !== F.id && s.jk === o.jk && s.nama.toLowerCase() === nama.toLowerCase())) { F.yakin = true; return galat('Nama ini sudah ada. Bila memang orang lain, tekan Simpan sekali lagi.'); }
    simpan({ ...db, santri: F.id ? ubah(db.santri, F.id, o) : [...db.santri, { id: idBaru(), ub: Date.now(), keluar: null, ...o }] }, F.id ? 'Data santri diubah.' : `${nama} ditambahkan.`);
  },
  simpanBanyak() {
    if (!F.jk) return galat('Pilih laki-laki atau perempuan.'); const d = uraiNama(nilai('nama2')); if (!d.length) return galat('Tulis nama santri dulu.');
    const ada = new Set(santriAktif(db).filter(s => s.jk === F.jk).map(s => s.nama.toLowerCase())), b = d.filter(n => !ada.has(n.toLowerCase())), lewat = d.length - b.length;
    if (!b.length) return galat('Semua nama ini sudah ada.');
    simpan({ ...db, santri: [...db.santri, ...b.map(nama => ({ id: idBaru(), ub: Date.now(), nama, jk: F.jk, kelas: nilai('kelas'), wali: '', hp: '', keluar: null }))] }, `${b.length} santri ditambahkan.${lewat ? ` ${lewat} dilewati karena sudah ada.` : ''}`);
  },
  simpanIzin() {
    const p = nilai('tp'), j = nilai('janji'), k = nilai('tk'), lain = petaPulang(db).get(F.sid);
    if (!p || p > hari()) return galat('Isi tanggal pulang, paling akhir hari ini.'); if (k && (k < p || k > hari())) return galat('Tanggal kembali harus antara tanggal pulang dan hari ini.'); if (j && j < p) return galat('Janji kembali tidak boleh sebelum tanggal pulang.');
    if (!k && lain && lain.id !== F.id) return galat('Santri ini masih punya catatan pulang lain yang belum kembali.');
    simpan({ ...db, izin: ubah(db.izin, F.id, { alasan: F.alasan, ket: nilai('ket'), pergi: p, janji: j || null, kembali: k || null }) }, 'Catatan diubah.');
  },
  hapusIzin() { simpan({ ...db, izin: db.izin.map(i => i.id === F.id ? { id: i.id, ub: Date.now(), hapus: true } : i) }, 'Catatan pulang dihapus.'); },
  hapusSantri(b) { const id = b.dataset.id, n = cariSantri(id).nama, h = o => ({ id: o.id, ub: Date.now(), hapus: true }); simpan({ ...db, santri: db.santri.map(s => s.id === id ? h(s) : s), izin: db.izin.map(i => i.sid === id ? h(i) : i) }, `${n} dihapus.`); },
  keluarkan(b) { simpan({ ...db, santri: ubah(db.santri, b.dataset.id, { keluar: hari() }) }, `${cariSantri(b.dataset.id).nama} tidak dihitung lagi sebagai santri.`); },
  aktifkan(b) { lihatKeluar = false; simpan({ ...db, santri: ubah(db.santri, b.dataset.id, { keluar: null }) }, `${cariSantri(b.dataset.id).nama} aktif lagi.`); },
  async cadangkan() { const w = Date.now(); if (await kirim(`data-santri-${hari()}.json`, JSON.stringify({ ...db, cadang: w }), 'application/json')) { simpan({ ...db, cadang: w }); kabar('Berkas cadangan dibuat.'); } },
  pulihkan() { $('#berkas').click(); },
  async excel() { if (await kirim(`rekap-santri-${awalan() || 'semua'}.csv`, csv(db, awalan()), 'text/csv')) kabar('Berkas untuk Excel dibuat.'); },
  async laporan() {
    const r = ringkas(db), k = rekap(db, awalan()), t = [`*Laporan Santri Pondok Pesantren Babussalam*`, tgl(hari(), { dateStyle: 'full' }), '', `Jumlah santri: ${r.total}`, `Ada di pondok: ${r.pondok} (laki-laki ${r.L.pondok}, perempuan ${r.P.pondok})`, `Sedang pulang: ${r.pulang} (laki-laki ${r.L.pulang}, perempuan ${r.P.pulang})`, '', `*Alasan pulang, ${namaMasa()}*`, ...(k.alasan.length ? k.alasan.map(a => `${a.alasan}: ${a.total}`) : ['Belum ada']), `Total: ${k.jumlah.total} kali`].join('\n');
    window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
  }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a](b); else if (e.target === L) L.close(); });
document.addEventListener('input', e => {
  if (e.target.id === 'cari') { cari = e.target.value; $('#daftar').innerHTML = daftarSantri(); }
  if (e.target.id === 'cari2') { F.cari = e.target.value; gambarPilihan(); }
  if (e.target.id === 'janji') L.querySelectorAll('[data-g=janji] button').forEach(b => b.setAttribute('aria-checked', b.dataset.v === e.target.value));
});
document.addEventListener('change', e => { if (e.target.id === 'masa') { masa = e.target.value; gambar(); } });
$('#berkas').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let x = null; try { x = bersihkan(JSON.parse(await f.text())); } catch {}
  if (!x) return kabar('Berkas ini bukan cadangan Data Santri.');
  rusak = false; simpan(gabung(db, x), `Data digabung: ${x.santri.filter(s => !s.hapus).length} santri dari berkas.`);
});
// Berganti hari atau diubah di tab lain: tampilkan lagi dari simpanan.
addEventListener('storage', e => { if (e.key === KUNCI) { db = muat(); if (!L.open) gambar(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !L.open) gambar(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
gambar();
