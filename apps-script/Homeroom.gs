/* ระบบฝ่ายกิจการนักเรียน · Homeroom.gs = เช็คโฮมรูม (ต้องมี Main.gs ในโปรเจกต์เดียวกัน)
 * สิทธิ์: แอดมิน ผู้บริหาร และผู้กรอกที่ตั้งไว้ของภาคเรียนนั้น = กรอกและดูได้ทุกห้อง · ผู้ตรวจ = ดูได้ทุกห้องและรับรอง · ครูที่ปรึกษา = เห็นเฉพาะห้องของตัวเอง */
const HOME_VER = '2570-01-01b', SH_HR = 'ห้องโฮมรูม', SH_HS = 'ส่งโฮมรูม', SH_HF = 'บันทึกโฮมรูม';
const HEAD_HOME = {
  'ห้องโฮมรูม': ['รหัส', 'ปีการศึกษา', 'ภาคเรียน', 'ห้อง', 'ห้องเรียนวัด', 'รหัสครูที่ปรึกษา', 'ครูที่ปรึกษา (อ่านอย่างเดียว)', 'รหัสที่ปรึกษาร่วม', 'เช็ค', 'ลำดับ', 'คำสั่ง'],
  'ส่งโฮมรูม': ['รหัส', 'ปีการศึกษา', 'ภาคเรียน', 'สัปดาห์', 'รหัสห้อง', 'ผล', 'หมายเหตุ', 'บันทึกโดย', 'บันทึกเมื่อ'],
  'บันทึกโฮมรูม': ['รหัส', 'วันที่', 'รหัสห้อง', 'ตารางเรียนที่', 'บันทึก', 'ทั้งหมด', 'เข้าโฮมรูม', 'ลา', 'ขาด', 'ระหว่างติดตาม', 'ผู้ลา', 'ผู้ขาด', 'บันทึกโดย', 'บันทึกเมื่อ', 'ทดลอง']
};
function hrActions_() {
  return { hrSave: { fn: hrSave_, role: 'hr' }, hrOcr: { fn: hrOcr_, role: 'hr' }, hrImport: { fn: hrImport_, role: 'hr' }, hrRoom: { fn: hrRoom_, role: 'hr' }, hrTick: { fn: hrTick_, role: 'hr' }, hrRec: { fn: hrRec_, role: 'boss' },
           hrConf: { fn: hrConf_, role: 'admin' }, hrForm: { fn: hrForm_ }, hrForms: { fn: hrForms_ } };
}

/* ========================= เช็คโฮมรูม =========================
 * ห้องและครูที่ปรึกษาแยกตามภาคเรียน · ผลการส่งสมุดเป็นรายสัปดาห์ (สัปดาห์นับจากวันจันทร์แรกของภาค)
 * แบบบันทึกออนไลน์ของครูปิดไว้จนกว่าแอดมินจะเปิด (HR_ONLINE) ระหว่างปิด แอดมินลองได้ และรายการถูกทำเครื่องหมายว่าทดลอง */
