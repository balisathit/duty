// งานกิจการนักเรียน: บันทึกกิจสงฆ์ (นับขาดรายเดือนจากสมุดเซ็นชื่อ) · รายชื่อนักเรียนไม่เก็บในเครื่อง โหลดจากเซิร์ฟเวอร์ทุกครั้ง
Object.assign(S, { gt: '', gm: '', gr: '', gd: {}, gf: null, gi: null, gs: 'room' });
let G = null, GERR = '', GW = false;                                            // ข้อมูลของภาคที่เปิดอยู่
const sg = () => !!B && !!B.me.sg;
PG.push(['sgrec', 'กรอกยอดขาด', sg, 's'], ['sgsum', 'สรุปและพิมพ์', sg, 's'], ['sgset', 'ตั้งค่า', sg, 's'], ['sangha', 'กิจสงฆ์', () => !sg() && adm(), 's']);
const gT = () => { if (!S.gt) S.gt = B.hr && B.hr.now && B.ay === B.hr.now.y ? B.hr.now.t : today().slice(5) >= '05-01' && today().slice(5) < '11-01' ? '1' : '2'; return S.gt; };
const gSite = ['', 'สวนดอก', 'ดอนจั่น', 'แม่อีด'], gNm = r => r.n + (r.s ? ' ' + r.s : ''), gOn = () => G.rooms.filter(r => r.on), gSt = id => G.st.filter(x => x.r === id && x.on), gFn = x => x.n + (x.l ? ' ' + x.l : '');
const gAb = (u, m) => G.ix[u + '|' + m], gMo = m => G.months.find(x => x.m === m), gM3 = m => M[+m.slice(5) - 1];
const gNowM = () => { const c = today().slice(0, 7), L = G.months.filter(x => x.m <= c); if (!G.months.some(x => x.m === S.gm)) S.gm = (L[L.length - 1] || G.months[0]).m; return S.gm; };
const gRoom = () => { const L = gOn(); if (!L.some(r => r.id === S.gr)) S.gr = L[0].id; return L.find(r => r.id === S.gr); };
const gLeft = (r, m) => gSt(r.id).filter(x => gAb(x.u, m) === undefined).length;
function gIndex() { G.ix = {}; G.ab.forEach(x => { G.ix[x.u + '|' + x.m] = x.a; }); }
// รวมเฉพาะเดือนที่กรอกแล้ว · ผ่าน/ไม่ผ่านตัดสินเมื่อครบทุกเดือนที่มีวันเรียน
function gSum(x) {
  let c = 0, a = 0, n = 0; const ms = G.months.filter(m => m.full > 0); ms.forEach(m => { const v = gAb(x.u, m.m); if (v === undefined) return; n++; a += v; c += m.full - v; });
  const p = c + a ? c / (c + a) * 100 : null; return { c, a, p, done: n > 0 && n === ms.length, ok: p !== null && p >= G.pass };
}
const gRes = s => s.p === null ? '' : s.done ? (s.ok ? 'ผ่าน' : 'ไม่ผ่าน') : '', gTag = s => s.p === null ? '–' : s.done ? `<span class="tag ${s.ok ? 'g' : 'r'}">${gRes(s)}</span>` : s.ok ? '<span class="tag">ระหว่างภาค</span>' : '<span class="tag y">ต่ำกว่าเกณฑ์</span>';
async function gLoad(force) {
  if (!sg() || GW || (G && !force && G.y === B.ay && G.t === gT())) return; GW = true; GERR = ''; const y = B.ay, t = gT();
  try { const r = await api('sgLoad', { y, t }); if (sysOf(S.pg) === 's' && y === B.ay && t === gT()) { G = r; gIndex(); } } catch (e) { GERR = e.message; }
  GW = false; if (sysOf(S.pg) === 's' && !dlg.open && !dirty()) draw();
}
const gReady = () => G && G.y === B.ay && G.t === gT();
const gTSel = () => `<div class="seg" role="group" aria-label="ภาคเรียน">${['1', '2'].map(t => `<button data-gt="${t}" class="${gT() === t ? 'on' : ''}" aria-pressed="${gT() === t}">ภาคเรียนที่ ${t}</button>`).join('')}</div>`;
const gWrap = f => () => !(B.files || {}).Sangha ? '<section class="card"><p class="empty">ส่วนกิจสงฆ์กำลังรอแอดมินอัปเดตเซิร์ฟเวอร์</p></section>' : gTSel() + (gReady() ? f() : GERR ? `<section class="card"><div class="err">${esc(GERR)}</div></section>` : '<p class="empty"><span class="spin"></span> กำลังโหลดรายชื่อ</p>');
const gNone = () => '<section class="card"><p class="empty">ภาคเรียนนี้ยังไม่มีรายชื่อนักเรียน</p><p style="text-align:center"><button class="btn pri" data-go="sgset">นำเข้ารายชื่อ</button></p></section>';
const gRSel = (id, r) => `<select id="${id}" aria-label="ห้อง">${opt(gOn().map(x => [x.id, gNm(x) + ' · ' + gSt(x.id).length + ' รูป']), r.id)}</select>`;
Object.assign(V, {
  sangha: () => `<section class="card"><h2>บันทึกกิจสงฆ์</h2><p class="empty">${(B.files || {}).Sangha ? 'ส่วนนี้ใช้ได้เฉพาะผู้กรอก ผู้บริหาร และแอดมิน' : 'กำลังรอแอดมินอัปเดตเซิร์ฟเวอร์'}</p></section>`,
  sgrec: gWrap(() => {
    if (!gOn().length) return gNone(); const r = gRoom(), m = gNowM(), mo = gMo(m), L = gSt(r.id), full = S.gf ?? mo.full, c = today().slice(0, 7), v = x => S.gd[x.u] ?? gAb(x.u, m) ?? '', left = L.filter(x => v(x) === '').length, ch = gCh();
    return `<section class="card f"><label>ห้อง${gRSel('gr', r)}</label><div class="sgm">${G.months.map(x => { const k = gLeft(r, x.m); return `<button data-gm="${x.m}" class="${x.m === m ? 'on' : x.m <= c && !k && L.length ? 'ok' : ''}" aria-pressed="${x.m === m}" ${x.m > c ? 'disabled' : ''}>${gM3(x.m)}<small>${x.m > c ? 'ยังไม่ถึง' : k ? 'เหลือ ' + k : 'ครบ'}</small></button>`; }).join('')}</div></section>
    ${m > c ? '<section class="card"><p class="empty">ภาคเรียนนี้ยังไม่เริ่ม</p></section>' : `<section class="card"><div class="ch" style="flex-wrap:wrap"><h2>${esc(gNm(r))} · ${mt(m)}</h2><label style="display:flex;gap:8px;align-items:center;font-weight:600">วันเต็ม<input id="gfl" inputmode="numeric" maxlength="2" style="width:70px;text-align:center" value="${esc(full)}"></label></div>
    <p class="small muted" style="margin-bottom:8px">${mo.set ? 'วันเต็มที่บันทึกไว้ ใช้กับทุกห้อง' : 'วันเต็มนับจากปฏิทิน แก้ได้ ใช้กับทุกห้อง'}${mo.set && mo.cal !== mo.full ? ' (ปฏิทินนับได้ ' + mo.cal + ')' : ''} · ใส่เฉพาะจำนวนวันที่ขาด ลานับเป็นขาด</p>
    <div class="ch"><p id="gst">${left ? 'ยังไม่กรอก ' + left + ' รูป' : 'กรอกครบแล้ว'}</p>${left ? '<button class="btn sm" id="gall">ที่เหลือมาครบ</button>' : ''}</div>
    <div class="sgr h"><span>ที่</span><span>นักเรียน</span><span>ขาด</span><span>มา · ร้อยละ</span></div>${L.map((x, i) => `<div class="sgr"><span>${i + 1}</span><span>${esc(gFn(x))}<small>${esc(x.i)}</small></span><input data-gu="${esc(x.u)}" inputmode="numeric" maxlength="2" enterkeyhint="next" autocomplete="off" aria-label="ขาด ${esc(gFn(x))}" value="${esc(v(x))}"><span id="gp${i}">${gLine(v(x), full)}</span></div>`).join('')}</section>
    <div style="${ch ? 'position:sticky;bottom:84px;z-index:3' : ''}"><button class="btn pri" id="gsv" style="width:100%" ${ch ? '' : 'disabled'}>${ch ? 'บันทึก' : left ? 'กรอกก่อนบันทึก' : 'บันทึกครบแล้ว'}</button></div><div id="fe" style="margin-top:10px"></div>`}`;
  }),
  sgsum: gWrap(() => {
    if (!gOn().length) return gNone(); const all = S.gs === 'all', r = gRoom(), c = today().slice(0, 7), ms = G.months.filter(x => x.full > 0);
    const top = `<div class="seg" style="margin-left:8px">${[['room', 'ทีละห้อง'], ['all', 'ทุกห้อง']].map(x => `<button data-gs="${x[0]}" class="${S.gs === x[0] ? 'on' : ''}" aria-pressed="${S.gs === x[0]}">${x[1]}</button>`).join('')}</div>`;
    if (all) return top + `<section class="card"><div class="ch" style="flex-wrap:wrap"><h2>สรุปทุกห้อง</h2><button class="btn pri sm" data-gp="all">พิมพ์ทุกห้อง</button></div><div class="tw"><table class="tb"><tr><th>ห้อง</th><th>นักเรียน</th><th>ร้อยละเฉลี่ย</th><th>ต่ำกว่า ${G.pass}</th>${ms.map(x => `<th>${gM3(x.m)}</th>`).join('')}</tr>${gOn().map(q => { const L = gSt(q.id), P_ = L.map(gSum).filter(s => s.p !== null), k = m => gLeft(q, m); return `<tr><td><button class="link" data-gopen="${esc(q.id)}">${esc(gNm(q))}</button></td><td>${L.length}</td><td><b>${pc(P_.length ? P_.reduce((a, s) => a + s.p, 0) / P_.length : null)}</b></td><td>${P_.filter(s => !s.ok).length || '–'}</td>${ms.map(x => `<td>${x.m > c ? '–' : k(x.m) ? `<span class="tag y">เหลือ ${k(x.m)}</span>` : '<span class="tag g">ครบ</span>'}</td>`).join('')}</tr>`; }).join('')}</table></div></section>`;
    return top + `<section class="card"><div class="ch" style="flex-wrap:wrap"><div style="flex:1;min-width:200px">${gRSel('gr', r)}</div><button class="btn pri sm" data-gp="room">พิมพ์ห้องนี้</button></div><p class="small muted" style="margin-bottom:8px">ตัวเลขในแต่ละเดือนคือวันที่ขาด · เดือนที่ยังไม่กรอกไม่นับในร้อยละ · ตัดสินผ่านเมื่อกรอกครบทั้งภาค</p>
    <div class="tw"><table class="tb"><tr><th>ที่</th><th>นักเรียน</th><th>ร้อยละ</th><th>ผล</th>${ms.map(x => `<th>${gM3(x.m)}<br><span class="small muted">เต็ม ${x.full}</span></th>`).join('')}<th>มา / ขาด</th></tr>${gSt(r.id).map((x, i) => { const s = gSum(x); return `<tr><td>${i + 1}</td><td>${esc(gFn(x))}</td><td><b>${pc(s.p)}</b></td><td>${gTag(s)}</td>${ms.map(q => `<td>${gAb(x.u, q.m) ?? '–'}</td>`).join('')}<td>${s.c} / ${s.a}</td></tr>`; }).join('')}</table></div></section>`;
  }),
  sgset: gWrap(() => {
    if (S.gi) return gImpView(); const y = +B.ay + 543, rn = B.people.filter(p => G.recs.includes(p.id)), dup = {}; G.st.filter(x => x.on).forEach(x => { (dup[x.i] = dup[x.i] || []).push(x); }); const D = Object.values(dup).filter(a => a.length > 1);
    return `<section class="card"><div class="ch"><h2>ผู้กรอก ภาคเรียนที่ ${gT()}/${y}</h2>${B.me.boss ? '<button class="btn sm" id="grb">เปลี่ยน</button>' : ''}</div><p>${rn.map(p => esc(p.n + ' ' + p.s)).join(', ') || 'ยังไม่ได้เลือก ตอนนี้กรอกได้เฉพาะแอดมินและผู้บริหาร'}</p></section>
    <section class="card"><h2>นำเข้ารายชื่อนักเรียน</h2><p class="muted" style="margin:6px 0 12px">เลือกไฟล์ "ชั้น ม.1.xls" ถึง "ชั้น ม.6.xls" พร้อมกันได้เลย ระบบใช้เฉพาะรหัส ชื่อ และห้อง</p><label class="fl">ไฟล์รายชื่อ (.xls หรือ .xlsx เลือกได้หลายไฟล์)<input type="file" id="gof" multiple accept=".xls,.xlsx"></label><div id="fe" style="margin-top:12px"></div></section>
    ${G.rooms.length ? `<section class="card"><h2>ห้องที่เช็ค ${gOn().length} จาก ${G.rooms.length} ห้อง</h2><p class="small muted">ติ๊กออกได้ถ้าไม่ต้องเช็คห้องนั้น ยอดที่กรอกไว้แล้วไม่หาย</p>${D.length ? `<div class="err" style="background:var(--goldt);margin:10px 0">รหัสนักเรียนซ้ำ ${D.length} รหัส: ${D.map(a => esc(a[0].i) + ' (' + a.map(x => esc(gNm(G.rooms.find(r => r.id === x.r) || { n: '?' }))).join(', ') + ')').join(' · ')} ให้ตรวจกับทะเบียน</div>` : ''}${bySite(G.rooms, r => `<div class="hrm"><label><input type="checkbox" data-gtk="${esc(r.id)}" ${r.on ? 'checked' : ''}><span><b>${esc(r.n)}</b> <span class="muted">${gSt(r.id).length} รูป</span></span></label></div>`)}</section>` : ''}`;
  })
});
const gLine = (a, full) => a === '' || !(full > 0) ? '–' : +a > full ? '<span class="lo">เกินวันเต็ม</span>' : `${full - a} · <span class="${(full - a) / full * 100 < G.pass ? 'lo' : ''}">${pc((full - a) / full * 100)}%</span>`;
const gCh = () => Object.keys(S.gd).length || S.gf !== null;
const gToss = () => { if (!gCh()) return true; if (!confirm('ยังไม่ได้บันทึกยอดที่กรอกไว้ เปลี่ยนหรือไม่')) return false; S.gd = {}; S.gf = null; return true; };
function gLive() {                                                              // อัปเดตตัวเลขระหว่างพิมพ์ โดยไม่วาดหน้าใหม่ ช่องที่พิมพ์อยู่จึงไม่หลุด
  const L = gSt(gRoom().id), m = gNowM(), full = S.gf ?? gMo(m).full; let left = 0; L.forEach((x, i) => { const v = S.gd[x.u] ?? gAb(x.u, m) ?? ''; if (v === '') left++; $('#gp' + i).innerHTML = gLine(v, full); });
  $('#gst').textContent = left ? 'ยังไม่กรอก ' + left + ' รูป' : 'กรอกครบแล้ว'; const b = $('#gsv'); b.disabled = !gCh(); b.textContent = gCh() ? 'บันทึก' : left ? 'กรอกก่อนบันทึก' : 'บันทึกครบแล้ว'; b.parentNode.style.cssText = gCh() ? 'position:sticky;bottom:84px;z-index:3' : '';
}

