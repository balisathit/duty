/* ระบบฝ่ายกิจการนักเรียน · Duty.gs = วาระเวรประจำวันและเวรให้ข้อคิด (ต้องมี Main.gs ในโปรเจกต์เดียวกัน)
 * สิทธิ์: แอดมิน NFC = ทุกอย่าง · ผู้บันทึก (ตั้งในแท็บ บุคคล) และผู้บริหาร NFC = บันทึกผล สลับเวร นำเข้าคำสั่ง ดูสรุป · คนอื่น = ดูตารางเวร และผลของตัวเองเท่านั้น */
const DUTY_VER = '2570-01-01b', SH_R = 'เวร', SH_O = 'คำสั่ง';
const HEAD_DUTY = {
  'เวร': ['รหัส', 'วันที่ตามตาราง', 'ประเภท', 'รหัสคน', 'ชื่อ (อ่านอย่างเดียว)', 'ผล', 'วันปฏิบัติจริง', 'หมายเหตุ', 'บันทึกโดย', 'บันทึกเมื่อ', 'ที่มา', 'คนเดิมตามตาราง'],
  'คำสั่ง': ['รหัส', 'เลขที่คำสั่ง', 'ภาคเรียน', 'ปีการศึกษา', 'เริ่ม', 'สิ้นสุด', 'รหัสไฟล์', 'นำเข้าโดย', 'เมื่อ']
};
const R = { ID: 0, D: 1, T: 2, P: 3, NAME: 4, RES: 5, AD: 6, NOTE: 7, BY: 8, AT: 9, SRC: 10, OLD: 11 }, RW = 12;
const DAILY = 'ประจำวัน', TALK = 'ให้ข้อคิด', RESULTS = ['ปฏิบัติ', 'สาย', 'ไม่ปฏิบัติ', 'ราชการ', 'ลา'];
function dutyActions_() {
  return { save: { fn: save_, role: 'officer' }, change: { fn: change_, role: 'officer' }, swap: { fn: swap_, role: 'officer' }, nfc: { fn: nfc_, role: 'officer' }, ocr: { fn: ocr_, role: 'officer' }, import: { fn: import_, role: 'officer' }, setConf: { fn: setConf_, role: 'admin' } };
}

function duty_() { return rows_(SH_R).map(r => { r[R.D] = iso_(r[R.D]); r[R.AD] = iso_(r[R.AD]); [R.ID, R.T, R.P, R.RES, R.NOTE, R.OLD].forEach(k => { r[k] = String(r[k] == null ? '' : r[k]).trim(); }); return r; }); }
function writeDuty_(list) {
  const s = sh_(SH_R), old = s.getLastRow() - 1;
  list.sort((a, b) => a[R.D] < b[R.D] ? -1 : a[R.D] > b[R.D] ? 1 : a[R.T] === b[R.T] ? 0 : a[R.T] === TALK ? -1 : 1);
  if (list.length + 1 > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), list.length + 1 - s.getMaxRows());
  if (list.length) s.getRange(2, 1, list.length, RW).setNumberFormat('@').setValues(list.map(r => r.map((v, i) => safe_(i === R.AT && v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm:ss') : iso_(v)))));
  if (old > list.length) s.getRange(list.length + 2, 1, old - list.length, RW).clearContent();
}
function conf_() {
  const o = { LATE_AT: '08:10', LATE_CUT: '20', SIGN_REC: '', SIGN_CHECK: '' };
  rows_(SH_S).forEach(r => { o[String(r[0]).trim()] = r[1] instanceof Date ? Utilities.formatDate(r[1], TZ, 'HH:mm') : String(r[1]).trim(); });
  return o;
}

/* วันพระ จ.–ศ. → เวรเลื่อนไปวันเสาร์ของสัปดาห์นั้น · วันหยุดอื่น/ปิดภาค → งดเวร ไม่นับ · เวรที่บันทึกผลแล้ว ยึดวันที่บันทึกไว้ */
function eff_(r, H) {
  if (r[R.RES]) return [r[R.AD] || r[R.D], ''];
  const d = r[R.D], w = offWhy_(d, H);
  if (!w) return [d, ''];
  const k = dow_(d), sat = add_(d, 6 - k);
  if (w.indexOf('วันพระ') >= 0 && k >= 1 && k <= 5 && !offWhy_(sat, H)) return [sat, 'เลื่อนจากวันพระ'];
  return ['', w];
}

/* ========================= อ่านข้อมูล ========================= */
function dutyBoot_(from, to, me, H) {
  const all = duty_(), cf = conf_();
  return { years: all.map(r => ayStart_(r[R.D]).slice(0, 4)).filter((x, i, a) => a.indexOf(x) === i).sort(), conf: { late: cf.LATE_AT, cut: Number(cf.LATE_CUT) || 0, sr: cf.SIGN_REC, sc: cf.SIGN_CHECK },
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
  const { file, text } = readFile_(p);
  const r = parseOrder_(text, people_().filter(x => x.on));
  if (!r.rows.length) { file.setTrashed(true); throw new Error('ไม่พบตารางเวรในไฟล์นี้ ตรวจว่าเป็นคำสั่งให้ข้อคิดและภาพชัดพอ'); }
  return Object.assign({ file: file.getId() }, r);
}
const MON = { 'ม.ค.': 1, 'ก.พ.': 2, 'มี.ค.': 3, 'เม.ย.': 4, 'พ.ค.': 5, 'พ.ศ.': 5, 'มิ.ย.': 6, 'ก.ค.': 7, 'ส.ค.': 8, 'ก.ย.': 9, 'ต.ค.': 10, 'พ.ย.': 11, 'ธ.ค.': 12 };     // OCR มักอ่าน พ.ค. เป็น พ.ศ.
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

function setConf_(p, me) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(p.late || '')) throw new Error('เวลาไม่ถูกต้อง');
  const cut = Number(p.cut); if (!(cut >= 0 && cut <= 100)) throw new Error('คะแนนหักต้องอยู่ระหว่าง 0–100');
  const o = { LATE_AT: "'" + p.late, LATE_CUT: cut, SIGN_REC: safe_(txt_(p.sr, 80)), SIGN_CHECK: safe_(txt_(p.sc, 80)) };
  setKv_(o);
  log_(me, 'แก้ตั้งค่า', 'สายหลัง ' + p.late + ' หัก ' + cut);
  return {};
}
