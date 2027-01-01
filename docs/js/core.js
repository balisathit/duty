// งานกิจการนักเรียน: ส่วนกลาง (ล็อกอิน เรียกเซิร์ฟเวอร์ วาดหน้า) · ระบบย่อยอยู่ใน duty.js homeroom.js sangha.js
const API = 'https://script.google.com/macros/s/AKfycbya4EZMHbbvFupiPaR4wwIo61JS6_U7U3C1cBADOdc8QagsRSaR8EVEcj4IiGhITPT1/exec';                       // ลิงก์ /exec ของ Apps Script "ระบบเวร"
const NFC = '/nfc-attendance/', VER = '2570-01-01f', GS = { Main: '2570-01-01c', Duty: '2570-01-01b', Homeroom: '2570-01-01c', Sangha: '2570-01-01c' };      // รุ่นไฟล์ .gs ที่เว็บนี้ต้องใช้
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'], MF = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const W = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'], WF = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const today = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);          // เวลาไทยเสมอ
const dow = d => new Date(d + 'T00:00:00Z').getUTCDay(), add = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const td = s => { if (!s) return 'เลือกวันที่'; const [y, m, d] = s.split('-'); return +d + ' ' + M[m - 1] + ' ' + (+y + 543); };
const wd = d => W[dow(d)] + ' ' + td(d), mt = m => MF[+m.slice(5) - 1] + ' ' + (+m.slice(0, 4) + 543);
const LS = { get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set(k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };
const IC = {
  home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10M10 20v-6h4v6"/>', cal: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4"/>',
  mine: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>', rec: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>', sum: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  hroom: '<path d="M4 20V5l8-2 8 2v15"/><path d="M9 20v-5h6v5M8 9h2M14 9h2"/>', hrec: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="m9 11 2 2 4-4"/>', hsum: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  hsign: '<path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6z"/><path d="m9 12 2 2 4-4"/>',
  hform: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M9 7h6M9 11h6M9 15h3"/>', hset: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  sgrec: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>', sgsum: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', sgset: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  adm: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.900 4.900 7 7M17 17l2.100 2.100M4.900 19.100 7 17M17 7l2.100-2.100"/>'
};
const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;

/* ---------- ข้อมูล / การเรียกเซิร์ฟเวอร์ ---------- */
let B = null, FAIL = '', NEEDLOGIN = false, BUSY = false;
const S = { pg: 'home', ay: '', all: false, fs: +LS.get('dt_fs') || 0 };
const sess = () => LS.get('nfc_sess'), off = () => !!B && B.me.officer, adm = () => !!B && B.me.admin;
async function api(action, p) {
  if (!API) throw new Error('ยังไม่ได้เชื่อมเซิร์ฟเวอร์');
  let r;
  try { r = await (await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...p, action, sess: sess() }) })).json(); }
  catch (e) { throw new Error('ติดต่อระบบไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'); }
  if (r.ok) return r;
  if (r.code === 'login') { LS.set('dt_mem', ''); B = null; NEEDLOGIN = true; if (dlg.open) dlg.close(); draw(); }
  throw new Error(r.error || 'ทำรายการไม่สำเร็จ');
}
const memKey = () => sess().slice(-12);
const save = () => LS.set('dt_mem', JSON.stringify({ k: memKey(), B }));
async function load() {
  if (!sess()) { B = null; NEEDLOGIN = true; LS.set('dt_mem', ''); return draw(); }
  if (!B) { try { const m = JSON.parse(LS.get('dt_mem') || 'null'); if (m && m.k === memKey()) { B = m.B; draw(); } } catch (e) {} }
  FAIL = ''; $('#upd').hidden = !B; if (!B) draw();
  try { const r = await api('boot', { ay: S.ay }); NEEDLOGIN = false; B = r; save(); if (!dirty() && !dlg.open) draw(); }
  catch (e) { if (!NEEDLOGIN) { if (B) toast(e.message); else { FAIL = e.message; draw(); } } }
  $('#upd').hidden = true;
}
/* ระบบย่อย: แต่ละไฟล์ (duty.js, homeroom.js) เพิ่มหน้าใน PG/V และเพิ่มตัวเองใน MOD
 * ทุกช่องใส่หรือไม่ใส่ก็ได้: click(t,k) submit(e) input(t,k) change(t) คืน true ถ้าจัดการแล้ว · after() หลังวาดหน้า · unsaved() ยังไม่บันทึก · toss() ทิ้งที่ยังไม่บันทึก
 * pending() มีงานค้างห้ามวาดทับ · keep() เก็บค่าที่พิมพ์ไว้ก่อนวาดใหม่ · fresh() ตอนกดรีเฟรช · year() ตอนเปลี่ยนปี */
const MOD = [], PG = [], V = {}, each = (f, ...a) => MOD.forEach(m => m[f] && m[f](...a)), any = (f, ...a) => MOD.some(m => m[f] && m[f](...a));
const unsaved = () => any('unsaved'), toss = () => each('toss'), dirty = () => unsaved() || any('pending');
let tt; const toast = t => { const e = $('#toast'); e.textContent = t; if (dlg.open) dlg.append(e); else document.body.append(e); e.hidden = false; clearTimeout(tt); tt = setTimeout(() => e.hidden = true, 3800); };