/* ---------- นำเข้ารายชื่อจาก Excel (อ่านในเครื่องผู้ใช้ ส่งเฉพาะรหัส ชื่อ ห้อง) ---------- */
const gAr = s => String(s ?? '').replace(/[๐-๙]/g, c => c.charCodeAt(0) - 0x0E50);
const gLib = () => window.XLSX ? Promise.resolve() : new Promise((ok, no) => { const e = document.createElement('script'); e.src = 'js/xlsx.min.js'; e.onload = ok; e.onerror = () => no(new Error('โหลดตัวอ่าน Excel ไม่สำเร็จ ลองใหม่อีกครั้ง')); document.head.append(e); });
async function gRead(files) {
  await gLib(); const rooms = [], skip = [], warn = [], T = {};
  for (const f of files) {
    let wb; try { wb = XLSX.read(new Uint8Array(await f.arrayBuffer()), { type: 'array' }); } catch (e) { throw new Error('เปิดไฟล์ ' + f.name + ' ไม่ได้'); }
    wb.SheetNames.forEach(sn => {
      const A_ = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: '', blankrows: true }), t = gAr((A_[0] || [])[0]), name = gAr(sn), k = /ม\.?\s*([1-6])\s*(?:ห้อง|[\/-])\s*(\d{1,2})/.exec(name);
      const st = A_.map(r => ({ q: gAr(r[0]).trim(), i: gAr(r[1]).replace(/\s/g, ''), n: String(r[2] ?? '').replace(/\s+/g, ' ').trim(), l: String(r[3] ?? '').replace(/\s+/g, ' ').trim() })).filter(x => /^\d{6,10}$/.test(x.i)), noid = A_.filter(r => /^\d{1,2}$/.test(gAr(r[0]).trim()) && String(r[2] ?? '').trim() && !/^\d{6,10}$/.test(gAr(r[1]).replace(/\s/g, ''))), none = st.filter(x => !x.n); if (k && noid.length) warn.push(`แผ่น "${sn}" มี ${noid.length} รูปที่ไม่มีรหัสนักเรียน ไม่นำเข้า: เลขที่ ${noid.map(r => gAr(r[0]).trim()).join(', ')}`); if (none.length) { warn.push(`แผ่น "${sn}" มีรหัสแต่ไม่มีชื่อ: ${none.map(x => x.i).join(', ')} ไม่นำเข้า`); none.forEach(x => st.splice(st.indexOf(x), 1)); } if (!k || !st.length) { if (st.length) skip.push(sn + ' (' + st.length + ' รูป)'); return; }
      const n = 'ม.' + k[1] + '/' + k[2], s = gSite.find(x => x && (sn + (A_[1] || [])[0]).includes(x)) || '', h = /ปีที่\s*(\d)\s*\/\s*(\d+)/.exec(t), yr = /ปีการศึกษา\s*(25\d\d)/.exec(t), te = /ภาคเรียนที่\s*([12])/.exec(t); if (yr && te) { const q = te[1] + '/' + yr[1]; (T[q] = T[q] || []).push(n); }
      if (h && (h[1] !== k[1] || h[2] !== k[2])) warn.push(`แผ่น "${sn}" หัวกระดาษเขียนว่า ${h[1]}/${h[2]} ระบบใช้ชื่อแผ่น`); if (rooms.some(r => r.n === n && r.s === s)) { warn.push('พบห้อง ' + n + ' ซ้ำสองแผ่น ใช้แผ่นแรก'); return; }
      rooms.push({ n, s, st: st.map(x => ({ i: x.i, n: x.n, l: x.l })), on: !s });
    });
  }
  if (!rooms.length) throw new Error('ไม่พบรายชื่อนักเรียนในไฟล์ที่เลือก'); rooms.sort((a, b) => gSite.indexOf(a.s) - gSite.indexOf(b.s) || a.n.localeCompare(b.n, 'th', { numeric: true }));
  const tk = Object.keys(T).sort((a, b) => T[b].length - T[a].length), [term, year] = (tk[0] || '/').split('/'); tk.slice(1).forEach(q => warn.push(`หัวกระดาษเขียนว่าภาคเรียนที่ ${q}: ${T[q].join(', ')} ตรวจว่าเป็นรายชื่อล่าสุดหรือไม่`));
  const c = {}; rooms.forEach(r => r.st.forEach(x => { (c[x.i] = c[x.i] || []).push(r.n); })); const d = Object.keys(c).filter(i => c[i].length > 1); if (d.length) warn.push('รหัสซ้ำข้ามห้อง ' + d.length + ' รหัส: ' + d.map(i => i + ' (' + c[i].join(', ') + ')').join(' · '));
  rooms.forEach(r => { const q = G.rooms.find(x => x.n === r.n && x.s === r.s); if (q) r.on = q.on; }); return { rooms, skip, warn, year, term };
}
function gImpView() {
  const X = S.gi, n = X.rooms.reduce((a, r) => a + r.st.length, 0), bad = (X.year && X.year !== String(+B.ay + 543)) || (X.term && X.term !== gT());
  return `<form class="card f" id="gim"><h2>ตรวจก่อนบันทึก</h2><p>อ่านได้ <b>${X.rooms.length} ห้อง ${n} รูป</b> จะบันทึกเป็น <b>ภาคเรียนที่ ${gT()}/${+B.ay + 543}</b></p>${bad ? `<div class="err">ไฟล์เป็นของภาคเรียนที่ ${esc(X.term || '?')}/${esc(X.year || '?')} ไม่ตรงกับภาคที่เลือกอยู่ ให้เปลี่ยนภาคด้านบนก่อน ถ้าตั้งใจใช้รายชื่อนี้ให้บันทึกต่อได้</div>` : ''}${X.warn.map(w => `<div class="err" style="background:var(--goldt)">${esc(w)}</div>`).join('')}${X.skip.length ? `<p class="small muted">ไม่นำเข้า: ${esc(X.skip.join(', '))}</p>` : ''}
    <div>${bySite(X.rooms, r => `<div class="hrm"><label><input type="checkbox" data-gix="${X.rooms.indexOf(r)}" ${r.on ? 'checked' : ''}><span><b>${esc(r.n)}</b> <span class="muted">${r.st.length} รูป</span><small>${esc(r.st[0].n)} … ${esc(r.st[r.st.length - 1].n)}</small></span></label></div>`)}</div>
    <p class="small muted">ติ๊ก = ห้องที่ต้องเช็คกิจสงฆ์ · นักเรียนที่ไม่อยู่ในไฟล์จะถูกซ่อน ยอดที่กรอกไว้ไม่หาย</p><div id="fe"></div><div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap"><button type="button" class="btn" id="gicx">ยกเลิก</button><button class="btn pri" id="sv">บันทึกรายชื่อ</button></div></form>`;
}
function gRecDlg() {
  dlg.innerHTML = head('ผู้กรอกกิจสงฆ์', `<p class="muted">ภาคเรียนที่ ${gT()}/${+B.ay + 543}</p>`) + `<form class="db f" id="grf"><p>เลือกได้มากกว่า 1 รูป/คน</p><div class="pp">${B.people.filter(p => p.on).map(p => `<label><input type="checkbox" value="${p.id}" ${G.recs.includes(p.id) ? 'checked' : ''}>${esc(p.n + ' ' + p.s)}</label>`).join('')}</div><p class="small muted">ภาคเรียนถัดไปใช้ชื่อเดิมจนกว่าจะเปลี่ยน</p><div id="fe"></div></form><div class="df"><button class="btn pri" id="sv" form="grf">บันทึก</button></div>`; show();
  $('#grf').onsubmit = e => { e.preventDefault(); run(async () => { await api('sgRec', { y: B.ay, t: gT(), pids: [...dlg.querySelectorAll('.pp :checked')].map(x => x.value) }); dlg.close(); toast('บันทึกแล้ว'); await gLoad(true); }); };
}
/* ---------- พิมพ์ (หน้าตาเดียวกับ Excel เดิม ห้องละหน้า) ---------- */
function gPrint(all) {
  const ms = G.months.filter(x => x.full > 0), rc = B.people.filter(p => G.recs.includes(p.id)), T = ms.reduce((a, x) => a + x.full, 0), big = r => r.n.startsWith('ม.') ? 'ชั้นมัธยมศึกษาปีที่ ' + r.n.slice(2) : 'ชั้น' + r.n;
  const one = (r, i) => `<section ${i ? 'style="break-before:page"' : ''}><h1>แบบสรุปการเข้าร่วมกิจสงฆ์ และเข้าร่วมกิจกรรมพัฒนาผู้เรียน<br>ของนักเรียน${esc(big(r))}${r.s ? ' (ห้องเรียนวัด' + esc(r.s) + ')' : ''}</h1><p>ภาคเรียนที่ ${G.t} ปีการศึกษา ${+G.y + 543}<br>โรงเรียนบาลีสาธิตศึกษามหาจุฬาลงกรณราชวิทยาลัย วิทยาเขตเชียงใหม่</p>
    <table><thead><tr><th rowspan="3">เลข<br>ที่</th><th rowspan="3">รหัส<br>ประจำตัว</th><th rowspan="3">ชื่อ-นามสกุล/ฉายา</th>${ms.map(x => `<th colspan="2">${gM3(x.m)}</th>`).join('')}<th colspan="2">สรุป</th><th rowspan="3">ร้อยละ</th><th rowspan="3">ผล<br>ประเมิน</th></tr><tr>${ms.map(x => `<th colspan="2">${x.full}</th>`).join('')}<th colspan="2">${T}</th></tr><tr>${[...ms, 0].map(() => '<th>มา</th><th>ขาด</th>').join('')}</tr></thead>
    ${gSt(r.id).map((x, k) => { const s = gSum(x), e = s.p === null; return `<tr><td class="c">${k + 1}</td><td class="c">${esc(x.i)}</td><td style="white-space:nowrap">${esc(gFn(x))}</td>${ms.map(m => { const a = gAb(x.u, m.m); return `<td class="c">${a === undefined ? '' : m.full - a}</td><td class="c">${a ?? ''}</td>`; }).join('')}<td class="c">${e ? '' : s.c}</td><td class="c">${e ? '' : s.a}</td><td class="c">${e ? '' : pc(s.p)}</td><td class="c">${gRes(s)}</td></tr>`; }).join('')}</table>
    <div class="sg" style="margin-top:22px"><div>ลงชื่อ ......................................................<br>(${esc(rc.length === 1 ? rc[0].n + ' ' + rc[0].s : '......................................')})<br>ผู้บันทึก</div></div></section>`;
  $('#paper').innerHTML = '<style>@media print{@page{size:A4 portrait;margin:9mm 10mm}#paper{font-size:${ms.length > 5 ? 11 : 12}px!important;line-height:1.3!important}#paper h1{font-size:17px!important}#paper p{font-size:15px!important;margin:2px 0 6px!important}#paper td,#paper th{padding:1px 2px!important}#paper td,#paper th{overflow-wrap:normal!important;white-space:nowrap}}</style>' + (all ? gOn() : [gRoom()]).map(one).join(''); window.print();
}

