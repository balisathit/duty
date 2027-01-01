/* ระบบฝ่ายกิจการนักเรียน โรงเรียนบาลีสาธิตศึกษา มจร วข.เชียงใหม่ — เซิร์ฟเวอร์ (Google Apps Script)
 * Main.gs = ส่วนกลาง: ล็อกอิน สิทธิ์ รายชื่อครู วันหยุด อ่านไฟล์คำสั่ง และการรับรองแทนลายเซ็น · Duty.gs = วาระเวรประจำวัน · Homeroom.gs = เช็คโฮมรูม · Sangha.gs = บันทึกกิจสงฆ์
 * ทุกไฟล์อยู่ในโปรเจกต์ Apps Script เดียวกัน · หน้าเว็บ: GitHub Pages (docs/) · ทุกคำขอตรวจสิทธิ์ที่นี่
 *
 * ติดตั้ง: 1) วางทุกไฟล์ในโปรเจกต์เดียวกัน  2) Services (+) → Drive API → Add  3) เลือกฟังก์ชัน setup → Run → อนุญาตสิทธิ์
 *         4) Deploy → Web app · Execute as: Me · Who has access: Anyone → เอาลิงก์ /exec ใส่ใน docs/js/core.js
 *
 * เพิ่มระบบย่อย: ไฟล์ใหม่ต้องมี xxActions_() คืนรายการคำสั่ง และหัวตารางของชีต แล้วเพิ่มใน mods_() */
const MAIN_VER = '2570-01-01c', TZ = 'Asia/Bangkok';
const SHEET_ID = '1etc_F3VG85EzOpzsI3yMlDDN5p71jqCm3_FZviwLtWg';
const FOLDER_ID = '18EEM2rsl-Iggxu9M2p7qazlPLnX29Q67';                      // โฟลเดอร์เก็บไฟล์คำสั่งที่นำเข้า
const NFC_API = 'https://script.google.com/macros/s/AKfycbwCg4F2MIu7Ge8zfzWSkV4qe7f4RK8WrN6d89D5ZH4WZ4TePln5mbQ9XbBFiCxkZ2tF/exec';
const WEB = 'https://balisathit.github.io/duty/';
const SH_P = 'บุคคล', SH_S = 'ตั้งค่า', SH_L = 'Log', SH_G = 'รับรอง';
const HEAD_MAIN = {
  'บุคคล': ['รหัส', 'ชื่อ', 'สกุล/ฉายา', 'วันเวรประจำวัน', 'รหัส NFC', 'หน้าที่', 'ใช้งาน'],
  'ตั้งค่า': ['ค่า', 'ตั้งเป็น', 'คำอธิบาย'],
  'Log': ['เวลา', 'ผู้ทำ', 'ทำอะไร', 'รายละเอียด'],
  'รับรอง': ['รหัสเอกสาร', 'เรื่อง', 'สถานะ', 'รหัสผู้ทำ', 'ผู้ทำ', 'ในฐานะ', 'เมื่อ', 'เหตุผล', 'รหัสตรวจสอบ']
};
const P = { ID: 0, N: 1, S: 2, DOW: 3, NFC: 4, JOB: 5, ON: 6 };
const DOW = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'], TMP = 'รอยืนยัน — ', MAX_FILE = 15 * 1024 * 1024;

// ระบบย่อยที่ติดตั้ง (ตรวจตอนเรียกใช้ ไม่ใช่ตอนโหลด จึงเรียงไฟล์อย่างไรก็ได้ และไฟล์ไหนขาด ระบบอื่นยังทำงาน)
function mods_() {
  const o = [{ n: 'Main', v: MAIN_VER, head: HEAD_MAIN, act: mainActions_() }];
  if (typeof DUTY_VER !== 'undefined') o.push({ n: 'Duty', v: DUTY_VER, head: HEAD_DUTY, act: dutyActions_() });
  if (typeof HOME_VER !== 'undefined') o.push({ n: 'Homeroom', v: HOME_VER, head: HEAD_HOME, act: hrActions_() });
  if (typeof SANG_VER !== 'undefined') o.push({ n: 'Sangha', v: SANG_VER, head: HEAD_SANG, act: sgActions_() });
  return o;
}
function head_(n) { for (const m of mods_()) if (m.head[n]) return m.head[n]; throw new Error('ไม่รู้จักแท็บ ' + n); }
function mainActions_() {
  return { boot: { fn: boot_ }, drop: { fn: drop_, role: 'file' }, setPerson: { fn: setPerson_, role: 'admin' }, log: { fn: logList_, role: 'admin' },
           sign: { fn: sign_ }, pinSet: { fn: pinSet_ }, pinClear: { fn: pinClear_, role: 'admin' }, signSub: { fn: signSub_, role: 'boss' } };
}