const HR = { ID: 0, Y: 1, T: 2, ROOM: 3, SITE: 4, P: 5, NAME: 6, CO: 7, ON: 8, SEQ: 9, SRC: 10 }, HS = { ID: 0, Y: 1, T: 2, W: 3, ROOM: 4, RES: 5, NOTE: 6, BY: 7, AT: 8 };
const HF = { ID: 0, D: 1, ROOM: 2, TT: 3, TXT: 4, ALL: 5, IN: 6, LV: 7, AB: 8, FL: 9, LVN: 10, ABN: 11, BY: 12, AT: 13, TRY: 14 }, HRES = ['ส่ง', 'ส่งช้า', 'ไม่ส่ง'];
// ภาคเรียน: ค่าเริ่มต้น ภาค 1 = จันทร์แรกตั้งแต่ 15 พ.ค. 22 สัปดาห์ · ภาค 2 = จันทร์แรกของ พ.ย. 20 สัปดาห์ (ตรงกับแบบบันทึกเดิม) แอดมินแก้ได้
function hrTerm_(y, t, kv) {
  const c = String(kv['HR_TERM_' + y + '_' + t] || '').split('|');
  if (isDay_(c[0]) && Number(c[1]) > 0) return { a: c[0], n: Number(c[1]) };
  let d = t === '1' ? y + '-05-15' : y + '-11-01'; while (dow_(d) !== 1) d = add_(d, 1);
  return { a: d, n: t === '1' ? 22 : 20 };
}
function hrNow_(kv, d) { d = d || today_(); const y = ayStart_(d).slice(0, 4); return { y, t: d >= hrTerm_(y, '2', kv).a ? '2' : '1' }; }
// ผู้กรอกของภาคปัจจุบัน · ภาคที่ยังไม่ตั้ง ใช้ของภาคก่อนหน้าที่ตั้งไว้ล่าสุด
function hrRecs_(kv, y, t) {
  if (!y) { const n = hrNow_(kv); y = n.y; t = n.t; }
  const k = 'HR_REC_' + y + '_' + t, L = Object.keys(kv).filter(x => /^HR_REC_\d{4}_[12]$/.test(x) && x <= k).sort();
  return L.length ? kv[L[L.length - 1]].split(',').map(x => x.trim()).filter(x => x) : [];
}
function hrMine_(r, me) { return !!me.pid && (r[HR.P] === me.pid || r[HR.CO].split(',').indexOf(me.pid) >= 0); }
function hrRoomOut_(r) { return { id: r[HR.ID], t: r[HR.T], n: r[HR.ROOM], s: r[HR.SITE], p: r[HR.P], co: r[HR.CO] ? r[HR.CO].split(',') : [], on: r[HR.ON] === '1', src: r[HR.SRC] }; }
function hrBoot_(y, me, H) {
  const kv = kv_(), R0 = str_(SH_HR).filter(r => r[HR.Y] === y && (me.hr || me.sign || (hrMine_(r, me) && r[HR.ON] === '1'))).sort((a, b) => Number(a[HR.SEQ]) - Number(b[HR.SEQ])), ids = {}; R0.forEach(r => { ids[r[HR.ID]] = 1; });
  const on = kv.HR_ONLINE === 'on';
  return { online: on, form: me.admin || (on && R0.some(r => hrMine_(r, me))), now: hrNow_(kv), terms: { 1: hrTerm_(y, '1', kv), 2: hrTerm_(y, '2', kv) }, signs: on && (me.hr || me.sign) ? hrSigns_(y, kv) : {}, pin: me.sign ? { set: !!(pinGet_(me.pid) || {}).h, clr: (pinGet_(me.pid) || {}).clr || '' } : null, sub: me.boss ? String(kv.SIGN_SUB || '').split('|') : [], recs: me.hr || me.sign ? { 1: hrRecs_(kv, y, '1'), 2: hrRecs_(kv, y, '2') } : {},
           rooms: R0.map(hrRoomOut_), rows: str_(SH_HS).filter(r => r[HS.Y] === y && r[HS.RES] && ids[r[HS.ROOM]]).map(r => hrOut_(r, me)) };
}
function hrOut_(r, me) { return { t: r[HS.T], w: Number(r[HS.W]), h: r[HS.ROOM], r: r[HS.RES], n: r[HS.NOTE], by: me.hr ? r[HS.BY] : '' }; }
function hrUpsert_(list, room, w, v, note, by) {
  const id = room[HR.ID] + '-' + w; let r = list.filter(x => x[HS.ID] === id)[0]; if (!r) { r = [id, room[HR.Y], room[HR.T], String(w), room[HR.ID], '', '', '', '']; list.push(r); }
  r[HS.RES] = v; r[HS.NOTE] = v ? txt_(note, 150) : ''; r[HS.BY] = by; r[HS.AT] = now_(); return r;
}
function hrSave_(p, me) {
  const items = (Array.isArray(p.items) ? p.items : []).slice(0, 80), w = Number(p.w); if (!items.length) throw new Error('ไม่มีรายการให้บันทึก');
  const kv = kv_(), done = [];
  const out = lock_(() => {
    const rooms = {}, list = str_(SH_HS), last = signOn_(kv) ? signLast_() : {}; str_(SH_HR).forEach(r => { rooms[r[HR.ID]] = r; });
    const L = items.map(x => {
      const q = rooms[String(x.h)], v = String(x.r || ''); if (!q) throw new Error('ไม่พบห้องบางห้อง ให้กดรีเฟรชแล้วลองใหม่');
      if (v && HRES.indexOf(v) < 0) throw new Error('ผลไม่ถูกต้อง');
      const T = hrTerm_(q[HR.Y], q[HR.T], kv); if (!(w >= 1 && w <= T.n && w % 1 === 0)) throw new Error('ไม่มีสัปดาห์นี้ในภาคเรียน');
      if (add_(T.a, (w - 1) * 7) > today_()) throw new Error('ยังไม่ถึงสัปดาห์นี้ บันทึกล่วงหน้าไม่ได้');
      if (signOn_(kv) && signLocked_(last[hrDocId_(q, w)])) throw new Error('สัปดาห์นี้ส่งตรวจหรือรับรองแล้ว แก้ไม่ได้');
      done.push(hrName_(q) + ' ' + (v || 'ล้าง')); return hrUpsert_(list, q, w, v, x.n, me.name);
    });
    putAll_(SH_HS, list); return L;
  });
  log_(me, 'บันทึกส่งสมุดโฮมรูม', 'สัปดาห์ที่ ' + w + ' ภาค ' + out[0][HS.T] + ': ' + done.join(' · '));
  return { rows: out.map(r => hrOut_(r, me)) };
}
function hrName_(r) { return r[HR.ROOM] + (r[HR.SITE] ? ' ' + r[HR.SITE] : ''); }

