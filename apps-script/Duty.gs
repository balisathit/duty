/* ระบบเวรประจำวันและเวรให้ข้อคิด โรงเรียนบาลีสาธิตศึกษา มจร วข.เชียงใหม่ — เซิร์ฟเวอร์ (Google Apps Script)
 * หน้าเว็บ: GitHub Pages (docs/index.html) · ทุกคำขอตรวจสิทธิ์ที่นี่ · ล็อกอินและปฏิทินวันทำงานมาจากระบบลงเวลา NFC
 *
 * ติดตั้ง: 1) โปรเจกต์ Apps Script ใหม่ วางไฟล์นี้  2) Services (+) → Drive API → Add  3) เลือกฟังก์ชัน setup → Run → อนุญาตสิทธิ์
 *         4) Deploy → New deployment → Web app · Execute as: Me · Who has access: Anyone → เอาลิงก์ /exec ใส่ในหน้าเว็บ
 *
 * สิทธิ์: แอดมิน NFC = ทุกอย่าง · ผู้บันทึก (ตั้งในแท็บ บุคคล) และผู้บริหาร NFC = บันทึกผล สลับเวร นำเข้าคำสั่ง ดูสรุป
 *        คนอื่น = ดูตารางเวร และผลของตัวเองเท่านั้น */
const VER = '2569-12-31a', TZ = 'Asia/Bangkok';
const SHEET_ID = '1etc_F3VG85EzOpzsI3yMlDDN5p71jqCm3_FZviwLtWg';
const FOLDER_ID = '18EEM2rsl-Iggxu9M2p7qazlPLnX29Q67';                      // โฟลเดอร์เก็บไฟล์คำสั่งที่นำเข้า
const NFC_API = 'https://script.google.com/macros/s/AKfycbwCg4F2MIu7Ge8zfzWSkV4qe7f4RK8WrN6d89D5ZH4WZ4TePln5mbQ9XbBFiCxkZ2tF/exec';
const WEB = 'https://balisathit.github.io/duty/';
const SH_P = 'บุคคล', SH_R = 'เวร', SH_O = 'คำสั่ง', SH_S = 'ตั้งค่า', SH_L = 'Log';
const HEAD = {
  'บุคคล': ['รหัส', 'ชื่อ', 'สกุล/ฉายา', 'วันเวรประจำวัน', 'รหัส NFC', 'หน้าที่', 'ใช้งาน'],
  'เวร': ['รหัส', 'วันที่ตามตาราง', 'ประเภท', 'รหัสคน', 'ชื่อ (อ่านอย่างเดียว)', 'ผล', 'วันปฏิบัติจริง', 'หมายเหตุ', 'บันทึกโดย', 'บันทึกเมื่อ', 'ที่มา', 'คนเดิมตามตาราง'],
  'คำสั่ง': ['รหัส', 'เลขที่คำสั่ง', 'ภาคเรียน', 'ปีการศึกษา', 'เริ่ม', 'สิ้นสุด', 'รหัสไฟล์', 'นำเข้าโดย', 'เมื่อ'],
  'ตั้งค่า': ['ค่า', 'ตั้งเป็น', 'คำอธิบาย'],
  'Log': ['เวลา', 'ผู้ทำ', 'ทำอะไร', 'รายละเอียด']
};
const P = { ID: 0, N: 1, S: 2, DOW: 3, NFC: 4, JOB: 5, ON: 6 };
const R = { ID: 0, D: 1, T: 2, P: 3, NAME: 4, RES: 5, AD: 6, NOTE: 7, BY: 8, AT: 9, SRC: 10, OLD: 11 }, RW = 12;
const DAILY = 'ประจำวัน', TALK = 'ให้ข้อคิด', RESULTS = ['ปฏิบัติ', 'สาย', 'ไม่ปฏิบัติ', 'ราชการ', 'ลา'];
const DOW = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'], TMP = 'รอยืนยัน — ', MAX_FILE = 15 * 1024 * 1024;