const PP = id => B.people.find(x => x.id === id) || { n: '?', s: '' }, nm = id => PP(id).n + ' ' + PP(id).s;
const why = d => { const h = B.off[d] || ''; if (/^วัน(ทำงาน|กิจกรรม)/.test(h)) return ''; return h || (B.brk.some(b => d >= b[0] && d <= b[1]) ? 'ปิดภาค' : ''); };
const pc = v => v === null ? '–' : (Math.round(v * 10) / 10).toString();

/* ---------- ชิ้นส่วนหน้าจอ ---------- */
const sysOf = p => (PG.find(x => x[0] === p) || [])[3] || 'd';
const pages = all => PG.filter(p => (all || (p[3] || 'd') === sysOf(S.pg)) && (!p[2] || p[2]()));
const date = (id, v) => `<span class="dw"><input type="date" id="${id}" value="${esc(v || '')}"><span><span>${v ? wd(v) : td(v)}</span>${ic('cal')}</span></span>`;
const opt = (L, v, h) => (h ? `<option value="">${h}</option>` : '') + L.map(([a, b]) => `<option value="${esc(a)}" ${a === v ? 'selected' : ''}>${esc(b)}</option>`).join('');
const pOpt = (v, h) => opt(B.people.filter(x => x.on || x.id === v).map(x => [x.id, x.n + ' ' + x.s]), v, h);
// แบ่งรายการห้องตามสถานที่
const bySite = (L, f) => [...new Set(L.map(r => r.s))].map((s, i, a) => (a.length > 1 ? `<p class="hst">${s ? 'ห้องเรียนวัด' + esc(s) : 'โรงเรียนหลัก'}</p>` : '') + L.filter(r => r.s === s).map(f).join('')).join('');
const dlg = $('#dlg'), show = () => { if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; };
const head = (a, b) => `<div class="dh"><div><h2>${a}</h2>${b || ''}</div><button class="btn sm" data-x type="button">ปิด</button></div>`;
const val = i => { const e = $('#' + i); return e ? e.value.trim() : ''; };
async function run(fn, b = $('#sv')) {
  if (BUSY) return; BUSY = true; const t = b && b.innerHTML; if (b) { b.disabled = true; b.innerHTML = '<span class="spin"></span> กำลังบันทึก'; } if ($('#fe')) $('#fe').innerHTML = '';
  try { await fn(); } catch (e) { const x = $('#fe'); if (x) { x.innerHTML = `<div class="err">${esc(e.message)}</div>`; x.scrollIntoView({ block: 'nearest' }); } else if (!NEEDLOGIN) toast(e.message); }
  finally { BUSY = false; if (b && b.isConnected) { b.disabled = false; b.innerHTML = t; } }
}
// อ่านไฟล์คำสั่งแล้วส่งให้เซิร์ฟเวอร์อ่านข้อความ ใช้ร่วมกันทุกระบบย่อย
function readOrder(inp, action, done) {
  const f = inp.files[0], fe = $('#fe'); if (!f) return;
  if (f.size > 15 * 1048576) { fe.innerHTML = '<div class="err">ไฟล์ใหญ่เกิน 15 MB</div>'; return; }
  inp.disabled = true; fe.innerHTML = '<div class="tip"><b><span class="spin"></span> กำลังอ่านไฟล์</b><span class="small">ใช้เวลาราวครึ่งนาที อย่าเพิ่งปิดหน้านี้</span></div>';
  const x = new FileReader(); x.onerror = () => { fe.innerHTML = '<div class="err">อ่านไฟล์ไม่ได้</div>'; };
  x.onload = async () => { try { done(await api(action, { file: { name: f.name, type: f.type, data: x.result.split(',')[1] } })); draw(); scrollTo(0, 0); } catch (err) { const q = $('#fe'); if (q) q.innerHTML = `<div class="err">${esc(err.message)}</div>`; if (inp.isConnected) { inp.disabled = false; inp.value = ''; } } };
  x.readAsDataURL(f);
}
function meBox() { const R_ = { admin: 'แอดมิน', exec: 'ผู้บริหาร (บันทึกแทนได้)', rec: 'ผู้บันทึกเวร', teacher: 'ครู' }; dlg.innerHTML = head(esc(B.me.name)) + `<div class="db f"><p>${R_[B.me.role]}${B.me.hr && !B.me.boss ? ' · ผู้กรอกโฮมรูม' : ''}${B.me.sign ? ' · ' + B.me.sign : ''}</p><div><a class="btn" href="${NFC}">ไประบบลงเวลา</a></div></div>`; show(); }