/* ---------- นำเข้าคำสั่งครูที่ปรึกษา ---------- */
function hrOcr_(p) {
  const { file, text } = readFile_(p), r = hrParse_(text, people_().filter(x => x.on));
  if (!r.rows.length) { file.setTrashed(true); throw new Error('ไม่พบรายชื่อครูที่ปรึกษาในไฟล์นี้ ตรวจว่าเป็นคำสั่งแต่งตั้งครูที่ปรึกษาประจำชั้นและภาพชัดพอ'); }
  return Object.assign({ file: file.getId() }, r);
}
/* แถวที่มีเลขลำดับ = ครูที่ปรึกษาหลัก · ชื่อที่ไม่มีเลขลำดับ = ที่ปรึกษาร่วมของคนก่อนหน้า
 * ชื่อกับชั้นอาจถูกอ่านแยกกลุ่มกัน จึงจับคู่ตามลำดับที่พบ · เลขห้องที่อ่านผิดหรือหาย เดาจากห้องก่อนหน้าและติดธงให้ตรวจ */
function hrParse_(raw, people) {
  const t = String(raw).replace(/\u0E4D\u0E32/g, '\u0E33').replace(/[*|\\\u200b-\u200d\ufeff]/g, ' '), warn = [], a = t.search(/ต่อไปนี้|โรงเรียน[^\n]*\n\s*[๐-๙\d]{1,2}\s*\./), z = t.search(/สั่ง\s*ณ/), meta = meta_(t.slice(0, a < 0 ? 0 : a));
  if (a < 0 || t.search(/ที่ปรึกษา/) < 0) return { rows: [], warn, meta };
  const body = t.slice(a, z > a ? z : t.length), duty = body.search(/หน้าที่\s*ต้อง/), SITE = ['สวนดอก', 'ดอนจั่น', 'แม่อีด'], key = people.map(x => ({ x, k: bare_(x.n) })), mains = [], roles = []; let site = '', m;
  const who = (pre, n, s) => { const f = bare_(n), b = key.map(q => ({ q, v: lev_(f, q.k) / Math.max(f.length, q.k.length, 1) })).sort((x, y) => x.v - y.v)[0]; return b && b.v <= 0.34 ? { p: b.q.x.id } : { p: '', nn: pre.replace(/\s/g, '') + (/\.$/.test(pre) ? ' ' : '') + n, ns: s || '' }; };
  const rn = new RegExp('ห้องเรียน\\s*วัด\\s*([ก-๛]+)|(?<=^|[\\s.]|และ)([๐-๙\\d]{1,2}\\s*\\.\\s*)?(' + TITLE + ')\\s*([ก-๛]+)[ \\t]+([ก-๛]+)', 'g');
  while ((m = rn.exec(body))) {
    if (m[1]) { const b = SITE.map(x => [lev_(m[1], x) / x.length, x]).sort((x, y) => x[0] - y[0])[0]; site = b[0] <= 0.4 ? b[1] : m[1]; continue; }
    if (duty >= 0 && m.index > duty && !m[2]) continue;
    const o = who(m[3], m[4], m[5]); if (m[2]) mains.push(Object.assign(o, { s: site, co: [] })); else if (mains.length) mains[mains.length - 1].co.push(o);
  }
  const rr = /ครูที่ปรึกษาชั้น(?!เรียน)[ \t]*([^\n]*?)(?=ครูที่ปรึกษา|[๐-๙\d]{1,2}\s*\.\s*(?:พระ|น)|\n|$)/g; while ((m = rr.exec(body))) roles.push(ar_(m[1]).trim());
  if (mains.length !== roles.length) warn.push('อ่านชื่อได้ ' + mains.length + ' แถว แต่อ่านชั้นได้ ' + roles.length + ' แถว ตรวจให้ครบทุกห้อง');
  const rows = []; let pg = 0, pr = 0;
  mains.forEach((x, i) => {
    const q = roles[i] || '', put = (n, f) => rows.push({ n, s: x.s, p: x.p, nn: x.nn, ns: x.ns, co: x.co, f: (f || []).concat(x.p ? [] : ['ชื่อไม่อยู่ในรายชื่อ']) });
    if (/ประถม/.test(q)) return put('ประถม');
    const g = /ม\.?\s*(\d)\s*[-–]\s*ม?\.?\s*(\d)/.exec(q); if (g) return put('ม.' + g[1] + '–ม.' + g[2]);
    const L = q.match(/ม\s*\.?\s*\d?\s*\/\s*\d*/g) || ['']; 
    L.forEach(u => {
      const k = /(\d?)\s*\/\s*(\d*)/.exec(u) || [], f = []; let c = Number(k[1]) || 0, r = Number(k[2]) || 0;
      if (!x.s) {                                                                // อาคารหลักเรียงห้องต่อกัน ใช้ตรวจเลขที่อ่านผิดได้
        if (!c || c > 6 || c < pg || c > pg + 1) { c = r === 1 || !pr ? pg + 1 : pg; f.push('เลขชั้นอ่านไม่ชัด'); }
        if (!r) { r = c > pg ? 1 : pr + 1; f.push('เลขห้องอ่านไม่ชัด'); } pg = c; pr = r;
      } else if (!c || c > 6 || !r) f.push('ชั้นอ่านไม่ชัด');
      put(c && r ? 'ม.' + c + '/' + r : '', f);
    });
  });
  return { rows, warn, meta };
}
function hrKey_(n, s) { return norm_(n).replace(/–/g, '-') + '|' + norm_(s); }
function hrImport_(p, me) {
  const L = (Array.isArray(p.rows) ? p.rows : []).slice(0, 80), no = txt_(p.no, 20), y = String(Number(p.year) - 543), from = String(p.term || ''), seen = {};
  if (!L.length) throw new Error('ไม่มีห้องให้นำเข้า'); if (!/^\d{1,4}\/\d{4}$/.test(no)) throw new Error('ใส่เลขที่คำสั่ง เช่น 19/2569');
  if (!/^20\d{2}$/.test(y) || !/^[12]$/.test(from)) throw new Error('ใส่ปีการศึกษาและภาคเรียนที่เริ่มใช้');
  L.forEach(x => { x.n = txt_(x.n, 30); x.s = txt_(x.s, 30); if (!x.n) throw new Error('มีแถวที่ยังไม่ได้ใส่ชั้น'); if (!x.p && !txt_(x.nn, 60)) throw new Error(x.n + ' ยังไม่ได้เลือกครูที่ปรึกษา'); const k = hrKey_(x.n, x.s); if (seen[k]) throw new Error(x.n + ' ' + x.s + ' ซ้ำกัน'); seen[k] = 1; });
  const file = p.file ? tmpFile_(p.file) : null, src = 'คำสั่ง ' + no;
  const st = lock_(() => {
    const ps = people_(), by = {}, fresh = {}, add = []; ps.forEach(x => { by[x.id] = x; }); let mx = ps.reduce((a, x) => Math.max(a, Number(x.id.replace(/\D/g, '')) || 0), 0);
    const pid = x => { if (x.p) { if (!by[x.p]) throw new Error('มีชื่อที่ไม่อยู่ในรายชื่อแล้ว ให้กดรีเฟรช'); return x.p; } const n = txt_(x.nn, 60), s = txt_(x.ns, 60), k = norm_(n + s); if (!fresh[k]) { const id = 'P' + ('0' + (++mx)).slice(-2); fresh[k] = id; by[id] = { id, n, s }; add.push([id, safe_(n), safe_(s), '', '', '', true]); } return fresh[k]; };
    L.forEach(x => { x.pid = pid(x); x.cos = (Array.isArray(x.co) ? x.co : []).slice(0, 4).filter(q => q.p || txt_(q.nn, 60)).map(pid).join(','); });
    const all = str_(SH_HR); let n = all.reduce((a, r) => Math.max(a, Number(r[HR.ID].replace(/\D/g, '')) || 0), 0), off = 0;
    (from === '1' ? ['1', '2'] : ['2']).forEach(t => {
      const cur = all.filter(r => r[HR.Y] === y && r[HR.T] === t), m = {}; cur.forEach(r => { m[hrKey_(r[HR.ROOM], r[HR.SITE])] = r; if (!seen[hrKey_(r[HR.ROOM], r[HR.SITE])] && r[HR.ON] === '1') { r[HR.ON] = ''; off++; } });
      L.forEach((x, i) => { let r = m[hrKey_(x.n, x.s)]; if (!r) { r = ['H' + (++n), y, t, x.n, x.s, '', '', '', '', '', '']; all.push(r); } r[HR.P] = x.pid; r[HR.NAME] = by[x.pid].n + ' ' + by[x.pid].s; r[HR.CO] = x.cos; r[HR.ON] = x.on === false ? '' : '1'; r[HR.SEQ] = String(i + 1); r[HR.SRC] = src; });
    });
    if (add.length) sh_(SH_P).getRange(sh_(SH_P).getLastRow() + 1, 1, add.length, 7).setValues(add);
    putAll_(SH_HR, all);
    if (file) file.setName('คำสั่ง ' + no.replace('/', '-') + ' ครูที่ปรึกษา' + (file.getName().match(/\.\w{3,4}$/) || ['.pdf'])[0]);
    return { rooms: L.length, on: L.filter(x => x.on !== false).length, people: add.length, off };
  });
  log_(me, 'นำเข้าคำสั่งครูที่ปรึกษา', no + ' · ' + st.rooms + ' ห้อง · เช็ค ' + st.on + ' ห้อง' + (st.off ? ' · เลิกเช็คห้องที่ไม่อยู่ในคำสั่ง ' + st.off : ''));
  return st;
}
function hrRoom_(p, me) {
  const ps = people_(), P1 = ps.filter(x => x.id === String(p.p))[0], n = txt_(p.n, 30), s = txt_(p.s, 30), y = String(p.y || ''), t = String(p.t || ''); if (!n) throw new Error('ใส่ชั้น/ห้อง'); if (!P1) throw new Error('เลือกครูที่ปรึกษา');
  const co = (Array.isArray(p.co) ? p.co : []).map(String).filter((x, i, a) => x && x !== P1.id && a.indexOf(x) === i && ps.some(q => q.id === x)).slice(0, 4).join(',');
  const r = lock_(() => {
    const all = str_(SH_HR); let q = all.filter(x => x[HR.ID] === String(p.id))[0]; if (p.id && !q) throw new Error('ไม่พบห้องนี้ ให้กดรีเฟรช');
    if (!q) { if (!/^20\d{2}$/.test(y) || !/^[12]$/.test(t)) throw new Error('ภาคเรียนไม่ถูกต้อง'); q = ['H' + (all.reduce((a, x) => Math.max(a, Number(x[HR.ID].replace(/\D/g, '')) || 0), 0) + 1), y, t, '', '', '', '', '', '1', String(all.length + 100), 'เพิ่มเอง']; all.push(q); }
    if (all.some(x => x !== q && x[HR.Y] === q[HR.Y] && x[HR.T] === q[HR.T] && hrKey_(x[HR.ROOM], x[HR.SITE]) === hrKey_(n, s))) throw new Error('มีห้องนี้อยู่แล้ว');
    q[HR.ROOM] = n; q[HR.SITE] = s; q[HR.P] = P1.id; q[HR.NAME] = P1.n + ' ' + P1.s; q[HR.CO] = co; putAll_(SH_HR, all); return q;
  });
  log_(me, 'แก้ห้องโฮมรูม', 'ภาค ' + r[HR.T] + ' ' + hrName_(r) + ' · ' + r[HR.NAME]); return { room: hrRoomOut_(r) };
}
function hrTick_(p, me) {
  const r = lock_(() => { const all = str_(SH_HR), q = all.filter(x => x[HR.ID] === String(p.id))[0]; if (!q) throw new Error('ไม่พบห้องนี้ ให้กดรีเฟรช'); q[HR.ON] = p.on ? '1' : ''; putAll_(SH_HR, all); return q; });
  log_(me, p.on ? 'เริ่มเช็คโฮมรูม' : 'ไม่เช็คโฮมรูม', 'ภาค ' + r[HR.T] + ' ' + hrName_(r)); return { room: hrRoomOut_(r) };
}
function hrRec_(p, me) {
  const y = String(p.y || ''), t = String(p.t || ''), ps = people_(), L = (Array.isArray(p.pids) ? p.pids : []).map(String).filter(x => ps.some(q => q.id === x && q.on)); if (!/^20\d{2}$/.test(y) || !/^[12]$/.test(t)) throw new Error('ภาคเรียนไม่ถูกต้อง');
  const o = {}; o['HR_REC_' + y + '_' + t] = L.join(',') || '-'; setKv_(o);
  log_(me, 'ตั้งผู้กรอกโฮมรูม', 'ภาค ' + t + '/' + (Number(y) + 543) + ': ' + (L.map(x => ps.filter(q => q.id === x)[0].n).join(', ') || 'ไม่มี')); return {};
}
function hrConf_(p, me) {
  const o = {}, y = String(p.y || ''); if (!/^20\d{2}$/.test(y)) throw new Error('ปีการศึกษาไม่ถูกต้อง');
  ['1', '2'].forEach(t => { const x = (p.terms || {})[t] || {}, n = Number(x.n); if (!isDay_(x.a) || dow_(x.a) !== 1) throw new Error('วันเริ่มภาคเรียนที่ ' + t + ' ต้องเป็นวันจันทร์'); if (!(n >= 1 && n <= 30 && n % 1 === 0)) throw new Error('จำนวนสัปดาห์ต้องอยู่ระหว่าง 1–30'); o['HR_TERM_' + y + '_' + t] = x.a + '|' + n; });
  if (p.terms['2'].a < add_(p.terms['1'].a, p.terms['1'].n * 7)) throw new Error('ภาคเรียนที่ 2 เริ่มก่อนภาคเรียนที่ 1 จบ');
  o.HR_ONLINE = p.online ? 'on' : 'off'; setKv_(o); log_(me, 'แก้ตั้งค่าโฮมรูม', 'แบบบันทึกออนไลน์ ' + (p.online ? 'เปิด' : 'ปิด')); return {};
}

