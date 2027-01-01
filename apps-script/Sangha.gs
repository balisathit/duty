/* งานกิจการนักเรียน · Sangha.gs = บันทึกการเข้าร่วมกิจสงฆ์ของนักเรียน (ต้องมี Main.gs ในโปรเจกต์เดียวกัน)
 * ผู้กรอกนับจากสมุดเซ็นชื่อ แล้วกรอกจำนวนวันที่ "ขาด" รายเดือน · มา = วันเต็ม − ขาด · ลานับเป็นขาด · ผ่านเมื่อมาไม่ต่ำกว่าร้อยละ 80 ทั้งภาค
 * สิทธิ์: แอดมิน ผู้บริหาร และผู้กรอก (ถ้ายังไม่ตั้ง = คนที่มีหน้าที่ "ผู้ตรวจ" ในรายชื่อ) · คนอื่นไม่เห็นข้อมูลนักเรียน
 *
 * ท่อสำหรับระบบสแกนบัตรนักเรียน (Supabase) ในอนาคต: ใช้รหัสนักเรียนเป็นตัวเชื่อม · คอลัมน์ "ที่มา" ในแท็บ กิจสงฆ์ บอกว่ากรอกเองหรือสแกนบัตร
 *   ให้เซิร์ฟเวอร์ดึงยอดขาดรายเดือนแล้วเรียก sgPut_(…, 'สแกนบัตร', …) ซึ่งไม่เขียนทับยอดที่คนกรอกหรือแก้เองไว้ */