/* ---------- วาดหน้า ---------- */
function go(p) { if (p !== S.pg && unsaved()) { if (!confirm('ยังไม่ได้บันทึกข้อมูลในหน้านี้ ออกจากหน้านี้หรือไม่')) return; toss(); } S.pg = p; S.all = false; if (location.hash !== '#' + p) history.replaceState(null, '', '#' + p); draw(); scrollTo(0, 0); }
function draw() {
  document.body.style.zoom = [1, 1.12, 1.25][S.fs];
  const sys = $('#sys'), app = $('#app'), nav = $('#tabs'), b = $('#bnav'), me = $('#me'); me.hidden = !B; const old = adm() ? Object.keys(GS).filter(k => ((B.files || {})[k] || '') < GS[k]) : []; $('#test').hidden = !B || (B.hol && !old.length); $('#test').textContent = old.length ? 'ไฟล์ในเซิร์ฟเวอร์ยังเป็นรุ่นเก่า: ' + old.join(', ') + ' ให้วางไฟล์ใหม่แล้ว Deploy เป็น New version' : 'โหลดวันหยุดและวันพระจากระบบลงเวลาไม่ได้ ตารางอาจยังไม่เลื่อนตามวันพระ ลองรีเฟรชอีกครั้ง';
  if (!B) {
    nav.innerHTML = b.innerHTML = sys.innerHTML = '';
    app.innerHTML = NEEDLOGIN ? `<section class="card" style="max-width:460px;margin:24px auto;text-align:center"><h2>เข้าสู่ระบบก่อนใช้งาน</h2><p class="muted" style="margin:8px 0 16px">ใช้บัญชีเดียวกับระบบลงเวลา ถ้ายังไม่เคยเข้าระบบลงเวลา ให้ยืนยันตัวตนที่นั่นครั้งแรกครั้งเดียว</p><button class="btn line" id="li" style="width:100%">เข้าสู่ระบบด้วย LINE</button></section>` : FAIL ? `<section class="card" style="max-width:460px;margin:24px auto"><div class="err">${esc(FAIL)}</div><button class="btn pri" id="rf" style="margin-top:12px">ลองใหม่</button></section>` : '<p class="empty"><span class="spin"></span> กำลังโหลด</p>';
    return;
  }
  if (!pages().some(p => p[0] === S.pg)) S.pg = pages().length ? pages()[0][0] : 'home';
  const can = k => PG.some(p => (p[3] || 'd') === k && (!p[2] || p[2]()));                      // ระบบย่อยที่คนนี้ไม่มีสิทธิ์หรือยังไม่เปิดใช้ ไม่แสดงปุ่ม
  sys.innerHTML = [['d', 'วาระเวร<wbr><span style="white-space:nowrap">ประจำวัน</span>', 'home'], ['h', 'เช็คโฮมรูม', hr() ? 'hrec' : 'hroom'], ['s', 'บันทึกกิจสงฆ์', 'sgrec']].filter(x => can(x[0])).map((x, i, a) => a.length < 2 ? '' : `<button data-go="${x[2]}" class="${sysOf(S.pg) === x[0] ? 'on' : ''}" aria-pressed="${sysOf(S.pg) === x[0]}">${x[1]}</button>`).join('');
  me.textContent = B.me.name + ' · ' + { admin: 'แอดมิน', exec: 'ผู้บริหาร', rec: 'ผู้บันทึก', teacher: B.me.sign || 'ครู' }[B.me.role];
  const bt = i => pages().map(p => `<button data-go="${p[0]}" class="${S.pg === p[0] ? 'on' : ''}">${i && IC[p[0]] ? ic(p[0]) + `<span>${p[1]}</span>` : p[1]}</button>`).join('');
  nav.innerHTML = pages().length > 1 ? bt(0) : ''; b.style.gridTemplateColumns = `repeat(${pages().length},minmax(0,1fr))`; b.innerHTML = pages().length > 1 ? bt(1) : '';
  const ys = B.years.length > 1 ? ` · ปีการศึกษา <select id="ay" style="width:auto;min-height:34px;padding:2px 8px;font-size:14px">${opt(B.years.map(y => [y, String(+y + 543)]), B.ay)}</select>` : '';
  app.innerHTML = V[S.pg]() + `<p class="small muted" style="text-align:center">พัฒนาโดย พระมหากุลธร เพชรสมัย · เว็บ ${VER}${ys}<br><button class="link" id="rf">รีเฟรช</button></p>`;
  each('after');
}

/* ---------- เหตุการณ์ ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t || t.disabled) return; const k = t.dataset;
  if (k.go) go(k.go);
  else if ('x' in k) { if (!BUSY) dlg.close(); }
  else if (t.id === 'me') meBox();
  else if (t.id === 'fs') { S.fs = (S.fs + 1) % 3; LS.set('dt_fs', S.fs ? String(S.fs) : ''); each('keep'); draw(); }
  else if (t.id === 'li') location.href = NFC + '?next=duty&p=' + S.pg;
  else if (t.id === 'rf') { each('fresh'); load(); }
  else any('click', t, k);
});
document.addEventListener('submit', e => { any('submit', e); });
document.addEventListener('input', e => { const t = e.target; if (t.id === 'ay') { S.ay = t.value; each('year'); load(); } else any('input', t, t.dataset); });
document.addEventListener('change', e => { any('change', e.target, e.target.dataset); });
dlg.addEventListener('cancel', e => { if (BUSY) e.preventDefault(); });
addEventListener('beforeunload', e => { if (unsaved()) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && B && B.today !== today() && !dirty()) load(); });