/* ========================= ติดตั้ง ========================= */
function setup() {
  mods_().forEach(m => Object.keys(m.head).forEach(n => sh_(n)));
  DriveApp.getFolderById(FOLDER_ID).getName();
  const x = DocumentApp.create('ทดสอบสิทธิ์ (ลบได้)'); DriveApp.getFileById(x.getId()).setTrashed(true);
  if (typeof Drive === 'undefined') throw new Error('ยังไม่ได้เพิ่ม Drive API: กด + ที่ Services ด้านซ้าย → Drive API → Add แล้ว Run ใหม่');
  const h = hol_(true);
  Logger.log('พร้อมแล้ว · บุคคล ' + people_().length + ' คน · ไฟล์ ' + mods_().map(m => m.n + ' ' + m.v).join(', ') + ' · วันหยุด/วันพระจากระบบลงเวลา ' + Object.keys(h.days).length + ' วัน\nขั้นต่อไป: Deploy → New deployment → Web app');
}

/* ========================= รับคำขอ ========================= */
let SS_ = null;
function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'ver') return ContentService.createTextOutput(mods_().map(m => m.n + ' ' + m.v).join(' · '));
  return HtmlService.createHtmlOutput('<p style="font:18px sans-serif">งานกิจการนักเรียนอยู่ที่ <a target="_top" href="' + WEB + '">' + WEB + '</a></p>');
}
function doPost(e) {
  SS_ = null;
  let p = {};
  try {
    p = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const a = mods_().map(m => Object.prototype.hasOwnProperty.call(m.act, p.action) ? m.act[p.action] : null).filter(x => x)[0];
    if (!a) throw new Error('ไม่รู้จักคำสั่งนี้');
    const me = who_(p);
    if (a.role === 'officer' && !me.officer) throw new Error('เฉพาะผู้บันทึกเวร ผู้บริหาร และแอดมิน');
    if (a.role === 'file' && !me.officer && !me.hr) throw new Error('ไม่มีสิทธิ์จัดการไฟล์คำสั่ง');
    if (a.role === 'hr' && !me.hr) throw new Error('เฉพาะผู้กรอกโฮมรูม ผู้บริหาร และแอดมิน');
    if (a.role === 'sg' && !me.sg) throw new Error('เฉพาะผู้กรอกกิจสงฆ์ ผู้บริหาร และแอดมิน');
    if (a.role === 'boss' && !me.boss) throw new Error('เฉพาะผู้บริหารและแอดมิน');
    if (a.role === 'admin' && !me.admin) throw new Error('เฉพาะแอดมิน');
    return json_(Object.assign({ ok: true }, a.fn(p, me)));
  } catch (err) {
    if (err.name !== 'Error') console.error(p.action, err && err.stack);
    return json_({ ok: false, error: String(err.message || err), code: err.code || '' });
  }
}