const SANG_VER = '2570-01-01c', SH_ST = 'นักเรียน', SH_SR = 'ห้องกิจสงฆ์', SH_SA = 'กิจสงฆ์', SG_PASS = 80;
const HEAD_SANG = {
  'นักเรียน': ['รหัสแถว', 'ปีการศึกษา', 'ภาคเรียน', 'รหัสนักเรียน', 'ชื่อ', 'สกุล/ฉายา', 'รหัสห้อง', 'เลขที่', 'ใช้งาน'],
  'ห้องกิจสงฆ์': ['รหัสห้อง', 'ปีการศึกษา', 'ภาคเรียน', 'ห้อง', 'ห้องเรียนวัด', 'เช็ค', 'ลำดับ'],
  'กิจสงฆ์': ['รหัส', 'เดือน', 'รหัสแถวนักเรียน', 'ขาด', 'ที่มา', 'บันทึกโดย', 'บันทึกเมื่อ']
};
const ST = { ID: 0, Y: 1, T: 2, SID: 3, N: 4, L: 5, R: 6, NO: 7, ON: 8 }, SR = { ID: 0, Y: 1, T: 2, N: 3, S: 4, ON: 5, SEQ: 6 }, SA = { ID: 0, M: 1, U: 2, AB: 3, SRC: 4, BY: 5, AT: 6 };
function sgActions_() {
  return { sgLoad: { fn: sgLoad_, role: 'sg' }, sgImport: { fn: sgImport_, role: 'sg' }, sgSave: { fn: sgSave_, role: 'sg' }, sgTick: { fn: sgTick_, role: 'sg' }, sgRec: { fn: sgRec_, role: 'boss' } };
}
// ผู้กรอกของภาค · ภาคที่ยังไม่ตั้งใช้ของภาคก่อน · ไม่เคยตั้งเลย = ผู้ตรวจ
function sgRecs_(kv, y, t) {
  if (!y) { const n = hrNow_(kv); y = n.y; t = n.t; }
  const k = 'SG_REC_' + y + '_' + t, L = Object.keys(kv).filter(x => /^SG_REC_\d{4}_[12]$/.test(x) && x <= k).sort();
  return L.length ? kv[L[L.length - 1]].split(',').map(x => x.trim()).filter(x => x) : people_().filter(x => x.on && /ผู้ตรวจ/.test(x.job)).map(x => x.id);
}
function sgTerm_(p) { const y = String(p.y || ''), t = String(p.t || ''); if (!/^20\d{2}$/.test(y) || !/^[12]$/.test(t)) throw new Error('ภาคเรียนไม่ถูกต้อง'); return { y, t }; }
// เดือนของภาค พร้อมวันเต็ม: ค่าที่บันทึกไว้ → ไม่มีก็นับวันมาเรียนจากปฏิทิน
function sgMonths_(y, t, kv, H) {
  const T = hrTerm_(y, t, kv), o = {}; for (let w = 0; w < T.n; w++) { const a = add_(T.a, w * 7); for (let i = 0; i < 5; i++) o[add_(a, i).slice(0, 7)] = o[add_(a, i).slice(0, 7)] || 0; hrDays_(a, H).forEach(d => { o[d.slice(0, 7)] = (o[d.slice(0, 7)] || 0) + 1; }); }
  return Object.keys(o).sort().map(m => { const s = kv['SG_FULL_' + m], set = /^\d{1,2}$/.test(s || ''); return { m, full: set ? Number(s) : o[m], cal: o[m], set }; });
}
function sgLoad_(p) {
  const { y, t } = sgTerm_(p), kv = kv_(), H = hol_(), us = {}, st = str_(SH_ST).filter(r => r[ST.Y] === y && r[ST.T] === t); st.forEach(r => { us[r[ST.ID]] = 1; });
  return { y, t, pass: SG_PASS, hol: H.ok, months: sgMonths_(y, t, kv, H), recs: sgRecs_(kv, y, t), rooms: str_(SH_SR).filter(r => r[SR.Y] === y && r[SR.T] === t).sort((a, b) => Number(a[SR.SEQ]) - Number(b[SR.SEQ])).map(r => ({ id: r[SR.ID], n: r[SR.N], s: r[SR.S], on: r[SR.ON] === '1' })),
           st: st.sort((a, b) => Number(a[ST.NO]) - Number(b[ST.NO])).map(r => ({ u: r[ST.ID], i: r[ST.SID], n: r[ST.N], l: r[ST.L], r: r[ST.R], on: r[ST.ON] === '1' })), ab: str_(SH_SA).filter(r => us[r[SA.U]] && r[SA.AB] !== '').map(r => ({ m: r[SA.M], u: r[SA.U], a: Number(r[SA.AB]), s: r[SA.SRC] })) };
}
function sgPut_(list, m, u, ab, src, by) {
  const id = u + '|' + m; let r = list._i ? list._i[id] : null; if (!list._i) { list._i = {}; list.forEach(x => { list._i[x[SA.ID]] = x; }); r = list._i[id]; }
  if (r && src === 'สแกนบัตร' && r[SA.SRC] === 'กรอกเอง' && r[SA.AB] !== '') return false;
  if (!r) { r = [id, m, u, '', '', '', '']; list.push(r); list._i[id] = r; }
  r[SA.AB] = String(ab); r[SA.SRC] = src; r[SA.BY] = by; r[SA.AT] = now_(); return true;
}
function sgSave_(p, me) {
  const { y, t } = sgTerm_(p), m = String(p.m || ''), full = Number(p.full), items = (Array.isArray(p.items) ? p.items : []).slice(0, 600), kv = kv_(), H = hol_(), mo = sgMonths_(y, t, kv, H).filter(x => x.m === m)[0];
  if (!mo) throw new Error('ไม่มีเดือนนี้ในภาคเรียน'); if (m > today_().slice(0, 7)) throw new Error('ยังไม่ถึงเดือนนี้ บันทึกล่วงหน้าไม่ได้'); if (!(full >= 1 && full <= 31 && full % 1 === 0)) throw new Error('วันเต็มต้องอยู่ระหว่าง 1–31');
  let n = 0, room = '';
  lock_(() => {
    const st = {}, rooms = {}, list = str_(SH_SA); str_(SH_ST).forEach(r => { if (r[ST.Y] === y && r[ST.T] === t) st[r[ST.ID]] = r; }); str_(SH_SR).forEach(r => { rooms[r[SR.ID]] = r[SR.N] + (r[SR.S] ? ' ' + r[SR.S] : ''); });
    const ch = {}; items.forEach(x => { const r = st[String(x.u)], v = String(x.a == null ? '' : x.a).trim(); if (!r) throw new Error('ไม่พบนักเรียนบางรูป ให้กดรีเฟรชแล้วลองใหม่'); if (v !== '' && (!/^\d{1,2}$/.test(v) || Number(v) > full)) throw new Error(r[ST.N] + ' ขาดเกินวันเต็ม ' + full + ' วัน'); ch[r[ST.ID]] = v; room = rooms[r[ST.R]] || ''; });
    const over = list.filter(r => r[SA.M] === m && st[r[SA.U]] && !(r[SA.U] in ch) && r[SA.AB] !== '' && Number(r[SA.AB]) > full)[0]; if (over) throw new Error('ลดวันเต็มไม่ได้ ' + st[over[SA.U]][ST.N] + ' (' + (rooms[st[over[SA.U]][ST.R]] || '') + ') กรอกขาดไว้ ' + over[SA.AB] + ' วัน');
    Object.keys(ch).forEach(u => { sgPut_(list, m, u, ch[u], 'กรอกเอง', me.name); n++; }); if (n) putAll_(SH_SA, list);
  });
  if (!mo.set || mo.full !== full) { const o = {}; o['SG_FULL_' + m] = full; setKv_(o); }                          // จำวันเต็มไว้ ไม่ให้เปลี่ยนตามปฏิทินที่แก้ทีหลัง
  log_(me, 'บันทึกกิจสงฆ์', m + ' ' + room + ' · ' + n + ' รูป · วันเต็ม ' + full); return {};
}
/* นำเข้ารายชื่อ: หน้าเว็บอ่านไฟล์ .xls แล้วส่งมาเฉพาะรหัส ชื่อ ห้อง
 * นำเข้าซ้ำในภาคเดิมได้: คนเดิมยึดรหัสนักเรียน (ย้ายห้องยอดตามไปด้วย) คนที่ไม่อยู่ในไฟล์แล้วถูกซ่อน ยอดเดิมไม่ลบ · รหัสที่ซ้ำข้ามห้องแยกเป็นคนละแถวตามห้อง */