/* ---------- แบบบันทึกโฮมรูมออนไลน์ (ช่องตรงกับสมุด) ---------- */
function hrGate_(id, me, kv) {
  const r = str_(SH_HR).filter(x => x[HR.ID] === String(id))[0]; if (!r) throw new Error('ไม่พบห้องนี้ ให้กดรีเฟรช');
  if (kv.HR_ONLINE !== 'on' && !me.admin) throw new Error('แบบบันทึกโฮมรูมออนไลน์ยังไม่เปิดใช้'); return r;
}
function hrFormOut_(r) { return { d: r[HF.D], h: r[HF.ROOM], tt: r[HF.TT], x: r[HF.TXT], all: r[HF.ALL], in: r[HF.IN], lv: r[HF.LV], ab: r[HF.AB], fl: r[HF.FL], lvn: r[HF.LVN], abn: r[HF.ABN], by: r[HF.BY], at: r[HF.AT] }; }
function hrForms_(p, me) {
  const kv = kv_(), r = hrGate_(p.h, me, kv), on = kv.HR_ONLINE === 'on'; if (!me.hr && !me.sign && !hrMine_(r, me)) throw new Error('ดูได้เฉพาะห้องของตัวเอง');
  return { h: r[HR.ID], list: str_(SH_HF).filter(x => x[HF.ROOM] === r[HR.ID] && (x[HF.TRY] === '') === on).map(hrFormOut_) };
}
// วันที่ต้องมีโฮมรูมในสัปดาห์: วันทำงาน จ.–ศ. และวันเสาร์ที่เรียนแทนวันพระ
function hrDays_(a, H) { const L = []; let pra = 0; for (let i = 0; i < 5; i++) { const d = add_(a, i), w = offWhy_(d, H); if (!w) L.push(d); else if (w.indexOf('วันพระ') >= 0) pra = 1; } const s = add_(a, 5); if (pra && !offWhy_(s, H)) L.push(s); return L; }
function hrForm_(p, me) {
  const kv = kv_(), q = hrGate_(p.h, me, kv), on = kv.HR_ONLINE === 'on', d = isDay_(p.d), H = hol_(); if (!me.admin && !hrMine_(q, me)) throw new Error('บันทึกได้เฉพาะครูที่ปรึกษาของห้องนี้');
  const T = hrTerm_(q[HR.Y], q[HR.T], kv); if (!d || d < T.a || d >= add_(T.a, T.n * 7)) throw new Error('วันที่ไม่อยู่ในภาคเรียนของห้องนี้'); if (d > today_()) throw new Error('บันทึกล่วงหน้าไม่ได้');
  const w = Math.floor((new Date(d) - new Date(T.a)) / 6048e5) + 1, mon = add_(T.a, (w - 1) * 7), days = hrDays_(mon, H); if (days.indexOf(d) < 0) throw new Error('วันนั้นไม่มีโฮมรูม' + (offWhy_(d, H) ? ' (' + offWhy_(d, H) + ')' : ''));
  const num = (v, n) => { if (!/^\d{1,3}$/.test(String(v == null ? '' : v).trim())) throw new Error('ใส่จำนวน' + n + 'เป็นตัวเลข'); return Number(v); }, all = num(p.all, 'นักเรียนทั้งหมด'), inn = num(p.in, 'นักเรียนที่เข้าโฮมรูม'), lv = num(p.lv, 'นักเรียนที่ลา'), ab = num(p.ab, 'นักเรียนที่ขาด'), fl = num(p.fl, 'นักเรียนที่อยู่ระหว่างติดตาม');
  const x = txt2_(p.x, 2000), lvn = txt2_(p.lvn, 600), abn = txt2_(p.abn, 600), tt = /^[1-5]$/.test(p.tt) ? String(p.tt) : ''; if (!all) throw new Error('ใส่จำนวนนักเรียนทั้งหมด'); if (!x) throw new Error('เขียนบันทึกโฮมรูมก่อนส่ง');
  if (inn + lv + ab > all || fl > all) throw new Error('จำนวนเข้า ลา และขาด รวมกันเกินจำนวนนักเรียนทั้งหมด'); if (lv && !lvn) throw new Error('ใส่ชื่อนักเรียนที่ลา'); if (ab && !abn) throw new Error('ใส่ชื่อนักเรียนที่ขาด');
  const o = lock_(() => {
    if (on && signLocked_(signLast_()[hrDocId_(q, w)])) throw new Error('สัปดาห์นี้ส่งตรวจหรือรับรองแล้ว แก้ไม่ได้');
    const L = str_(SH_HF), id = q[HR.ID] + '-' + d + (on ? '' : '-t'), r = [id, d, q[HR.ID], tt, x, all, inn, lv, ab, fl, lvn, abn, me.name, now_(), on ? '' : 'ทดลอง'].map(String), i = L.findIndex(z => z[HF.ID] === id); if (i >= 0) L[i] = r; else L.push(r); putAll_(SH_HF, L);
    let auto = null;
    if (on && days.every(k => L.some(z => z[HF.ROOM] === q[HR.ID] && z[HF.D] === k && !z[HF.TRY]))) { const S = str_(SH_HS), had = S.filter(z => z[HS.ID] === q[HR.ID] + '-' + w)[0]; if (!had || !had[HS.RES]) { auto = hrUpsert_(S, q, w, 'ส่ง', '', 'ระบบ (ส่งออนไลน์ครบ)'); putAll_(SH_HS, S); } }
    return { form: hrFormOut_(r), row: auto ? hrOut_(auto, me) : null };
  });
  log_(me, 'บันทึกโฮมรูมออนไลน์' + (on ? '' : ' (ทดลอง)'), hrName_(q) + ' ' + d); return o;                      // ไม่เก็บชื่อนักเรียนใน Log
}
function txt2_(v, n) { return String(v == null ? '' : v).replace(/\r/g, '').replace(/[\u0000-\u0009\u000b-\u001f]+/g, ' ').trim().slice(0, n); }