/* ========================= ตัวช่วย ========================= */
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function ss_() { return SS_ || (SS_ = SpreadsheetApp.openById(SHEET_ID)); }
function sh_(n) {
  let s = ss_().getSheetByName(n);
  if (!s) { s = ss_().insertSheet(n); s.getRange(1, 1, 1, head_(n).length).setValues([head_(n)]).setFontWeight('bold'); s.setFrozenRows(1); }
  return s;
}
function iso_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v == null ? '' : v).trim(); }
function rows_(n) { const s = sh_(n), k = s.getLastRow(); return k < 2 ? [] : s.getRange(2, 1, k - 1, head_(n).length).getValues().filter(r => String(r[0]).trim()); }
function isDay_(v) { v = String(v || ''); return /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v ? v : ''; }
function add_(d, n) { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
function dow_(d) { return new Date(d + 'T00:00:00Z').getUTCDay(); }
function today_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'); }
function txt_(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n || 200); }
function safe_(v) { return typeof v === 'string' && /^[=+@\-]/.test(v) ? "'" + v : v; }       // กันข้อความกลายเป็นสูตร
function ar_(s) { return String(s).replace(/[๐-๙]/g, c => c.charCodeAt(0) - 0x0E50); }
function lock_(fn) { const l = LockService.getScriptLock(); l.waitLock(20000); try { return fn(); } finally { SpreadsheetApp.flush(); l.releaseLock(); } }
function log_(me, what, detail) { try { sh_(SH_L).appendRow([now_(), me.name, what, safe_(txt_(detail, 500))]); } catch (e) { console.error('log', e); } }
function norm_(s) { return String(s || '').replace(/[\s\u200b-\u200d\ufeff]/g, '').replace(/\u0E4D\u0E32/g, '\u0E33').replace(/^(นางสาว|น\.ส\.|นาง|นาย)/, ''); }function kv_() { const o = {}; rows_(SH_S).forEach(r => { o[String(r[0]).trim()] = r[1] instanceof Date && r[1].getFullYear() < 1950 ? Utilities.formatDate(r[1], TZ, 'HH:mm') : iso_(r[1]); }); return o; }
function setKv_(o) {
  lock_(() => { const s = sh_(SH_S), k = s.getLastRow() < 2 ? [] : s.getRange(2, 1, s.getLastRow() - 1, 1).getValues().map(r => String(r[0]).trim());
    Object.keys(o).forEach(x => { const i = k.indexOf(x); if (i >= 0) s.getRange(i + 2, 2).setValue(o[x]); else s.appendRow([x, o[x], '']); }); });
}
function str_(n) { return rows_(n).map(r => r.map(v => v instanceof Date ? iso_(v) : String(v == null ? '' : v).trim())); }
function putAll_(n, list) {
  const s = sh_(n), w = head_(n).length, old = s.getLastRow() - 1;
  if (list.length + 1 > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), list.length + 1 - s.getMaxRows());
  if (list.length) s.getRange(2, 1, list.length, w).setNumberFormat('@').setValues(list.map(r => r.map(v => safe_(String(v)))));
  if (old > list.length) s.getRange(list.length + 2, 1, old - list.length, w).clearContent();
}
/* ========================= คน / สิทธิ์ ========================= */
function people_() {
  return rows_(SH_P).map(r => ({ id: String(r[P.ID]).trim(), n: String(r[P.N]).trim(), s: String(r[P.S]).trim(), dow: Math.max(0, DOW.indexOf(String(r[P.DOW]).trim())), nfc: String(r[P.NFC]).trim(), job: String(r[P.JOB]).trim(),
                                 on: !(r[P.ON] === false || /^(false|ไม่)/i.test(String(r[P.ON]).trim())) }));
}
// จับคู่คนในระบบลงเวลากับแท็บ บุคคล: รหัส NFC ที่ตั้งไว้ → ชื่อเต็มตรง → สกุล/ฉายาตรงและมีคนเดียว
function match_(L, key, name) {
  const one = a => a.length === 1 ? a[0] : null, f = norm_(name), last = norm_(String(name).trim().split(/\s+/).pop());
  return one(L.filter(x => x.nfc && x.nfc === String(key))) || one(L.filter(x => !x.nfc && norm_(x.n + x.s) === f)) || (last.length >= 4 ? one(L.filter(x => !x.nfc && norm_(x.s) === last)) : null);
}
function needLogin_(m) { const e = new Error(m); e.code = 'login'; return e; }
function askNfc_(o) {
  let r;
  try { r = JSON.parse(UrlFetchApp.fetch(NFC_API, { method: 'post', contentType: 'text/plain', payload: JSON.stringify(o), muteHttpExceptions: true }).getContentText()); }
  catch (e) { throw new Error('ติดต่อระบบลงเวลาไม่ได้ชั่วคราว ลองใหม่อีกครั้ง'); }
  if (!r || !r.ok) throw new Error((r && r.error) || 'ระบบลงเวลาตอบกลับไม่สำเร็จ');
  return r;
}
function who_(p) {
  const tok = String(p.sess || '');
  if (!/^[a-f0-9]{40,80}$/i.test(tok)) throw needLogin_('กรุณาเข้าสู่ระบบด้วย LINE');
  const c = CacheService.getScriptCache(), k = 'w:' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, tok));
  let u = JSON.parse(c.get(k) || 'null');
  if (!u) {
    const r = askNfc_({ action: 'whoami', sess: tok });
    if (!r.me || !r.me.key) throw needLogin_('หมดเวลาเข้าสู่ระบบ กรุณาเข้าสู่ระบบด้วย LINE อีกครั้ง');
    u = { key: String(r.me.key), name: String(r.me.name), role: String(r.me.realRole || r.me.role) };
    c.put(k, JSON.stringify(u), 300);
  }
  const t = match_(people_().filter(x => x.on), u.key, u.name), admin = u.role === 'admin', exec = u.role === 'exec', rec = !!t && /ผู้บันทึก/.test(t.job);
  const kv = kv_(), boss = admin || exec, hr = boss || (!!t && typeof hrRecs_ === 'function' && hrRecs_(kv).indexOf(t.id) >= 0);
  return { key: u.key, name: u.name, pid: t ? t.id : '', admin, boss, hr, sg: boss || (!!t && typeof sgRecs_ === 'function' && sgRecs_(kv).indexOf(t.id) >= 0), sign: signAs_(t, kv), officer: admin || exec || rec, role: admin ? 'admin' : exec ? 'exec' : rec ? 'rec' : 'teacher' };
}
/* ========================= ปฏิทินวันทำงาน (อ่านจากระบบลงเวลา) =========================
 * วันพระ จ.–ศ. → เวรเลื่อนไปวันเสาร์ของสัปดาห์นั้น · วันหยุดอื่น/ปิดภาค → งดเวร ไม่นับ
 * เวรที่บันทึกผลแล้ว ยึดวันที่บันทึกไว้ ไม่เลื่อนตามปฏิทินที่แก้ภายหลัง */