function sgImport_(p, me) {
  const { y, t } = sgTerm_(p), R = (Array.isArray(p.rooms) ? p.rooms : []).slice(0, 80), cnt = {}, seen = {}; if (!R.length) throw new Error('ไม่มีห้องให้นำเข้า'); let total = 0;
  R.forEach(r => { r.n = txt_(r.n, 20); r.s = txt_(r.s, 30); if (!/^(ม\.[1-6]\/\d{1,2}|ประถม.*)$/.test(r.n)) throw new Error('ชื่อห้องไม่ถูกต้อง: ' + (r.n || 'ว่าง')); r.id = y + '-' + t + '-' + r.n + (r.s ? '-' + r.s : ''); if (seen[r.id]) throw new Error('ห้อง ' + r.n + ' ซ้ำกัน'); seen[r.id] = 1;
    r.st = (Array.isArray(r.st) ? r.st : []).slice(0, 80).map(x => ({ i: String(x.i || '').trim(), n: txt_(x.n, 60), l: txt_(x.l, 60) })); const inRoom = {}; r.st.forEach(x => { if (!/^\d{6,10}$/.test(x.i) || !x.n) throw new Error('ห้อง ' + r.n + ' มีแถวที่รหัสหรือชื่อไม่ถูกต้อง'); if (inRoom[x.i]) throw new Error('ห้อง ' + r.n + ' มีรหัส ' + x.i + ' ซ้ำ'); inRoom[x.i] = 1; cnt[x.i] = (cnt[x.i] || 0) + 1; total++; }); });
  const out = lock_(() => {
    const all = str_(SH_ST), rooms = str_(SH_SR), by = {}, rb = {}; let fresh = 0, moved = 0, gone = 0; rooms.forEach(r => { rb[r[SR.ID]] = r; }); all.forEach(r => { by[r[ST.ID]] = r; });
    // คนเดิม = รหัสเดียวกันในห้องเดิม · ไม่พบและรหัสไม่ซ้ำ = ย้ายห้อง
    const mine = all.filter(q => q[ST.Y] === y && q[ST.T] === t), find = (i, room) => { const L = mine.filter(q => q[ST.SID] === i); return L.filter(q => q[ST.R] === room)[0] || (cnt[i] === 1 && L.length === 1 ? L[0] : null); };
    const use = {}; R.forEach((r, k) => {
      let q = rb[r.id]; if (!q) { q = [r.id, y, t, r.n, r.s, '', '']; rooms.push(q); rb[r.id] = q; } q[SR.ON] = r.on ? '1' : ''; q[SR.SEQ] = String(k + 1);
      r.st.forEach((x, i) => { let s = find(x.i, r.id), u = s ? s[ST.ID] : ''; if (!s) { u = y + '-' + t + '-' + x.i; if (by[u] || cnt[x.i] > 1) u += '@' + r.n + r.s; s = [u, y, t, x.i, '', '', '', '', '']; all.push(s); by[u] = s; fresh++; } else if (s[ST.R] !== r.id) moved++; s[ST.N] = x.n; s[ST.L] = x.l === '-' ? '' : x.l; s[ST.R] = r.id; s[ST.NO] = String(i + 1); s[ST.ON] = '1'; use[u] = 1; });
    });
    all.forEach(s => { if (s[ST.Y] === y && s[ST.T] === t && !use[s[ST.ID]] && s[ST.ON] === '1') { s[ST.ON] = ''; gone++; } }); rooms.forEach(r => { if (r[SR.Y] === y && r[SR.T] === t && !seen[r[SR.ID]]) r[SR.ON] = ''; });
    putAll_(SH_ST, all); putAll_(SH_SR, rooms); return { total, fresh, moved, gone, rooms: R.length, on: R.filter(r => r.on).length };
  });
  log_(me, 'นำเข้ารายชื่อนักเรียน', 'ภาค ' + t + '/' + (Number(y) + 543) + ' · ' + out.rooms + ' ห้อง ' + out.total + ' รูป · ใหม่ ' + out.fresh + ' · ย้ายห้อง ' + out.moved + ' · ออก ' + out.gone); return out;
}
function sgTick_(p, me) {
  const r = lock_(() => { const all = str_(SH_SR), q = all.filter(x => x[SR.ID] === String(p.id))[0]; if (!q) throw new Error('ไม่พบห้องนี้ ให้กดรีเฟรช'); q[SR.ON] = p.on ? '1' : ''; putAll_(SH_SR, all); return q; });
  log_(me, p.on ? 'เริ่มเช็คกิจสงฆ์' : 'ไม่เช็คกิจสงฆ์', r[SR.N] + ' ' + r[SR.S]); return {};
}
function sgRec_(p, me) {
  const { y, t } = sgTerm_(p), ps = people_(), L = (Array.isArray(p.pids) ? p.pids : []).map(String).filter(x => ps.some(q => q.id === x && q.on)), o = {}; o['SG_REC_' + y + '_' + t] = L.join(',') || '-'; setKv_(o);
  log_(me, 'ตั้งผู้กรอกกิจสงฆ์', 'ภาค ' + t + '/' + (Number(y) + 543) + ': ' + (L.map(x => ps.filter(q => q.id === x)[0].n).join(', ') || 'ไม่มี')); return {};
}