/* ========================= ติดตั้ง ========================= */
function setup() {
  Object.keys(HEAD).forEach(n => sh_(n));
  DriveApp.getFolderById(FOLDER_ID).getName();
  const x = DocumentApp.create('ทดสอบสิทธิ์ (ลบได้)'); DriveApp.getFileById(x.getId()).setTrashed(true);
  if (typeof Drive === 'undefined') throw new Error('ยังไม่ได้เพิ่ม Drive API: กด + ที่ Services ด้านซ้าย → Drive API → Add แล้ว Run ใหม่');
  const h = hol_(true);
  Logger.log('พร้อมแล้ว · บุคคล ' + people_().length + ' คน · เวร ' + rows_(SH_R).length + ' แถว · วันหยุด/วันพระจากระบบลงเวลา ' + Object.keys(h.days).length + ' วัน\nขั้นต่อไป: Deploy → New deployment → Web app');
}

/* ========================= รับคำขอ ========================= */
let SS_ = null;
function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'ver') return ContentService.createTextOutput(VER);
  return HtmlService.createHtmlOutput('<p style="font:18px sans-serif">ระบบเวรอยู่ที่ <a target="_top" href="' + WEB + '">' + WEB + '</a></p>');
}
const ACTIONS = {
  boot: { fn: boot_ }, save: { fn: save_, role: 'officer' }, change: { fn: change_, role: 'officer' }, swap: { fn: swap_, role: 'officer' }, nfc: { fn: nfc_, role: 'officer' },
  ocr: { fn: ocr_, role: 'officer' }, drop: { fn: drop_, role: 'officer' }, import: { fn: import_, role: 'officer' },
  setPerson: { fn: setPerson_, role: 'admin' }, setConf: { fn: setConf_, role: 'admin' }, log: { fn: logList_, role: 'admin' }
};
function doPost(e) {
  SS_ = null;
  let p = {};
  try {
    p = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const a = Object.prototype.hasOwnProperty.call(ACTIONS, p.action) ? ACTIONS[p.action] : null;
    if (!a) throw new Error('ไม่รู้จักคำสั่งนี้');
    const me = who_(p);
    if (a.role === 'officer' && !me.officer) throw new Error('เฉพาะผู้บันทึกเวร ผู้บริหาร และแอดมิน');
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
  if (!s) { s = ss_().insertSheet(n); s.getRange(1, 1, 1, HEAD[n].length).setValues([HEAD[n]]).setFontWeight('bold'); s.setFrozenRows(1); }
  return s;
}
function iso_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v == null ? '' : v).trim(); }
function rows_(n) { const s = sh_(n), k = s.getLastRow(); return k < 2 ? [] : s.getRange(2, 1, k - 1, HEAD[n].length).getValues().filter(r => String(r[0]).trim()); }
function duty_() { return rows_(SH_R).map(r => { r[R.D] = iso_(r[R.D]); r[R.AD] = iso_(r[R.AD]); [R.ID, R.T, R.P, R.RES, R.NOTE, R.OLD].forEach(k => { r[k] = String(r[k] == null ? '' : r[k]).trim(); }); return r; }); }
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
function norm_(s) { return String(s || '').replace(/[\s\u200b-\u200d\ufeff]/g, '').replace(/\u0E4D\u0E32/g, '\u0E33').replace(/^(นางสาว|น\.ส\.|นาง|นาย)/, ''); }
function writeDuty_(list) {
  const s = sh_(SH_R), old = s.getLastRow() - 1;
  list.sort((a, b) => a[R.D] < b[R.D] ? -1 : a[R.D] > b[R.D] ? 1 : a[R.T] === b[R.T] ? 0 : a[R.T] === TALK ? -1 : 1);
  if (list.length + 1 > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), list.length + 1 - s.getMaxRows());
  if (list.length) s.getRange(2, 1, list.length, RW).setNumberFormat('@').setValues(list.map(r => r.map((v, i) => safe_(i === R.AT && v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm:ss') : iso_(v)))));
  if (old > list.length) s.getRange(list.length + 2, 1, old - list.length, RW).clearContent();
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
  return { key: u.key, name: u.name, pid: t ? t.id : '', admin, officer: admin || exec || rec, role: admin ? 'admin' : exec ? 'exec' : rec ? 'rec' : 'teacher' };
}
function conf_() {
  const o = { LATE_AT: '08:10', LATE_CUT: '20', SIGN_REC: '', SIGN_CHECK: '' };
  rows_(SH_S).forEach(r => { o[String(r[0]).trim()] = r[1] instanceof Date ? Utilities.formatDate(r[1], TZ, 'HH:mm') : String(r[1]).trim(); });
  return o;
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
function eff_(r, H) {
  if (r[R.RES]) return [r[R.AD] || r[R.D], ''];
  const d = r[R.D], w = offWhy_(d, H);
  if (!w) return [d, ''];
  const k = dow_(d), sat = add_(d, 6 - k);
  if (w.indexOf('วันพระ') >= 0 && k >= 1 && k <= 5 && !offWhy_(sat, H)) return [sat, 'เลื่อนจากวันพระ'];
  return ['', w];
}

/* ========================= อ่านข้อมูล ========================= */
function ayStart_(d) { const y = Number(d.slice(0, 4)); return (d.slice(5) >= '05-01' ? y : y - 1) + '-05-01'; }
function boot_(p, me) {
  const H = hol_(), all = duty_(), from = isDay_((/^\d{4}$/.test(p.ay || '') ? p.ay : ayStart_(today_()).slice(0, 4)) + '-05-01'), to = (Number(from.slice(0, 4)) + 1) + '-04-30', cf = conf_();
  const years = all.map(r => ayStart_(r[R.D]).slice(0, 4)).filter((x, i, a) => a.indexOf(x) === i).sort();
  return { ver: VER, today: today_(), ay: from.slice(0, 4), years, hol: H.ok, off: H.days, brk: H.brk, me: { name: me.name, pid: me.pid, role: me.role, officer: me.officer, admin: me.admin },
           conf: { late: cf.LATE_AT, cut: Number(cf.LATE_CUT) || 0, sr: cf.SIGN_REC, sc: cf.SIGN_CHECK },
           people: people_().map(x => me.admin ? x : { id: x.id, n: x.n, s: x.s, dow: x.dow, on: x.on }),
           orders: me.officer ? rows_(SH_O).map(o => ({ no: String(o[1]), term: String(o[2]), year: String(o[3]), a: iso_(o[4]), b: iso_(o[5]), url: o[6] ? 'https://drive.google.com/file/d/' + o[6] + '/view' : '', by: String(o[7]) })) : [],
           rows: all.filter(r => r[R.D] >= from && r[R.D] <= to).map(r => out_(r, me, H)) };
}
// ครูทั่วไปเห็นผลและหมายเหตุเฉพาะของตัวเอง
function out_(r, me, H) {
  const e = eff_(r, H), see = me.officer || (me.pid && r[R.P] === me.pid);
  return { i: r[R.ID], d: r[R.D], t: r[R.T] === TALK ? 'k' : 'd', p: r[R.P], e: e[0], w: e[1], r: see ? r[R.RES] : '', n: see ? r[R.NOTE] : '', o: r[R.OLD], by: me.officer ? String(r[R.BY] || '') : '' };
}
// เวลาแตะบัตร/การลา/ไปราชการของวันนั้น เพื่อช่วยผู้บันทึก (สิทธิ์เห็นรายละเอียดการลาเป็นไปตามระบบลงเวลา)
function nfc_(p) {
  const d = isDay_(p.d); if (!d) throw new Error('วันที่ไม่ถูกต้อง');
  const r = askNfc_({ action: 'day', type: 'teacher', date: d, sess: p.sess }), L = people_().filter(x => x.on), o = {};
  (r.people || []).forEach(x => { const m = match_(L, x.key, x.name); if (m) o[m.id] = { t: x.in || '', l: x.leave ? x.leave.type : '', part: x.leave ? x.leave.part : '', off: !!x.offDuty, ex: !!x.exempt || !!x.act }; });
  return { d, m: o };
}

/* ========================= บันทึกผล / เปลี่ยนคน / สลับเวร ========================= */
function save_(p, me) {
  const items = Array.isArray(p.items) ? p.items.slice(0, 60) : [];
  if (!items.length) throw new Error('ไม่มีรายการให้บันทึก');
  const H = hol_(), t = today_(), done = [];
  const out = lock_(() => {
    const all = duty_(), by = {}; all.forEach((r, i) => { by[r[R.ID]] = i; });
    const res = items.map(x => {
      const i = by[String(x.id)]; if (i === undefined) throw new Error('ไม่พบเวรบางรายการ ให้กดรีเฟรชแล้วลองใหม่');
      const r = all[i], v = String(x.r || ''), old = r[R.RES];
      if (v && RESULTS.indexOf(v) < 0) throw new Error('ผลไม่ถูกต้อง');
      if (v === 'สาย' && r[R.T] === TALK) throw new Error('เวรให้ข้อคิดไม่มีสถานะสาย');
      if (v && !old) {
        const e = eff_(r, H)[0];
        if (!e) throw new Error('วันนั้นงดเวร บันทึกผลไม่ได้');
        if (e > t && v !== 'ราชการ' && v !== 'ลา') throw new Error('ยังไม่ถึงวันเวร บันทึกล่วงหน้าได้เฉพาะลาหรือราชการ');
        r[R.AD] = e;
      }
      if (!v) r[R.AD] = '';
      r[R.RES] = v; r[R.NOTE] = v ? txt_(x.n, 150) : ''; r[R.BY] = v ? me.name : ''; r[R.AT] = v ? now_() : '';
      if (old !== v) done.push(r[R.D] + ' ' + r[R.T] + ' ' + r[R.NAME] + ': ' + (old || 'ว่าง') + ' → ' + (v || 'ว่าง'));
      return i;
    });
    const hit = res.map(i => all[i]); writeDuty_(all);
    return hit;
  });
  if (done.length) log_(me, 'บันทึกผลเวร', done.join(' · '));
  return { rows: out.map(r => out_(r, me, H)) };
}
function open_(all, id) { const r = all.filter(x => x[R.ID] === String(id))[0]; if (!r) throw new Error('ไม่พบเวรนี้ ให้กดรีเฟรชแล้วลองใหม่'); if (r[R.RES]) throw new Error('เวรนี้บันทึกผลแล้ว ต้องล้างผลก่อนจึงเปลี่ยนคนได้'); return r; }
function put_(r, x) { if (!r[R.OLD]) r[R.OLD] = r[R.P]; r[R.P] = x.id; r[R.NAME] = x.n + ' ' + x.s; if (r[R.OLD] === r[R.P]) r[R.OLD] = ''; }
function clash_(all, list) { list.forEach(r => { if (all.some(x => x !== r && x[R.D] === r[R.D] && x[R.T] === r[R.T] && x[R.P] === r[R.P])) throw new Error(r[R.NAME] + ' มีเวร' + r[R.T] + 'ในวันนั้นอยู่แล้ว'); }); }
function change_(p, me) {
  const x = people_().filter(q => q.id === String(p.pid) && q.on)[0]; if (!x) throw new Error('ไม่พบชื่อที่เลือก');
  const H = hol_(); let was = '';
  const r = lock_(() => { const all = duty_(), q = open_(all, p.id); was = q[R.NAME]; put_(q, x); clash_(all, [q]); writeDuty_(all); return q; });
  log_(me, 'เปลี่ยนคนเวร', r[R.D] + ' ' + r[R.T] + ': ' + was + ' → ' + r[R.NAME]);
  return { rows: [out_(r, me, H)] };
}
function swap_(p, me) {
  const H = hol_();
  const L = lock_(() => {
    const all = duty_(), a = open_(all, p.id), b = open_(all, p.id2), ps = people_();
    if (a === b || a[R.T] !== b[R.T]) throw new Error('สลับได้เฉพาะเวรประเภทเดียวกัน');
    const pa = ps.filter(q => q.id === a[R.P])[0], pb = ps.filter(q => q.id === b[R.P])[0]; if (!pa || !pb) throw new Error('ไม่พบชื่อในรายชื่อ');
    put_(a, pb); put_(b, pa); clash_(all, [a, b]); writeDuty_(all); return [a, b];
  });
  log_(me, 'สลับเวร', L[0][R.T] + ': ' + L[0][R.D] + ' ' + L[0][R.NAME] + ' ↔ ' + L[1][R.D] + ' ' + L[1][R.NAME]);
  return { rows: L.map(r => out_(r, me, H)) };
}

/* ========================= นำเข้าคำสั่ง (PDF สแกน) ========================= */
function ocr_(p) {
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
  const r = parseOrder_(text, people_().filter(x => x.on));
  if (!r.rows.length) { file.setTrashed(true); throw new Error('ไม่พบตารางเวรในไฟล์นี้ ตรวจว่าเป็นคำสั่งให้ข้อคิดและภาพชัดพอ'); }
  return Object.assign({ file: file.getId() }, r);
}
function tmpFile_(id) {
  let f; try { f = DriveApp.getFileById(String(id)); } catch (e) { throw new Error('ไม่พบไฟล์ที่อ่านไว้ ให้เลือกไฟล์ใหม่'); }
  if (f.getName().indexOf(TMP) !== 0 || !f.getParents().hasNext() || f.getParents().next().getId() !== FOLDER_ID) throw new Error('ไฟล์นี้ไม่ใช่ไฟล์ที่รอยืนยัน');
  return f;
}
function drop_(p) { tmpFile_(p.file).setTrashed(true); return {}; }

const MON = { 'ม.ค.': 1, 'ก.พ.': 2, 'มี.ค.': 3, 'เม.ย.': 4, 'พ.ค.': 5, 'พ.ศ.': 5, 'มิ.ย.': 6, 'ก.ค.': 7, 'ส.ค.': 8, 'ก.ย.': 9, 'ต.ค.': 10, 'พ.ย.': 11, 'ธ.ค.': 12 };     // OCR มักอ่าน พ.ค. เป็น พ.ศ.
const TITLE = 'พระมหา|พระอธิการ|พระครูใบฎีกา|พระครูสังฆรักษ์|พระครูสมุห์|พระครูปลัด|พระครู|พระสมุห์|พระปลัด|พระใบฎีกา|พระ|สามเณร|นางสาว|น\\.\\s?ส\\.|นาย|นาง';
function lev_(a, b) {
  let p = []; for (let j = 0; j <= b.length; j++) p[j] = j;
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
  return p[b.length];
}
function bare_(n) { return String(n).replace(/[\s\u200b-\u200d\ufeff]/g, '').replace(/\u0E4D\u0E32/g, '\u0E33').replace(new RegExp('^(' + TITLE + ')'), ''); }
/* แปลงข้อความที่อ่านได้เป็นตาราง: อ่าน ชื่อ / วันในสัปดาห์ / วันที่ แยกเป็น 3 แถว แล้วจับคู่ตามลำดับ
 *  - ชื่อ: เทียบกับรายชื่อครู ทนตัวสะกดเพี้ยน · ถ้าลำดับสลับกันในสัปดาห์ จัดตามวันประจำของคนนั้น
 *  - วันที่: ยึด "วันในสัปดาห์" เป็นหลัก วันที่ที่พิมพ์คลาดหรืออ่านไม่ออก คำนวณให้ แล้วติดธงให้ตรวจ */
function parseOrder_(raw, people) {
  const t = String(raw).replace(/\u0E4D\u0E32/g, '\u0E33').replace(/[*|\u200b-\u200d\ufeff]/g, ' '), warn = [];
  const a = t.search(/สัปดาห์|ตาราง\s*เรียน|วันจันทร์/); if (a < 0) return { rows: [], warn, meta: {} };
  const body = t.slice(a), z = t.search(/สั่ง\s*ณ/), all = z > a ? t.slice(a, z) : body, dates = z > a ? t.slice(0, z) : t;   // วันที่แถวแรกอาจถูกอ่านมาก่อนหัวตาราง
  const cut = all.search(/ห้องเรียน\s*วัด/), main = cut > 0 ? all.slice(0, cut) : all;           // ตารางห้องเรียนวัดดอนจั่น/แม่อีดอยู่ถัดไป ไม่นำเข้า
  const DN = { 'จันทร์': 1, 'อังคาร': 2, 'พุธ': 3, 'พฤหัส': 4, 'ศุกร์': 5 }, wd = [], tok = [], names = []; let m;
  const rw = /วัน\s*(จันทร์|อังคาร|พุธ|พฤหัส|ศุกร์)/g; while ((m = rw.exec(main))) wd.push(DN[m[1]]);
  const rd = /([๐-๙\d]{1,2})?\s*(ม\.ค\.|ก\.พ\.|มี\.ค\.|เม\.ย\.|พ\.ค\.|พ\.ศ\.|มิ\.ย\.|ก\.ค\.|ส\.ค\.|ก\.ย\.|ต\.ค\.|พ\.ย\.|ธ\.ค\.)\s*([๐-๙\d]{4})/g;
  while ((m = rd.exec(dates))) { if (!m[1] && m[2] === 'พ.ศ.') continue; const d = Number(ar_(m[1] || '0')), y = Number(ar_(m[3])) - 543; if (y > 2000 && y < 2200 && d <= 31) tok.push({ d, m: MON[m[2]], y, iso: d ? isDay_(y + '-' + ('0' + MON[m[2]]).slice(-2) + '-' + ('0' + d).slice(-2)) : '' }); }
  const rn = new RegExp('(?<=^|\\s)(' + TITLE + ')\\s*([ก-๛]+)(?:\\s+([ก-๛]+))?', 'g'), key = people.map(x => ({ x, k: bare_(x.n), s: norm_(x.s) }));
  while ((m = rn.exec(main))) {
    rn.lastIndex -= (m[3] || '').length;
    const f = bare_(m[2]), b = key.map(q => ({ q, v: lev_(f, q.k) / Math.max(f.length, q.k.length, 1) })).sort((x, y) => x.v - y.v)[0];
    if (f.length < 2) continue;
    if (b && b.v <= 0.34) names.push({ pid: b.q.x.id, dow: b.q.x.dow, fz: b.v > 0 });
    else names.push({ pid: '', nn: m[1].replace(/\s/g, '') + (/^น/.test(m[1]) && /\.$/.test(m[1]) ? ' ' : '') + m[2], ns: m[3] && !/^วัน/.test(m[3]) ? m[3] : '', dow: 0 });
  }
  const N = Math.max(wd.length, tok.length === names.length ? names.length : 0), meta = meta_(t.slice(0, a));
  if (!N || !tok.some(x => x.iso)) return { rows: [], warn, meta };
  const day = i => wd.length === N ? wd[i] : ((wd[0] || 1) - 1 + i) % 5 + 1;
  // วันประจำของคนที่ไม่มีเวรประจำวัน: ดูจากตำแหน่งที่พบบ่อยในคำสั่งนี้
  if (names.length === N) { const c = {}; names.forEach((n, i) => { if (n.pid && !n.dow) { const o = c[n.pid] = c[n.pid] || {}; o[day(i)] = (o[day(i)] || 0) + 1; } }); names.forEach(n => { if (n.pid && !n.dow) n.dow = Number(Object.keys(c[n.pid]).sort((x, y) => c[n.pid][y] - c[n.pid][x])[0]); }); }
  const rows = []; let prev = '', ti = 0; const q = names.slice();
  for (let i = 0; i < N; i++) {
    const k = day(i), r = { p: '', f: [] };
    // วันที่
    const near = iso => { for (const s of [0, -1, 1, -2, 2, -3, 3]) if (dow_(add_(iso, s)) === k) return add_(iso, s); return ''; };
    let want = ''; if (prev) { want = add_(prev, 1); while (dow_(want) !== k) want = add_(want, 1); }
    const x = tok[ti];
    if (!want) { const j = tok.findIndex(z => z.iso); want = near(tok[j].iso); if (j > 0) { want = add_(want, -7 * Math.floor(j / 5)); } }
    if (x && !x.iso) { r.d = want; r.f.push('วันที่อ่านไม่ออก'); ti++; }
    else if (x) {
      const gap = (new Date(x.iso) - new Date(want)) / 864e5;
      const nx = add_(want, k === 5 ? 3 : 1);
      if (gap > 0 && x.iso === nx && tok.length - ti < N - i) { r.d = want; r.f.push('วันที่อ่านไม่ออก'); }
      else if (Math.abs(gap) <= 3) { r.d = want; r.src = x.iso; if (gap) r.f.push('วันที่ในคำสั่งไม่ตรงกับวันในสัปดาห์'); ti++; }
      else if (gap > 3 && tok.length - ti >= N - i) { r.d = near(x.iso); r.src = x.iso; if (r.d !== x.iso) r.f.push('วันที่ในคำสั่งไม่ตรงกับวันในสัปดาห์'); ti++; }
      else { r.d = want; r.f.push('วันที่อ่านไม่ออก'); if (gap < -3) ti++; }
    } else { r.d = want; r.f.push('วันที่อ่านไม่ออก'); }
    prev = r.d;
    // ชื่อ
    let j = q.length && q[0].dow === k ? 0 : q.slice(0, 5).findIndex(z => z.dow === k);
    if (j < 0) j = q.length && (q[0].dow === 0 || q.length >= N - i) ? 0 : -1;
    if (j >= 0) { const n = q.splice(j, 1)[0]; r.p = n.pid; if (!n.pid) { r.nn = n.nn; r.ns = n.ns; r.f.push('ชื่อไม่อยู่ในรายชื่อ'); } else if (n.dow && n.dow !== k) r.f.push('คนละวันกับเวรประจำ'); }
    else r.f.push('ชื่ออ่านไม่ออก');
    rows.push(r);
  }
  if (names.length !== N) warn.push('อ่านชื่อได้ ' + names.length + ' จาก ' + N + ' แถว ตรวจชื่อให้ครบ');
  const sh = rows.filter(r => r.src && r.src !== r.d);
  return { rows, warn, meta, shift: sh.length };
}
function meta_(h) {
  const n = /ที่\s*([๐-๙\d]{1,3})\s*\/\s*([๐-๙\d]{4})/.exec(h), k = /ภาคเรียน\s*ที่\s*([๑๒12])/.exec(h), y = /ปีการศึกษา\s*([๐-๙\d]{4})/.exec(h);
  return { no: n ? Number(ar_(n[1])) + '/' + ar_(n[2]) : '', term: k ? ar_(k[1]) : '', year: y ? ar_(y[1]) : '' };
}

function import_(p, me) {
  const L = (Array.isArray(p.rows) ? p.rows : []).slice(0, 250), seen = {}, no = txt_(p.no, 20), term = String(p.term || ''), year = String(p.year || '');
  if (!L.length) throw new Error('ไม่มีรายการให้นำเข้า');
  if (!/^\d{1,4}\/\d{4}$/.test(no)) throw new Error('ใส่เลขที่คำสั่ง เช่น 40/2569');
  if (!/^[12]$/.test(term) || !/^25\d{2}$/.test(year)) throw new Error('ใส่ภาคเรียนและปีการศึกษาให้ครบ');
  L.forEach(x => {
    if (!isDay_(x.d) || dow_(x.d) < 1 || dow_(x.d) > 5) throw new Error('วันที่ ' + (x.d || 'ว่าง') + ' ไม่ใช่วันจันทร์–ศุกร์');
    if (seen[x.d]) throw new Error('วันที่ ' + x.d + ' ซ้ำกัน'); seen[x.d] = 1;
    if (!x.p && !txt_(x.nn, 60)) throw new Error('วันที่ ' + x.d + ' ยังไม่ได้เลือกชื่อ');
  });
  const file = p.file ? tmpFile_(p.file) : null, src = 'คำสั่ง ' + no, H = hol_();
  const st = lock_(() => {
    const ps = people_(), by = {}, fresh = {}; ps.forEach(x => { by[x.id] = x; });
    if (L.some(x => x.p && !by[x.p])) throw new Error('มีชื่อที่ไม่อยู่ในรายชื่อแล้ว ให้กดรีเฟรช');
    let mx = ps.reduce((a, x) => Math.max(a, Number(x.id.replace(/\D/g, '')) || 0), 0); const add = [];
    L.forEach(x => { if (x.p) return; const n = txt_(x.nn, 60), s = txt_(x.ns, 60), k = norm_(n + s);
      if (!fresh[k]) { const o = { id: 'P' + ('0' + (++mx)).slice(-2), n, s, dow: 0 }; fresh[k] = o; by[o.id] = o; add.push([o.id, safe_(n), safe_(s), '', '', '', true]); } x.p = fresh[k].id; });
    if (add.length) sh_(SH_P).getRange(sh_(SH_P).getLastRow() + 1, 1, add.length, 7).setValues(add);
    const days = L.map(x => x.d).sort(), a = days[0], b = days[days.length - 1], all = duty_(), t0 = Date.now().toString(36); let n = 0, kept = 0, daily = 0;
    const keep = all.filter(r => !(r[R.T] === TALK && r[R.D] >= a && r[R.D] <= b && !r[R.RES])), has = {}, hasD = {};
    keep.forEach(r => { if (r[R.T] === TALK) has[r[R.D]] = 1; else hasD[r[R.D]] = 1; });
    const row = (d, t, x) => [t0 + '-' + (n++), d, t, x.id, x.n + ' ' + x.s, '', '', '', '', '', src, ''];
    L.forEach(x => { if (has[x.d]) kept++; else keep.push(row(x.d, TALK, by[x.p])); });
    if (p.daily) for (let d = a; d <= b; d = add_(d, 1)) if (!hasD[d]) ps.filter(x => x.on && x.dow && x.dow === dow_(d)).forEach(x => { keep.push(row(d, DAILY, x)); daily++; });
    writeDuty_(keep);
    if (file) file.setName('คำสั่ง ' + no.replace('/', '-') + ' ให้ข้อคิด ภาคเรียนที่ ' + term + (file.getName().match(/\.\w{3,4}$/) || ['.pdf'])[0]);
    sh_(SH_O).appendRow([t0, "'" + no, term, year, "'" + a, "'" + b, file ? file.getId() : '', me.name, now_()]);
    return { talk: L.length - kept, kept, daily, people: add.length, a, b };
  });
  log_(me, 'นำเข้าคำสั่ง', no + ' · ' + st.a + ' ถึง ' + st.b + ' · ให้ข้อคิด ' + st.talk + ' วัน · ประจำวัน ' + st.daily + ' รายการ · คงผลเดิม ' + st.kept + ' วัน');
  return st;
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
function setConf_(p, me) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(p.late || '')) throw new Error('เวลาไม่ถูกต้อง');
  const cut = Number(p.cut); if (!(cut >= 0 && cut <= 100)) throw new Error('คะแนนหักต้องอยู่ระหว่าง 0–100');
  const o = { LATE_AT: "'" + p.late, LATE_CUT: cut, SIGN_REC: safe_(txt_(p.sr, 80)), SIGN_CHECK: safe_(txt_(p.sc, 80)) };
  lock_(() => { const s = sh_(SH_S), k = s.getLastRow() < 2 ? [] : s.getRange(2, 1, s.getLastRow() - 1, 1).getValues().map(r => String(r[0]).trim());
    Object.keys(o).forEach(x => { const i = k.indexOf(x); if (i >= 0) s.getRange(i + 2, 2).setValue(o[x]); else s.appendRow([x, o[x], '']); }); });
  log_(me, 'แก้ตั้งค่า', 'สายหลัง ' + p.late + ' หัก ' + cut);
  return {};
}
function logList_() { return { list: rows_(SH_L).slice(-80).reverse().map(r => [r[0] instanceof Date ? Utilities.formatDate(r[0], TZ, 'yyyy-MM-dd HH:mm') : String(r[0]).slice(0, 16), String(r[1]), String(r[2]), String(r[3])]) }; }