function hol_(fresh) {
  const c = CacheService.getScriptCache();
  if (!fresh) { const a = c.get('hol'); if (a) return JSON.parse(a); }
  try {
    const t = today_(), r = askNfc_({ action: 'holidays', from: add_(t, -420), to: add_(t, 420) }), o = { days: {}, brk: [], ok: true };
    (r.holidays || []).forEach(x => { o.days[x.date] = String(x.name); });
    (r.academic || []).forEach(x => { if (x.type === 'ปิดภาค') o.brk.push([x.from, x.to]); });
    c.put('hol', JSON.stringify(o), 600); c.put('holOld', JSON.stringify(o), 21600);
    return o;
  } catch (e) {
    console.error('hol', e);
    const b = c.get('holOld');
    return b ? JSON.parse(b) : { days: {}, brk: [], ok: false };
  }
}
function offWhy_(d, H) {                                                        // '' = วันทำงาน
  const h = H.days[d] || '';
  if (/^วัน(ทำงาน|กิจกรรม)/.test(h)) return '';
  if (h) return h;
  if (H.brk.some(b => d >= b[0] && d <= b[1])) return 'ปิดภาค';
  return dow_(d) === 0 ? 'วันอาทิตย์' : '';
}
/* ---------- ภาคเรียนและวันมาเรียน ใช้ร่วมกันโฮมรูมและกิจสงฆ์ ---------- */
// ภาคเรียน: ค่าเริ่มต้น ภาค 1 = จันทร์แรกตั้งแต่ 15 พ.ค. 22 สัปดาห์ · ภาค 2 = จันทร์แรกของ พ.ย. 20 สัปดาห์ (ตรงกับแบบบันทึกเดิม) แอดมินแก้ได้
function hrTerm_(y, t, kv) {
  const c = String(kv['HR_TERM_' + y + '_' + t] || '').split('|');
  if (isDay_(c[0]) && Number(c[1]) > 0) return { a: c[0], n: Number(c[1]) };
  let d = t === '1' ? y + '-05-15' : y + '-11-01'; while (dow_(d) !== 1) d = add_(d, 1);
  return { a: d, n: t === '1' ? 22 : 20 };
}
function hrNow_(kv, d) { d = d || today_(); const y = ayStart_(d).slice(0, 4); return { y, t: d >= hrTerm_(y, '2', kv).a ? '2' : '1' }; }
// วันที่มาเรียนของสัปดาห์: วันทำงาน จ.–ศ. และวันเสาร์ที่เรียนแทนวันพระ
function hrDays_(a, H) { const L = []; let pra = 0; for (let i = 0; i < 5; i++) { const d = add_(a, i), w = offWhy_(d, H); if (!w) L.push(d); else if (w.indexOf('วันพระ') >= 0) pra = 1; } const s = add_(a, 5); if (pra && !offWhy_(s, H)) L.push(s); return L; }
function ayStart_(d) { const y = Number(d.slice(0, 4)); return (d.slice(5) >= '05-01' ? y : y - 1) + '-05-01'; }
function boot_(p, me) {
  const H = hol_(), from = isDay_((/^\d{4}$/.test(p.ay || '') ? p.ay : ayStart_(today_()).slice(0, 4)) + '-05-01'), to = (Number(from.slice(0, 4)) + 1) + '-04-30', files = {}; mods_().forEach(m => { files[m.n] = m.v; });
  const o = { ver: MAIN_VER, files, today: today_(), ay: from.slice(0, 4), years: [], hol: H.ok, off: H.days, brk: H.brk, me: { name: me.name, pid: me.pid, role: me.role, officer: me.officer, admin: me.admin, hr: me.hr, boss: me.boss, sg: me.sg, sign: me.sign },
              people: people_().map(x => me.admin ? x : { id: x.id, n: x.n, s: x.s, dow: x.dow, on: x.on }), conf: {}, orders: [], rows: [] };
  if (files.Duty) Object.assign(o, dutyBoot_(from, to, me, H));
  if (files.Homeroom) o.hr = hrBoot_(o.ay, me, H);
  return o;
}

