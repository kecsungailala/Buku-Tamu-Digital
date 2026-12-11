/* Fungsi bersama untuk index.html, tamu.html dan admin.html */
const $ = s => document.querySelector(s);
const $$ = s => Array.prototype.slice.call(document.querySelectorAll(s));
const p2 = n => ('0' + n).slice(-2);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const SAMBUTAN_DEFAULT = 'Silakan isi buku tamu digital sebelum bertemu petugas. Mudah, cepat, dan tercatat dengan rapi.';

/* ---------- API ke Apps Script ---------- */
function checkUrl_() {
  if (!window.APP || !APP.API_URL || APP.API_URL.indexOf('PASTE') === 0) {
    throw new Error('API_URL belum diisi di file config.js');
  }
}
async function readJson_(r) {
  let j;
  try { j = await r.json(); } catch (e) { throw new Error('Respons server tidak valid.'); }
  if (!j.ok) throw new Error(j.error || 'Terjadi kesalahan.');
  return j;
}
// POST tanpa header khusus agar tidak memicu preflight CORS
async function api(action, data) {
  checkUrl_();
  let r;
  try {
    r = await fetch(APP.API_URL, { method: 'POST', body: JSON.stringify(Object.assign({ action: action }, data || {})) });
  } catch (e) { throw new Error('Tidak bisa terhubung ke server. Periksa koneksi internet.'); }
  return readJson_(r);
}
async function apiGet(action) {
  checkUrl_();
  let r;
  try { r = await fetch(APP.API_URL + '?action=' + encodeURIComponent(action)); }
  catch (e) { throw new Error('Tidak bisa terhubung ke server. Periksa koneksi internet.'); }
  return readJson_(r);
}

/* ---------- tampilan (latar & logo) ---------- */
// slot = { bgUrl, overlay }
function bgCss(slot) {
  if (!slot || !slot.bgUrl) return '';
  const a = Math.max(0, Math.min(85, Number(slot.overlay) || 0)) / 100;
  return 'linear-gradient(rgba(13,52,64,' + a + '),rgba(13,52,64,' + a + ')), url("' + slot.bgUrl + '") center/cover fixed no-repeat';
}
function applyTheme(slot) { document.body.style.background = bgCss(slot); }
function setLogo(url) {
  $$('.logo').forEach(el => {
    if (el.dataset.orig == null) { el.dataset.orig = el.innerHTML; el.dataset.cls = el.className; }
    if (url) { el.innerHTML = '<img src="' + esc(url) + '" alt="Logo">'; el.classList.add('has'); }
    else { el.innerHTML = el.dataset.orig; el.className = el.dataset.cls; }
  });
}

/* ---------- filter & label periode (dipakai rekap admin) ---------- */
// tgl format yyyy-mm-dd; bln '01'..'12' atau ''; thn '2026' atau ''
function filterRows(rows, q, bln, thn) {
  q = String(q || '').trim().toLowerCase();
  return rows.filter(r => {
    if (thn && r.tgl.slice(0, 4) !== thn) return false;
    if (bln && r.tgl.slice(5, 7) !== bln) return false;
    if (q && (r.nama + ' ' + r.instansi + ' ' + r.keperluan + ' ' + r.bertemu + ' ' + r.id).toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
}
function periodLabel(bln, thn) {
  if (!bln && !thn) return 'Semua waktu';
  return ((bln ? BLN[Number(bln) - 1] : '') + ' ' + (thn || '')).trim();
}
function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }

/* ---------- gambar ---------- */
function loadImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = rej; img.src = url;
  });
}
async function compress(file, max, q) { // hasil JPEG
  const img = await loadImage(file);
  const r = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * r), h = Math.round(img.naturalHeight * r);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  x.drawImage(img, 0, 0, w, h);
  return c.toDataURL('image/jpeg', q);
}
async function compressPng(file, max) { // hasil PNG (menjaga transparansi, untuk logo)
  const img = await loadImage(file);
  const r = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * r), h = Math.round(img.naturalHeight * r);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').drawImage(img, 0, 0, w, h);
  return c.toDataURL('image/png');
}

/* ---------- muat pustaka PDF/Excel hanya saat dibutuhkan ---------- */
function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = () => rej(new Error('gagal memuat'));
    document.head.appendChild(s);
  });
}
async function ensureLib(nama, cek, urls) {
  if (cek()) return;
  for (let i = 0; i < urls.length; i++) {
    try { await loadScript(urls[i]); if (cek()) return; } catch (e) { /* coba sumber berikutnya */ }
  }
  throw new Error('Pustaka ' + nama + ' gagal dimuat. Periksa koneksi internet lalu coba lagi.');
}