MOD.push({
  unsaved: () => !!gCh(), toss() { S.gd = {}; S.gf = null; }, pending: () => !!S.gi, fresh() { G = null; GERR = ''; }, year() { S.gt = S.gm = S.gr = ''; G = null; }, after() { if (sysOf(S.pg) === 's') gLoad(); },
  click(t, k) {
    if (k.gt) { if (k.gt !== S.gt && gToss()) { S.gt = k.gt; S.gm = S.gr = ''; draw(); scrollTo(0, 0); } }
    else if (k.gm) { if (gToss()) { S.gm = k.gm; draw(); } }
    else if (k.gs) { S.gs = k.gs; draw(); }
    else if (k.gopen) { S.gr = k.gopen; S.gs = 'room'; draw(); scrollTo(0, 0); }
    else if (k.gp) gPrint(k.gp === 'all');
    else if (t.id === 'gall') { const m = gNowM(); gSt(gRoom().id).forEach(x => { if ((S.gd[x.u] ?? gAb(x.u, m) ?? '') === '') S.gd[x.u] = '0'; }); draw(); }
    else if (t.id === 'gsv') run(async () => {
      const m = gNowM(), full = S.gf ?? gMo(m).full, items = Object.keys(S.gd).map(u => ({ u, a: S.gd[u] })); await api('sgSave', { y: G.y, t: G.t, m, full, items });
      items.forEach(x => { G.ab = G.ab.filter(q => !(q.u === x.u && q.m === m)); if (x.a !== '') G.ab.push({ u: x.u, m, a: +x.a }); }); gIndex(); Object.assign(gMo(m), { full: +full, set: true }); S.gd = {}; S.gf = null; draw(); toast('บันทึกแล้ว' + (items.length ? ' ' + items.length + ' รูป' : ''));
    }, t);
    else if (t.id === 'grb') gRecDlg();
    else if (t.id === 'gicx') { S.gi = null; draw(); }
    else return false;
    return true;
  },
  submit(e) {
    if (e.target.id !== 'gim') return false; e.preventDefault();
    run(async () => { const r = await api('sgImport', { y: B.ay, t: gT(), rooms: S.gi.rooms }); S.gi = null; await gLoad(true); draw(); scrollTo(0, 0); toast(`บันทึกแล้ว ${r.rooms} ห้อง ${r.total} รูป` + (r.moved ? ` · ย้ายห้อง ${r.moved}` : '') + (r.gone ? ` · ออก ${r.gone}` : '')); }); return true;
  },
  input(t, k) {
    if (k.gu) { const v = t.value.replace(/\D/g, ''); if (v !== t.value) t.value = v; const o = gAb(k.gu, gNowM()); if (v === String(o ?? '')) delete S.gd[k.gu]; else S.gd[k.gu] = v; gLive(); }
    else if (t.id === 'gfl') { const v = t.value.replace(/\D/g, ''); if (v !== t.value) t.value = v; S.gf = v === String(gMo(gNowM()).full) ? null : v; gLive(); }
    else return false; return true;
  },
  change(t, k) {
    if (t.id === 'gr') { if (gToss()) S.gr = t.value; draw(); }
    else if (t.id === 'gof') { if (!t.files.length) return true; t.disabled = true; $('#fe').innerHTML = '<p><span class="spin"></span> กำลังอ่านไฟล์</p>'; gRead([...t.files]).then(x => { S.gi = x; draw(); scrollTo(0, 0); }, e => { $('#fe').innerHTML = `<div class="err">${esc(e.message)}</div>`; t.disabled = false; t.value = ''; }); }
    else if (k.gix) S.gi.rooms[+k.gix].on = t.checked;
    else if (k.gtk) { const v = t.checked; t.disabled = true; api('sgTick', { id: k.gtk, on: v }).then(() => { G.rooms.find(r => r.id === k.gtk).on = v; draw(); }, e => { t.checked = !v; t.disabled = false; toast(e.message); }); }
    else return false; return true;
  }
});
// Enter = ไปช่องถัดไป
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || !e.target.dataset || !e.target.dataset.gu) return; e.preventDefault(); const L = $$('[data-gu]'), n = L[L.indexOf(e.target) + 1]; if (n) { n.focus(); n.select(); } else e.target.blur(); });