/* ========================= อ่านไฟล์คำสั่ง (PDF สแกน) ใช้ร่วมกันทุกระบบย่อย ========================= */
function readFile_(p) {
  const f = p.file || {}, ok = { 'application/pdf': 1, 'image/jpeg': 1, 'image/png': 1 };
  if (!ok[f.type]) throw new Error('ใช้ได้เฉพาะไฟล์ PDF, JPG หรือ PNG');
  if (!f.data || f.data.length > MAX_FILE * 1.4) throw new Error('ไฟล์ว่างหรือใหญ่เกิน 15 MB');
  if (typeof Drive === 'undefined') throw new Error('แอดมินยังไม่ได้เพิ่ม Drive API ใน Apps Script (Services → Drive API → Add)');
  const blob = Utilities.newBlob(Utilities.base64Decode(f.data), f.type, txt_(f.name, 120) || 'คำสั่ง.pdf');
  const file = DriveApp.getFolderById(FOLDER_ID).createFile(blob).setName(TMP + blob.getName());
  let text = '', doc = null;
  try {
    doc = Drive.Files.create({ name: 'อ่านคำสั่ง (ชั่วคราว)', mimeType: 'application/vnd.google-apps.document' }, blob, { ocrLanguage: 'th', fields: 'id' });
    text = DocumentApp.openById(doc.id).getBody().getText();
  } catch (e) { console.error('ocr', e); file.setTrashed(true); throw new Error('อ่านไฟล์ไม่สำเร็จ: ' + e.message); }
  finally { if (doc) try { DriveApp.getFileById(doc.id).setTrashed(true); } catch (e) { console.error('ocr trash', e); } }
  return { file, text };
}
function tmpFile_(id) {
  let f; try { f = DriveApp.getFileById(String(id)); } catch (e) { throw new Error('ไม่พบไฟล์ที่อ่านไว้ ให้เลือกไฟล์ใหม่'); }
  if (f.getName().indexOf(TMP) !== 0 || !f.getParents().hasNext() || f.getParents().next().getId() !== FOLDER_ID) throw new Error('ไฟล์นี้ไม่ใช่ไฟล์ที่รอยืนยัน');
  return f;
}
function drop_(p) { tmpFile_(p.file).setTrashed(true); return {}; }
const TITLE = 'พระมหา|พระอธิการ|พระครูใบฎีกา|พระครูสังฆรักษ์|พระครูสมุห์|พระครูปลัด|พระครู|พระสมุห์|พระปลัด|พระใบฎีกา|พระ|สามเณร|นางสาว|น\\.\\s?ส\\.|นาย|นาง';
function lev_(a, b) {
  let p = []; for (let j = 0; j <= b.length; j++) p[j] = j;
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
  return p[b.length];
}
function bare_(n) { return String(n).replace(/[\s\u200b-\u200d\ufeff]/g, '').replace(/\u0E4D\u0E32/g, '\u0E33').replace(new RegExp('^(' + TITLE + ')'), ''); }
function meta_(h) {
  const n = /ที่\s*([๐-๙\d]{1,3})\s*\/\s*([๐-๙\d]{4})/.exec(h), k = /ภาคเรียน\s*ที่\s*([๑๒12])/.exec(h), y = /ปีการศึกษา\s*([๐-๙\d]{4})/.exec(h);
  return { no: n ? Number(ar_(n[1])) + '/' + ar_(n[2]) : '', term: k ? ar_(k[1]) : '', year: y ? ar_(y[1]) : '' };
}