/* ---------- เอกสารรายสัปดาห์สำหรับการรับรอง (ใช้กับ sign_ ใน Main.gs) ---------- */
function hrDocId_(room, w) { return 'hr-' + room[HR.Y] + '-' + room[HR.T] + '-' + w; }
function hrDoc_(id, pre) {
  const m = /^hr-(\d{4})-([12])-(\d{1,2})$/.exec(id); if (!m) throw new Error('ไม่รู้จักเอกสารนี้'); const X = pre || { rooms: str_(SH_HR), rows: str_(SH_HS), forms: str_(SH_HF), kv: kv_() }, T = hrTerm_(m[1], m[2], X.kv), w = Number(m[3]); if (w < 1 || w > T.n) throw new Error('ไม่มีสัปดาห์นี้');
  const a = add_(T.a, (w - 1) * 7), b = add_(a, 6), rooms = X.rooms.filter(r => r[HR.Y] === m[1] && r[HR.T] === m[2]), ids = {}; rooms.forEach(r => { ids[r[HR.ID]] = hrName_(r); });
  const rs = X.rows.filter(r => ids[r[HS.ROOM]] && r[HS.W] === m[3] && r[HS.RES]), fs = X.forms.filter(r => ids[r[HF.ROOM]] && r[HF.D] >= a && r[HF.D] <= b && !r[HF.TRY]), has = {}; rs.forEach(r => { has[r[HS.ROOM]] = 1; });
  const left = rooms.filter(r => r[HR.ON] === '1' && !has[r[HR.ID]]).length;
  return { title: 'โฮมรูม สัปดาห์ที่ ' + w + ' ภาค ' + m[2] + '/' + (Number(m[1]) + 543), by: rs.map(r => r[HS.BY]), err: a > today_() ? 'ยังไม่ถึงสัปดาห์นี้' : !rs.length ? 'ยังไม่ได้กรอกสัปดาห์นี้' : left ? 'ยังกรอกไม่ครบ เหลือ ' + left + ' ห้อง' : '',
           text: JSON.stringify([id, rs.map(r => [r[HS.ROOM], r[HS.RES], r[HS.NOTE]]).sort(), fs.map(r => r.slice(0, HF.BY)).sort()]) };
}
function hrSigns_(y, kv) {
  const L = signLast_(), o = {}, pre = { rooms: str_(SH_HR), rows: str_(SH_HS), forms: str_(SH_HF), kv };
  Object.keys(L).filter(k => k.indexOf('hr-' + y + '-') === 0).forEach(k => { const x = L[k], now = signLocked_(x) ? signCode_(hrDoc_(k, pre).text) : ''; o[k] = { s: x.s, by: x.by, as: x.as, at: x.at, why: x.why, code: x.code, now, bad: signLocked_(x) && now !== x.code, mine: x.pid }; });
  return o;
}