/* ========================= แอดมิน ========================= */
function setPerson_(p, me) {
  const n = txt_(p.n, 60), s = txt_(p.s, 60), dw = Number(p.dow) || 0, job = ['', 'ผู้บันทึก', 'ผู้ตรวจ'].indexOf(p.job) >= 0 ? p.job : '';
  if (!n) throw new Error('ใส่ชื่อก่อน'); if (dw < 0 || dw > 5) throw new Error('วันเวรไม่ถูกต้อง');
  lock_(() => {
    const sh = sh_(SH_P), v = sh.getLastRow() < 2 ? [] : sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(r => String(r[0]).trim()); let i = p.id ? v.indexOf(String(p.id)) : v.length, id = p.id;
    if (i < 0) throw new Error('ไม่พบคนนี้');
    if (!id) id = 'P' + ('0' + (v.reduce((a, x) => Math.max(a, Number(x.replace(/\D/g, '')) || 0), 0) + 1)).slice(-2);
    sh.getRange(i + 2, 1, 1, 7).setValues([[id, safe_(n), safe_(s), dw ? DOW[dw] : '', safe_(txt_(p.nfc, 30)), job, p.on !== false]]);
  });
  log_(me, p.id ? 'แก้รายชื่อ' : 'เพิ่มรายชื่อ', n + ' ' + s + (dw ? ' · เวร' + DOW[dw] : '') + (job ? ' · ' + job : '') + (p.on === false ? ' · ไม่ใช้งาน' : ''));
  return {};
}
function logList_() { return { list: rows_(SH_L).slice(-80).reverse().map(r => [r[0] instanceof Date ? Utilities.formatDate(r[0], TZ, 'yyyy-MM-dd HH:mm') : String(r[0]).slice(0, 16), String(r[1]), String(r[2]), String(r[3])]) }; }

/* ========================= การรับรองแทนลายเซ็น =========================
 * เอกสารหนึ่งรายการ: ส่งตรวจ → รับรอง หรือ ส่งกลับ · รับรองแล้วล็อก แก้ได้เมื่อผู้ตรวจปลดล็อกพร้อมเหตุผล · ทุกขั้นเพิ่มแถวใหม่ในแท็บ รับรอง ไม่เขียนทับของเดิม
 * ผู้ตรวจ = หน้าที่ "ผู้ตรวจ" ในรายชื่อ หรือผู้ตรวจแทนในช่วงวันที่ที่ผู้บริหารตั้ง · ผู้กรอกรับรองงานตัวเองไม่ได้ แม้เป็นแอดมิน
 * PIN 6 หลักตั้งเอง เก็บแบบเข้ารหัสใน Script Properties ไม่อยู่ในชีต · ผิด 5 ครั้งพัก 15 นาที
 * เปิดใช้พร้อมแบบบันทึกโฮมรูมออนไลน์ (HR_ONLINE) */
function signOn_(kv) { return kv.HR_ONLINE === 'on'; }
function signAs_(t, kv) {                                                       // '' = ไม่มีสิทธิ์
  if (!t || !signOn_(kv)) return ''; if (/ผู้ตรวจ/.test(t.job)) return 'ผู้ตรวจ';
  const s = String(kv.SIGN_SUB || '').split('|'), d = today_(); return s[0] === t.id && d >= s[1] && d <= s[2] ? 'ปฏิบัติหน้าที่แทนผู้ตรวจ' : '';
}
function signLast_() { const o = {}; str_(SH_G).forEach(r => { o[r[0]] = { s: r[2], pid: r[3], by: r[4], as: r[5], at: r[6], why: r[7], code: r[8], sent: r[2] === 'ส่งตรวจ' ? r[3] : (o[r[0]] || {}).sent || '' }; }); return o; }
function signLocked_(x) { return !!x && (x.s === 'ส่งตรวจ' || x.s === 'รับรอง'); }
function signCode_(text) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8)).replace(/[^A-Za-z0-9]/g, '').slice(0, 12); }
function signDoc_(id) { if (/^hr-/.test(id) && typeof hrDoc_ === 'function') return hrDoc_(id); throw new Error('ไม่รู้จักเอกสารนี้'); }      // คืน { title, by: [ชื่อผู้กรอก], text, err, mine(me) }
function sign_(p, me) {
  const id = String(p.id || ''), act = String(p.act || ''), why = txt_(p.why, 200), kv = kv_(); if (!signOn_(kv)) throw new Error('ระบบรับรองยังไม่เปิดใช้');
  if (['ส่งตรวจ', 'ดึงกลับ', 'รับรอง', 'ส่งกลับ', 'ปลดล็อก'].indexOf(act) < 0) throw new Error('คำสั่งไม่ถูกต้อง'); if (!me.pid) throw new Error('บัญชีนี้ไม่มีชื่อในรายชื่อ');
  const sender = act === 'ส่งตรวจ' || act === 'ดึงกลับ'; if (sender ? !me.hr : !me.sign) throw new Error(sender ? 'เฉพาะผู้กรอก' : 'เฉพาะผู้ตรวจ');
  if ((act === 'ส่งกลับ' || act === 'ปลดล็อก') && !why) throw new Error('ใส่เหตุผลก่อน');
  if (act === 'รับรอง' || act === 'ปลดล็อก') pinCheck_(me.pid, p.pin);
  const out = lock_(() => {
    const cur = signLast_()[id], st = cur ? cur.s : '', doc = signDoc_(id), need = { 'ส่งตรวจ': ['', 'ดึงกลับ', 'ส่งกลับ', 'ปลดล็อก'], 'ดึงกลับ': ['ส่งตรวจ'], 'รับรอง': ['ส่งตรวจ'], 'ส่งกลับ': ['ส่งตรวจ'], 'ปลดล็อก': ['รับรอง'] }[act];
    if (need.indexOf(st) < 0) throw new Error('สถานะเปลี่ยนไปแล้ว (' + (st || 'ยังไม่ส่งตรวจ') + ') ให้กดรีเฟรช'); if (act === 'ส่งตรวจ' && doc.err) throw new Error(doc.err);
    if (act === 'รับรอง') { if (cur.pid === me.pid || doc.by.indexOf(me.name) >= 0) throw new Error('รับรองงานที่ตัวเองกรอกหรือส่งไม่ได้ ต้องให้ผู้ตรวจรูปอื่น'); if (p.code !== signCode_(doc.text)) throw new Error('ข้อมูลเปลี่ยนไปหลังเปิดดู ให้กดรีเฟรชแล้วตรวจใหม่'); }
    const r = [id, doc.title, act, me.pid, me.name, sender ? 'ผู้กรอก' : me.sign, now_(), why, act === 'รับรอง' || act === 'ส่งตรวจ' ? signCode_(doc.text) : '']; sh_(SH_G).appendRow(r.map(v => safe_(String(v)))); return doc.title;
  });
  log_(me, act, out + (why ? ' · ' + why : '')); return {};
}
function props_() { return PropertiesService.getScriptProperties(); }
function pinHash_(pid, salt, pin) { let h = pid + ':' + salt + ':' + pin; for (let i = 0; i < 60; i++) h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + h)); return h; }
function pinGet_(pid) { return JSON.parse(props_().getProperty('PIN_' + pid) || 'null'); }
function pinCheck_(pid, pin) {
  lock_(() => {
    const x = pinGet_(pid); if (!x || !x.h) { const e = new Error('ยังไม่ได้ตั้ง PIN'); e.code = 'pin'; throw e; }
    if (x.until && Date.now() < x.until) throw new Error('ใส่ PIN ผิดหลายครั้ง ลองใหม่ในอีก ' + Math.ceil((x.until - Date.now()) / 6e4) + ' นาที');
    const good = pinHash_(pid, x.s, String(pin || '')) === x.h; x.bad = good ? 0 : (x.bad || 0) + 1; x.until = 0; if (x.bad >= 5) { x.bad = 0; x.until = Date.now() + 9e5; }
    props_().setProperty('PIN_' + pid, JSON.stringify(x)); if (!good) throw new Error('PIN ไม่ถูกต้อง');
  });
}
function pinSet_(p, me) {
  if (!me.pid || !me.sign) throw new Error('เฉพาะผู้ตรวจ'); const pin = String(p.pin || ''), x = pinGet_(me.pid);
  if (!/^\d{6}$/.test(pin)) throw new Error('PIN ต้องเป็นตัวเลข 6 หลัก'); if (/^(\d)\1{5}$/.test(pin) || pin === '123456' || pin === '654321') throw new Error('PIN นี้เดาง่ายเกินไป');
  if (x && x.h) pinCheck_(me.pid, p.old);
  const s = Utilities.getUuid(); props_().setProperty('PIN_' + me.pid, JSON.stringify({ s, h: pinHash_(me.pid, s, pin) })); log_(me, x && x.h ? 'เปลี่ยน PIN' : 'ตั้ง PIN', ''); return {};
}
function pinClear_(p, me) {
  const t = people_().filter(x => x.id === String(p.pid))[0]; if (!t) throw new Error('ไม่พบชื่อนี้');
  props_().setProperty('PIN_' + t.id, JSON.stringify({ clr: me.name + ' เมื่อ ' + now_().slice(0, 16) })); log_(me, 'ล้าง PIN', t.n + ' ' + t.s); return {};
}
function signSub_(p, me) {
  const t = p.pid ? people_().filter(x => x.id === String(p.pid) && x.on)[0] : null; if (p.pid && !t) throw new Error('ไม่พบชื่อนี้'); if (t && (!isDay_(p.a) || !isDay_(p.b) || p.a > p.b)) throw new Error('ใส่วันเริ่มและวันสิ้นสุดให้ถูกต้อง');
  setKv_({ SIGN_SUB: t ? t.id + '|' + p.a + '|' + p.b : '-' }); log_(me, 'ตั้งผู้ตรวจแทน', t ? t.n + ' ' + t.s + ' ' + p.a + ' ถึง ' + p.b : 'ยกเลิก'); return {};
}
