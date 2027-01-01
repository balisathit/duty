// งานกิจการนักเรียน: เช็คโฮมรูม
Object.assign(S, { ht: '', hw: 0, hd: {}, hm: '', him: null, hh: '', hday: '', hf: {}, fv: null });
const hr = () => !!B && !!B.hr && B.me.hr, sgn = () => !!B && !!B.hr && B.me.sign || '', hv = () => hr() || !!sgn();       // ผู้กรอก / ผู้ตรวจ
PG.push(['hroom', 'ห้องของฉัน', () => !hv(), 'h'], ['hsign', 'รับรอง', () => hv() && B.hr.online, 'h'], ['hrec', 'กรอกการส่ง', () => hr(), 'h'], ['hsum', 'สรุป', hv, 'h'], ['hform', 'แบบบันทึก', () => !!B.hr && B.hr.form, 'h'], ['hset', 'ตั้งค่า', () => hr(), 'h'], ['sangha', 'กิจสงฆ์', null, 's']);
const HRS = ['ส่ง', 'ส่งช้า', 'ไม่ส่ง'], HV = { 'ส่ง': 100, 'ส่งช้า': 50, 'ไม่ส่ง': 0 }, SITES = ['', 'สวนดอก', 'ดอนจั่น', 'แม่อีด'];
const hT = () => { const c = B.hr.now; if (!S.ht) S.ht = B.ay === c.y ? c.t : '1'; return S.ht; }, hTerm = t => B.hr.terms[t || hT()], hMon = (w, t) => add(hTerm(t).a, (w - 1) * 7);
const hLast = t => Math.max(0, Math.min(hTerm(t).n, Math.floor((new Date(today()) - new Date(hTerm(t).a)) / 6048e5) + 1)), hW = () => { const m = Math.max(1, hLast()); if (!S.hw || S.hw > m) S.hw = m; return S.hw; };   // สัปดาห์ล่าสุดที่เริ่มแล้ว
const hRooms = t => B.hr.rooms.filter(r => r.t === (t || hT())), hGet = (h, w) => B.hr.rows.find(x => x.h === h && x.w === w), hNm = r => r.n + (r.s ? ' ' + r.s : ''), hCo = r => r.co.length ? ' · ร่วม ' + r.co.map(x => PP(x).n).join(', ') : '';
// วันที่มีโฮมรูมของสัปดาห์: วันทำงาน จ.–ศ. และวันเสาร์ที่เรียนแทนวันพระ [วันที่, ใช้ตารางเรียนของวันที่เท่าไร]
const hDays = a => { const L = []; let p = 0; for (let i = 0; i < 5; i++) { const d = add(a, i), y = why(d); if (!y) L.push([d, i + 1]); else if (y.includes('วันพระ')) p = p || i + 1; } const s = add(a, 5); if (p && !why(s)) L.push([s, p]); return L; };
const hClosed = w => !hDays(hMon(w)).length, hRange = w => { const a = hMon(w), b = add(a, 4); return (a.slice(0, 7) === b.slice(0, 7) ? +a.slice(8) : td(a).replace(a.slice(0, 4) === b.slice(0, 4) ? / \d{4}$/ : /^$/, '')) + '–' + td(b); };
const hPct = L => L.length ? L.reduce((a, x) => a + HV[x.r], 0) / L.length : null, hTag = v => v ? `<span class="tag ${{ 'ส่ง': 'g', 'ส่งช้า': 'y' }[v] || 'r'}">${v}</span>` : '';
const hMonths = () => { const o = []; for (let w = 1; w <= hTerm().n; w++) { const m = hMon(w).slice(0, 7); if (!o.includes(m)) o.push(m); } return o; }, hWeeks = m => Array.from({ length: hTerm().n }, (_, i) => i + 1).filter(w => m === 'all' || hMon(w).startsWith(m));
const hTSel = () => `<div class="seg" role="group" aria-label="ภาคเรียน">${['1', '2'].map(t => `<button data-ht="${t}" class="${hT() === t ? 'on' : ''}" aria-pressed="${hT() === t}">ภาคเรียนที่ ${t}</button>`).join('')}</div>`;
const hWNav = () => { const w = hW(); return `<div class="hwk"><button class="btn" data-hw="${w - 1}" ${w > 1 ? '' : 'disabled'} aria-label="สัปดาห์ก่อน">‹</button><div><h2>สัปดาห์ที่ ${w}</h2><p class="muted small">${hRange(w)}</p></div><button class="btn" data-hw="${w + 1}" ${w < hLast() ? '' : 'disabled'} aria-label="สัปดาห์ถัดไป">›</button></div>`; };
const bySite = (L, f) => [...new Set(L.map(r => r.s))].map((s, i, a) => (a.length > 1 ? `<p class="hst">${s ? 'ห้องเรียนวัด' + esc(s) : 'โรงเรียนหลัก'}</p>` : '') + L.filter(r => r.s === s).map(f).join('')).join('');
const hWait = '<section class="card"><p class="empty">ส่วนเช็คโฮมรูมกำลังรอแอดมินอัปเดตเซิร์ฟเวอร์</p></section>', hNone = () => `<section class="card"><p class="empty">ยังไม่มีห้องที่ต้องเช็คในภาคเรียนนี้</p>${hr() ? '<p style="text-align:center"><button class="btn pri" data-go="hset">นำเข้าคำสั่งครูที่ปรึกษา</button></p>' : ''}</section>`;
/* ---------- การรับรองรายสัปดาห์ (เปิดพร้อมแบบบันทึกออนไลน์) ---------- */
const hId = w => 'hr-' + B.ay + '-' + hT() + '-' + w, hSg = w => B.hr.online ? (B.hr.signs || {})[hId(w)] || { s: '' } : { s: '' }, hLock = w => ['ส่งตรวจ', 'รับรอง'].includes(hSg(w).s);
const hSt = x => `<span class="tag ${{ 'ส่งตรวจ': 'b', 'รับรอง': 'g', 'ส่งกลับ': 'r', 'ปลดล็อก': 'y' }[x.s] || ''}">${{ 'ส่งตรวจ': 'รอรับรอง', 'รับรอง': 'รับรองแล้ว', 'ส่งกลับ': 'ส่งกลับแก้', 'ปลดล็อก': 'ปลดล็อกแล้ว', 'ดึงกลับ': 'ยังไม่ส่งตรวจ' }[x.s] || 'ยังไม่ส่งตรวจ'}</span>`;
const hBy = x => `${x.s === 'รับรอง' ? 'รับรองโดย' : x.s === 'ส่งตรวจ' ? 'ส่งโดย' : 'โดย'} ${esc(x.by)}${/แทน/.test(x.as) ? ' (' + esc(x.as) + ')' : ''} · ${td(x.at.slice(0, 10))} ${x.at.slice(11, 16)}${x.why ? ' · ' + esc(x.why) : ''}`;
const hBad = x => x.bad ? '<div class="err">ข้อมูลถูกแก้หลังส่งหรือรับรอง ไม่ตรงกับตอนที่กด ให้ตรวจประวัติ</div>' : '';
const hSign = (w, act, x) => api('sign', { id: hId(w), act, ...x }).then(load);
function hSignDlg(w, act) {
  const P_ = B.hr.pin || {}, pin = act !== 'ส่งกลับ', first = pin && !P_.set;
  dlg.innerHTML = head(act + ' สัปดาห์ที่ ' + w, `<p class="muted">ภาคเรียนที่ ${hT()}/${+B.ay + 543} · ${hRange(w)}</p>`) + `<form class="db f" id="hsf">${act === 'รับรอง' ? `<p>ข้าพเจ้า ${esc(B.me.name)} ได้ตรวจการส่งสมุดโฮมรูมของสัปดาห์นี้แล้ว และขอรับรองว่าถูกต้อง</p>` : `<label>เหตุผล<input id="hwy" maxlength="200" required></label>`}
    ${first ? `<p class="small muted">${P_.clr ? 'PIN เดิมถูกล้างโดย ' + esc(P_.clr) + ' ' : ''}ตั้ง PIN ตัวเลข 6 หลัก ใช้แทนลายเซ็น อย่าบอกผู้อื่น</p><div class="g2"><label>ตั้ง PIN<input id="hp1" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" required></label><label>ใส่อีกครั้ง<input id="hp2" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" required></label></div>` : pin ? '<label>PIN 6 หลัก<input id="hp1" type="password" inputmode="numeric" maxlength="6" autocomplete="off" required></label>' : ''}<div id="fe"></div></form><div class="df"><button class="btn pri" id="sv" form="hsf">${act}</button></div>`; show();
  $('#hsf').onsubmit = e => { e.preventDefault(); run(async () => { const code = hSg(w).now, p1 = val('hp1'); if (first) { if (p1 !== val('hp2')) throw new Error('PIN สองช่องไม่ตรงกัน'); await api('pinSet', { pin: p1 }); P_.set = true; } await hSign(w, act, { pin: p1, why: val('hwy'), code }); dlg.close(); draw(); toast(act + 'แล้ว'); }); };
}
function hPinDlg() {
  dlg.innerHTML = head('เปลี่ยน PIN') + '<form class="db f" id="hpf"><label>PIN เดิม<input id="hp0" type="password" inputmode="numeric" maxlength="6" autocomplete="off" required></label><div class="g2"><label>PIN ใหม่<input id="hp1" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" required></label><label>ใส่อีกครั้ง<input id="hp2" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" required></label></div><div id="fe"></div></form><div class="df"><button class="btn pri" id="sv" form="hpf">บันทึก</button></div>'; show();
  $('#hpf').onsubmit = e => { e.preventDefault(); run(async () => { if (val('hp1') !== val('hp2')) throw new Error('PIN สองช่องไม่ตรงกัน'); await api('pinSet', { pin: val('hp1'), old: val('hp0') }); dlg.close(); toast('เปลี่ยน PIN แล้ว'); }); };
}
async function hReadDlg(h, w) {
  const r = B.hr.rooms.find(x => x.id === h), a = hMon(w), b = add(a, 6), top = head('บันทึกโฮมรูม ' + esc(hNm(r)), `<p class="muted">สัปดาห์ที่ ${w} · ${esc(nm(r.p))}</p>`); dlg.innerHTML = top + '<div class="db"><p class="empty"><span class="spin"></span> กำลังโหลด</p></div>'; show(); await getForms(h);
  const F = S.hf[h], L = F && F.list ? F.list.filter(x => x.d >= a && x.d <= b).sort((x, y) => x.d.localeCompare(y.d)) : []; if (!dlg.open) return;
  dlg.innerHTML = top + `<div class="db">${F && F.err ? `<div class="err">${esc(F.err)}</div>` : L.map(x => `<div class="lg"><b>${wd(x.d)}</b> <span class="small muted">${esc(x.by)}</span><p style="white-space:pre-line">${esc(x.x)}</p><p class="small">ทั้งหมด ${esc(x.all)} · เข้า ${esc(x.in)} · ลา ${esc(x.lv)} · ขาด ${esc(x.ab)} · ติดตาม ${esc(x.fl)}</p>${x.lvn ? `<p class="small">ลา: ${esc(x.lvn)}</p>` : ''}${x.abn ? `<p class="small">ขาด: ${esc(x.abn)}</p>` : ''}</div>`).join('') || '<p class="empty">ไม่มีบันทึกออนไลน์ในสัปดาห์นี้ ตรวจจากสมุด</p>'}</div>`;
}
const hLeft = w => hRooms().filter(r => r.on && !hGet(r.id, w)).length;
function hSums(m) { const W = hWeeks(m); return { W, L: hRooms().map(r => { const a = B.hr.rows.filter(x => x.h === r.id && W.includes(x.w)), c = v => a.filter(x => x.r === v).length; return { r, a, c1: c('ส่ง'), c2: c('ส่งช้า'), c3: c('ไม่ส่ง'), v: hPct(a) }; }).filter(x => x.r.on || x.a.length) }; }
const hMo = () => { const L = hMonths(), t = hMon(hW()).slice(0, 7); if (S.hm !== 'all' && !L.includes(S.hm)) S.hm = L.includes(t) ? t : L[0]; return S.hm; };
Object.assign(V, {
  sangha: () => '<section class="card"><h2>สถิติสรุปกิจสงฆ์</h2><p class="empty">ระบบนี้ยังไม่เปิดใช้ กำลังเตรียมทำเป็นลำดับถัดไป</p></section>',
  hroom() {
    if (!B.hr) return hWait; const L = hRooms().filter(r => r.on);
    if (!B.hr.rooms.length) return '<section class="card"><p class="empty">บัญชีนี้ไม่ได้เป็นครูที่ปรึกษาของห้องที่เช็คในปีการศึกษานี้</p></section>';
    return hTSel() + (L.map(r => { const a = B.hr.rows.filter(x => x.h === r.id).sort((x, y) => y.w - x.w), c = v => a.filter(x => x.r === v).length;
      return `<section class="card"><h2>${esc(hNm(r))}</h2><p class="muted small" style="margin-bottom:10px">${esc(nm(r.p))}${esc(hCo(r))}</p><div class="kp"><div class="k">ร้อยละภาคนี้<b>${pc(hPct(a))}</b></div><div class="k">ส่ง<b>${c('ส่ง')}</b></div><div class="k">ส่งช้า<b>${c('ส่งช้า')}</b></div><div class="k">ไม่ส่ง<b>${c('ไม่ส่ง')}</b></div></div>${a.map(x => `<div class="set"><span><b>สัปดาห์ที่ ${x.w}</b> <span class="small muted">${hRange(x.w)}${x.n ? ' · ' + esc(x.n) : ''}</span></span>${hTag(x.r)}</div>`).join('') || '<p class="empty">ยังไม่มีการบันทึก</p>'}</section>`; }).join('') || hNone());
  },
  hrec() {
    if (!B.hr) return hWait; const L = hRooms().filter(r => r.on); if (!L.length) return hTSel() + hNone(); if (!hLast()) return hTSel() + '<section class="card"><p class="empty">ภาคเรียนนี้ยังไม่เริ่ม</p></section>';
    const w = hW(), val_ = r => S.hd[r.id] || hGet(r.id, w) || { r: '', n: '' }, ch = Object.keys(S.hd).length, c = v => L.filter(r => val_(r).r === v).length, miss = Array.from({ length: hLast() }, (_, i) => i + 1).filter(x => x !== w && !hClosed(x) && hLeft(x));
    return hTSel() + `<section class="card">${hWNav()}</section>${hClosed(w) ? '<section class="card" style="background:var(--goldt)">สัปดาห์นี้หยุดทั้งสัปดาห์ ไม่ต้องกรอก และไม่นับร้อยละ</section>' : ''}
    <div class="two"><div><section class="card"><div class="ch" style="flex-wrap:wrap"><p><b>ส่ง ${c('ส่ง')}</b> · ช้า ${c('ส่งช้า')} · ไม่ส่ง ${c('ไม่ส่ง')} · เหลือ ${c('')}</p>${c('') && !hLock(w) ? '<button class="btn sm" id="hall">ที่เหลือส่งครบ</button>' : ''}</div>
    ${bySite(L, r => { const v = val_(r); return `<div class="hit"><div><b>${esc(r.n)}</b> ${esc(nm(r.p))}<small>${esc(hCo(r).slice(3))}</small></div><div class="rs">${HRS.map(x => `<button data-hr="${x}" data-hi="${r.id}" ${hLock(w) ? 'disabled' : ''} class="${v.r === x ? 'on' : ''}" aria-pressed="${v.r === x}" aria-label="${esc(hNm(r))} ${x}">${x}</button>`).join('')}</div>${v.r && v.r !== 'ส่ง' ? `<input data-hn="${r.id}" maxlength="150" placeholder="หมายเหตุ (ถ้ามี)" aria-label="หมายเหตุ ${esc(hNm(r))}" ${hLock(w) ? 'disabled' : ''} value="${esc(v.n || '')}">` : ''}</div>`; })}</section>
    <div style="${ch ? 'position:sticky;bottom:84px;z-index:3' : ''}"><button class="btn pri" id="hsv" style="width:100%" ${ch ? '' : 'disabled'}>${ch ? `บันทึก ${ch} ห้อง` : c('') ? 'เลือกผลก่อนบันทึก' : 'บันทึกครบแล้ว'}</button></div><div id="fe" style="margin:10px 0"></div>${B.hr.online && !ch ? `<section class="card"><div class="ch"><h3>การรับรอง</h3>${hSt(hSg(w))}</div>${hSg(w).s ? `<p class="small muted">${hBy(hSg(w))}</p>` : ''}${hBad(hSg(w))}${hSg(w).s === 'ส่งตรวจ' ? '<button class="btn" data-hsd="ดึงกลับ">ดึงกลับมาแก้</button>' : hSg(w).s === 'รับรอง' ? '' : c('') ? '<p class="muted">กรอกครบทุกห้องแล้วจึงส่งตรวจได้</p>' : '<button class="btn pri" data-hsd="ส่งตรวจ">ส่งให้ผู้ตรวจรับรอง</button>'}</section>` : ''}</div>
    <section class="card"><h3>สัปดาห์ที่ยังกรอกไม่ครบ</h3>${miss.reverse().map(x => `<div class="set"><span><b>สัปดาห์ที่ ${x}</b><br><span class="small muted">${hRange(x)} · เหลือ ${hLeft(x)} ห้อง</span></span><button class="btn sm" data-hw="${x}">เปิด</button></div>`).join('') || '<p class="empty">ไม่มี</p>'}</section></div>`;
  },
  hsign() {
    const w = hW(), x = hSg(w), L = hRooms().filter(r => r.on || hGet(r.id, w)), rk = r => [2, 1, 0][['ส่ง', 'ส่งช้า'].indexOf((hGet(r.id, w) || {}).r)] ?? 0, c = v => L.filter(r => (hGet(r.id, w) || {}).r === v).length, wait = Array.from({ length: hLast() }, (_, i) => i + 1).filter(k => k !== w && hSg(k).s === 'ส่งตรวจ');
    return hTSel() + `${B.hr.pin && B.hr.pin.clr ? `<section class="card" style="background:var(--goldt)">PIN ของท่านถูกล้างโดย ${esc(B.hr.pin.clr)} ถ้าไม่ได้ขอให้ล้าง ให้แจ้งแอดมินทันที</section>` : ''}<section class="card">${hLast() ? hWNav() : '<p class="empty">ภาคเรียนนี้ยังไม่เริ่ม</p>'}</section>${!hLast() ? '' : `<div class="two"><div><section class="card"><div class="ch" style="flex-wrap:wrap"><p><b>ส่ง ${c('ส่ง')}</b> · ช้า ${c('ส่งช้า')} · ไม่ส่ง ${c('ไม่ส่ง')} · ยังไม่กรอก ${L.length - c('ส่ง') - c('ส่งช้า') - c('ไม่ส่ง')}</p>${hSt(x)}</div>${x.s ? `<p class="small muted">${hBy(x)}</p>` : ''}${hBad(x)}
    ${L.slice().sort((a, b) => rk(a) - rk(b)).map(r => { const g = hGet(r.id, w) || {}; return `<div class="set"><span><b>${esc(hNm(r))}</b> ${esc(nm(r.p))}${g.n ? `<br><span class="small muted">${esc(g.n)}</span>` : ''}</span><span style="display:flex;gap:8px;align-items:center;flex:none">${hTag(g.r) || '–'}<button class="btn sm" data-hread="${r.id}">ดูบันทึก</button></span></div>`; }).join('')}</section>
    ${sgn() && x.s === 'ส่งตรวจ' ? `<div class="g2" style="margin-bottom:18px"><button class="btn" data-hsg="ส่งกลับ">ส่งกลับแก้</button><button class="btn pri" data-hsg="รับรอง">รับรอง</button></div>` : sgn() && x.s === 'รับรอง' ? '<button class="btn" data-hsg="ปลดล็อก" style="width:100%;margin-bottom:18px">ปลดล็อกเพื่อแก้</button>' : ''}</div>
    <section class="card"><h3>สัปดาห์อื่นที่รอรับรอง</h3>${wait.map(k => `<div class="set"><span><b>สัปดาห์ที่ ${k}</b><br><span class="small muted">${hRange(k)}</span></span><button class="btn sm" data-hw="${k}">เปิด</button></div>`).join('') || '<p class="empty">ไม่มี</p>'}${sgn() && B.hr.pin && B.hr.pin.set ? '<button class="link" id="hpin">เปลี่ยน PIN</button>' : ''}</section></div>`}`;
  },
  hsum() {
    if (!B.hr) return hWait; const m = hMo(), G = hSums(m), all = m === 'all', done = G.W.filter(w => w <= hLast() && !hClosed(w)), left = done.reduce((a, w) => a + hLeft(w), 0);
    return hTSel() + `<div style="margin-bottom:14px"><select id="hmm" aria-label="ช่วงที่สรุป">${opt([...hMonths().map(x => [x, mt(x)]), ['all', 'ทั้งภาคเรียนที่ ' + hT()]], m)}</select></div>
    <section class="card"><div class="ch" style="flex-wrap:wrap"><h2>การส่งสมุดโฮมรูม</h2><button class="btn pri sm" id="hpr">พิมพ์</button></div>${left ? `<p class="small" style="background:var(--goldt);border-radius:12px;padding:8px 12px;margin-bottom:10px">ยังไม่ได้กรอก ${left} รายการ จึงยังไม่นับในร้อยละ</p>` : ''}
    ${G.L.length ? `<div class="tw"><table class="tb"><tr><th>ห้อง</th><th>ครูที่ปรึกษา</th><th>ร้อยละ</th>${all ? '' : G.W.map(w => `<th>สัปดาห์<br>ที่ ${w}</th>`).join('')}<th>ส่ง / ช้า / ไม่ส่ง</th></tr>${G.L.map(x => `<tr><td><b>${esc(x.r.n)}</b>${x.r.s ? `<br><span class="small muted">${esc(x.r.s)}</span>` : ''}</td><td>${esc(nm(x.r.p))}</td><td><b>${pc(x.v)}</b></td>${all ? '' : G.W.map(w => `<td>${hTag((hGet(x.r.id, w) || {}).r) || (hClosed(w) ? '<span class="small muted">หยุด</span>' : '–')}</td>`).join('')}<td>${x.c1} / ${x.c2} / ${x.c3}</td></tr>`).join('')}</table></div>` : '<p class="empty">ยังไม่มีห้อง</p>'}</section>`;
  },
  hform() {
    if (!B.hr) return hWait; const L = hRooms().filter(r => r.on && (adm() || (B.me.pid && (r.p === B.me.pid || r.co.includes(B.me.pid))))); if (!L.length || !hLast()) return hTSel() + hNone();
    if (!L.some(r => r.id === S.hh)) { S.hh = L[0].id; S.hday = ''; } const r = L.find(x => x.id === S.hh), D = hDays(hMon(hW())), F = S.hf[r.id], t = today(), can = D.filter(x => x[0] <= t); if (!can.some(x => x[0] === S.hday)) S.hday = can.length ? can[can.length - 1][0] : '';
    const got = d => F && F.list && F.list.find(x => x.d === d), prev = F && F.list ? F.list.slice().sort((a, b) => b.d.localeCompare(a.d))[0] : null, d = S.hday, o = S.fv || got(d) || { tt: String((D.find(x => x[0] === d) || [])[1] || ''), all: prev ? prev.all : '', in: prev ? prev.all : '', lv: '0', ab: '0', fl: '0' };
    const nI = (k, n) => `<label>${n}<input id="f_${k}" inputmode="numeric" maxlength="3" value="${esc(o[k] ?? '')}" required></label>`;
    return (B.hr.online ? '' : '<section class="card" style="background:var(--goldt)"><b>ยังไม่เปิดใช้</b> มีแต่แอดมินที่เห็นหน้านี้ รายการที่ส่งเป็นข้อมูลทดลอง ไม่นับเป็นการส่งสมุด</section>') + hTSel()
    + `<section class="card f"><label>ห้อง<select id="hfr">${opt(L.map(x => [x.id, hNm(x) + ' · ' + nm(x.p)]), S.hh)}</select></label>${hWNav()}${D.length ? `<div class="hdy">${D.map(x => `<button data-hday="${x[0]}" class="${x[0] === d ? 'on' : got(x[0]) ? 'ok' : ''}" aria-pressed="${x[0] === d}" ${x[0] > t ? 'disabled' : ''}>${W[dow(x[0])]}<b>${+x[0].slice(8)}</b>${got(x[0]) ? 'ส่งแล้ว' : x[0] > t ? '' : 'ยังไม่ส่ง'}</button>`).join('')}</div>` : '<p class="empty">สัปดาห์นี้หยุด ไม่มีโฮมรูม</p>'}</section>`
    + (!d ? '' : F && F.err ? `<div class="err">${esc(F.err)}</div>` : !F ? '<p class="empty"><span class="spin"></span> กำลังโหลด</p>' : `<form class="card f" id="hff"><div><h2>แบบบันทึกโฮมรูม ${esc(hNm(r))}</h2><p class="muted small">วัน${WF[dow(d)]}ที่ ${td(d)} · สัปดาห์ที่ ${hW()} · 08.30–08.45 น. หรือตามความเหมาะสม${got(d) ? ' · ส่งโดย ' + esc(got(d).by) : ''}</p></div>
      <label>ตารางเรียนที่<select id="f_tt">${opt([1, 2, 3, 4, 5].map(k => [String(k), k + ' (วัน' + WF[k] + ')']), o.tt, 'ไม่ระบุ')}</select></label><label>บันทึกโฮมรูม<textarea id="f_x" rows="6" maxlength="2000" required>${esc(o.x || '')}</textarea></label>
      <div class="hn">${nI('all', 'ทั้งหมด')}${nI('in', 'เข้าโฮมรูม')}${nI('lv', 'ลาเรียน')}${nI('ab', 'ขาดเรียน')}${nI('fl', 'ระหว่างติดตาม')}</div>
      <label>นักเรียนที่ลาเรียน ได้แก่<textarea id="f_lvn" rows="2" maxlength="600">${esc(o.lvn || '')}</textarea></label><label>นักเรียนที่ขาดเรียน ได้แก่<textarea id="f_abn" rows="2" maxlength="600">${esc(o.abn || '')}</textarea></label><div id="fe"></div><button class="btn pri" id="sv" style="width:100%">${got(d) ? 'บันทึกการแก้ไข' : 'ส่งบันทึก'}</button></form>`);
  },
  hset() {
    if (!B.hr) return hWait; if (S.him) return himView(); const L = hRooms(), t = hT(), y = +B.ay + 543, rc = B.hr.recs[t] || [], rn = B.people.filter(p => rc.includes(p.id));
    return hTSel() + `<section class="card"><div class="ch"><h2>ผู้กรอก ภาคเรียนที่ ${t}/${y}</h2>${B.me.boss ? '<button class="btn sm" id="hrb">เปลี่ยน</button>' : ''}</div><p>${rn.map(p => esc(p.n + ' ' + p.s)).join(', ') || 'ยังไม่ได้เลือก ตอนนี้กรอกได้เฉพาะแอดมินและผู้บริหาร'}</p></section>
    ${B.hr.online && B.me.boss ? (() => { const I = B.people.filter(p => p.on && /ผู้ตรวจ/.test(p.job || '')), z = B.hr.sub || [], ok_ = z[2] && z[2] >= today(); return `<section class="card"><div class="ch"><h2>ผู้ตรวจแทน</h2><button class="btn sm" id="hsb">ตั้ง</button></div><p>${ok_ ? esc(nm(z[0])) + ' · ' + td(z[1]) + ' – ' + td(z[2]) : 'ไม่มี'}</p>${adm() ? [...I.map(p => p.id), ...(ok_ && !I.some(p => p.id === z[0]) ? [z[0]] : [])].map(i => `<div class="set"><span>PIN ของ ${esc(nm(i))}</span><button class="btn sm del" data-hpc="${i}">ล้าง PIN</button></div>`).join('') : ''}</section>`; })() : ''}
    <section class="card"><div class="ch"><h2>ห้องที่เช็ค ${L.filter(r => r.on).length} จาก ${L.length} ห้อง</h2><button class="btn sm" data-hed="">เพิ่มห้อง</button></div>${L.length ? '<p class="small muted">ติ๊กออกได้ถ้าไม่ต้องเช็คห้องนั้น ผลที่กรอกไว้แล้วไม่หาย</p>' : ''}${bySite(L, r => `<div class="hrm"><label><input type="checkbox" data-htk="${r.id}" ${r.on ? 'checked' : ''}><span><b>${esc(r.n)}</b> ${esc(nm(r.p))}<small>${esc(hCo(r).slice(3))}</small></span></label><button class="btn sm" data-hed="${r.id}">แก้ไข</button></div>`) || '<p class="empty">ยังไม่มีห้อง นำเข้าจากคำสั่งได้เลย</p>'}</section>
    <section class="card"><h2>นำเข้าคำสั่งครูที่ปรึกษา</h2><p class="muted" style="margin:6px 0 12px">เลือกไฟล์ PDF คำสั่งแต่งตั้งครูที่ปรึกษาประจำชั้น ระบบอ่านชื่อและห้องให้ตรวจก่อนบันทึก</p><label class="fl">ไฟล์คำสั่ง (PDF หรือรูป ไม่เกิน 15 MB)<input type="file" id="hof" accept="application/pdf,image/jpeg,image/png"></label><div id="fe" style="margin-top:12px"></div></section>`
    + (adm() ? `<form class="card f" id="hcf"><h2>ตั้งค่าโฮมรูม ปีการศึกษา ${y}</h2>${['1', '2'].map(k => `<div class="g2"><label>ภาคเรียนที่ ${k} เริ่มวันจันทร์ที่${date('hc' + k, B.hr.terms[k].a)}</label><label>จำนวนสัปดาห์<input id="hn${k}" inputmode="numeric" value="${B.hr.terms[k].n}" required></label></div>`).join('')}<label class="ck"><input type="checkbox" id="hon" ${B.hr.online ? 'checked' : ''}>เปิดแบบบันทึกโฮมรูมออนไลน์และการรับรองของผู้ตรวจ</label><p class="small muted">เมื่อเปิด ครูที่ส่งครบทุกวันที่มีโฮมรูมในสัปดาห์ ระบบจะลงว่า "ส่ง" ให้เอง ผู้กรอกแก้ได้ แล้วส่งให้ผู้ตรวจรับรองรายสัปดาห์</p><div id="fe2"></div><div><button class="btn pri" id="hcs">บันทึก</button></div></form>` : '');
  }
});
function himView() {
  const X = S.him, bad = X.rows.filter(r => r.f.length).length;
  return `<form class="card f" id="him"><h2>ตรวจก่อนบันทึก</h2><p>อ่านได้ <b>${X.rows.length} ห้อง</b> ติ๊กออกห้องที่ไม่ต้องเช็ค</p>${bad ? `<div class="err" style="background:var(--goldt)">มี ${bad} แถวที่ควรตรวจกับต้นฉบับ</div>` : ''}${X.warn.map(w => `<div class="err">${esc(w)}</div>`).join('')}
    <div class="g3"><label>เลขที่คำสั่ง (ดูจากต้นฉบับ)<input id="ino" value="${esc(X.no)}" placeholder="เช่น 19/2569" required></label><label>ปีการศึกษา<input id="iyr" inputmode="numeric" value="${esc(X.year)}" required></label><label>เริ่มใช้<select id="ite">${opt([['1', 'ทั้งปี (ภาค 1 และ 2)'], ['2', 'ตั้งแต่ภาคเรียนที่ 2']], X.term)}</select></label></div>
    <div>${X.rows.map((r, i) => `<div class="him"><input type="checkbox" data-ho="${i}" ${r.on ? 'checked' : ''} aria-label="เช็คห้อง ${esc(r.n)}"><input data-hx="${i}" value="${esc(r.n)}" placeholder="ชั้น/ห้อง" aria-label="ชั้น/ห้อง แถวที่ ${i + 1}"><select data-hs="${i}" aria-label="สถานที่ แถวที่ ${i + 1}">${opt([...new Set([...SITES, r.s])].map(x => [x, x ? 'วัด' + x : 'โรงเรียนหลัก']), r.s)}</select><select data-hp="${i}" aria-label="ครูที่ปรึกษา แถวที่ ${i + 1}">${r.nn ? `<option value="+" ${r.p ? '' : 'selected'}>เพิ่มคนใหม่: ${esc(r.nn + ' ' + (r.ns || ''))}</option>` : ''}${pOpt(r.p, r.nn ? '' : 'เลือกชื่อ')}</select>${r.co.length || r.f.length ? `<span class="fl2">${esc([r.co.length ? 'ที่ปรึกษาร่วม: ' + r.co.map(c => c.p ? nm(c.p) : c.nn + ' ' + c.ns + ' (คนใหม่)').join(', ') : '', ...r.f].filter(x => x).join(' · '))}</span>` : ''}</div>`).join('')}</div>
    <p class="small muted">ห้องเดิมที่ไม่อยู่ในคำสั่งนี้จะถูกติ๊กออก แต่ผลที่กรอกไว้ยังอยู่</p><div id="fe"></div><div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap"><button type="button" class="btn" id="hicx">ยกเลิก</button><button class="btn pri" id="sv">บันทึกห้อง</button></div></form>`;
}
const keepHim = () => { const X = S.him; if (X && $('#him')) { X.no = val('ino'); X.year = val('iyr'); X.term = val('ite'); } };
const hPut = L => { L.forEach(x => { B.hr.rows = B.hr.rows.filter(r => !(r.h === x.h && r.w === x.w)); if (x.r) B.hr.rows.push(x); }); save(); }, hRoomPut = x => { const i = B.hr.rooms.findIndex(r => r.id === x.id); if (i >= 0) B.hr.rooms[i] = x; else B.hr.rooms.push(x); save(); };
async function getForms(h) { if (h in S.hf) return; S.hf[h] = null; let r; try { r = await api('hrForms', { h }); } catch (e) { r = { err: e.message }; } S.hf[h] = r; if (S.pg === 'hform' && S.hh === h && !S.fv) draw(); }
const hLeave = () => { if (!unsaved()) return true; if (!confirm('ยังไม่ได้บันทึกข้อมูลในหน้านี้ เปลี่ยนหรือไม่')) return false; toss(); return true; };
function hRoomDlg(id) {
  const r = B.hr.rooms.find(x => x.id === id) || { id: '', n: '', s: '', p: '', co: [] };
  dlg.innerHTML = head(r.id ? 'แก้ไขห้อง' : 'เพิ่มห้อง', `<p class="muted">ภาคเรียนที่ ${hT()}/${+B.ay + 543}</p>`) + `<form class="db f" id="hrf"><div class="g2"><label>ชั้น/ห้อง<input id="hq" value="${esc(r.n)}" placeholder="เช่น ม.1/1" required></label><label>สถานที่<select id="hqs">${opt([...new Set([...SITES, r.s])].map(x => [x, x ? 'วัด' + x : 'โรงเรียนหลัก']), r.s)}</select></label></div><label>ครูที่ปรึกษา<select id="hqp">${pOpt(r.p, 'เลือกชื่อ')}</select></label><label>ที่ปรึกษาร่วม 1<select id="hq1">${pOpt(r.co[0] || '', 'ไม่มี')}</select></label><label>ที่ปรึกษาร่วม 2<select id="hq2">${pOpt(r.co[1] || '', 'ไม่มี')}</select></label><div id="fe"></div></form><div class="df"><button class="btn pri" id="sv" form="hrf">บันทึก</button></div>`; show();
  $('#hrf').onsubmit = e => { e.preventDefault(); run(async () => { const x = await api('hrRoom', { id: r.id, y: B.ay, t: hT(), n: val('hq'), s: val('hqs'), p: val('hqp'), co: [val('hq1'), val('hq2')] }); hRoomPut(x.room); dlg.close(); draw(); toast('บันทึกแล้ว'); }); };
}
function hRecDlg() {
  const t = hT(), rc = B.hr.recs[t] || []; dlg.innerHTML = head('ผู้กรอกโฮมรูม', `<p class="muted">ภาคเรียนที่ ${t}/${+B.ay + 543}</p>`) + `<form class="db f" id="hrc"><p>เลือกได้มากกว่า 1 รูป/คน</p><div class="pp">${B.people.filter(p => p.on).map(p => `<label><input type="checkbox" value="${p.id}" ${rc.includes(p.id) ? 'checked' : ''}>${esc(p.n + ' ' + p.s)}</label>`).join('')}</div><p class="small muted">ภาคเรียนถัดไปใช้ชื่อเดิมจนกว่าจะเปลี่ยน</p><div id="fe"></div></form><div class="df"><button class="btn pri" id="sv" form="hrc">บันทึก</button></div>`; show();
  $('#hrc').onsubmit = e => { e.preventDefault(); run(async () => { await api('hrRec', { y: B.ay, t, pids: [...dlg.querySelectorAll('.pp :checked')].map(x => x.value) }); dlg.close(); toast('บันทึกแล้ว'); await load(); }); };
}
function hSubDlg() {
  const z = B.hr.sub || []; dlg.innerHTML = head('ผู้ตรวจแทน', '<p class="muted">ใช้เมื่อผู้ตรวจไม่อยู่ ใบพิมพ์จะระบุว่าปฏิบัติหน้าที่แทน</p>') + `<form class="db f" id="hbf"><label>ผู้ตรวจแทน<select id="hbp">${pOpt(z[2] ? z[0] : '', 'ไม่มี')}</select></label><div class="g2"><label>ตั้งแต่<input type="date" id="hba" value="${esc(z[1] || today())}"></label><label>ถึง<input type="date" id="hbb" value="${esc(z[2] || today())}"></label></div><div id="fe"></div></form><div class="df"><button class="btn pri" id="sv" form="hbf">บันทึก</button></div>`; show();
  $('#hbf').onsubmit = e => { e.preventDefault(); run(async () => { await api('signSub', { pid: val('hbp'), a: val('hba'), b: val('hbb') }); dlg.close(); toast('บันทึกแล้ว'); await load(); }); };
}
function hPrint() {
  const m = hMo(), G = hSums(m), all = m === 'all', rc = B.people.filter(p => (B.hr.recs[hT()] || []).includes(p.id)), ck = (x, w, v) => { const q = hGet(x.r.id, w); return q && q.r === v ? '/' : ''; };
  const hd = all ? '<tr><th>ที่</th><th>ชื่อ – สกุล/ฉายา</th><th>ครูที่ปรึกษาชั้น</th><th>ส่ง</th><th>ส่งช้า</th><th>ไม่ส่ง</th><th>คิดเป็นร้อยละ</th></tr>' : `<tr><th rowspan="2">ที่</th><th rowspan="2">ชื่อ – สกุล/ฉายา</th><th rowspan="2">ครูที่<br>ปรึกษาชั้น</th>${G.W.map(w => `<th colspan="3">สัปดาห์ที่ ${w}</th>`).join('')}<th rowspan="2">คิดเป็น<br>ร้อยละ</th></tr><tr>${G.W.map(() => '<th>ส่ง</th><th>ส่งช้า</th><th>ไม่ส่ง</th>').join('')}</tr>`;
  $('#paper').innerHTML = `<style>@media print{@page{size:A4 landscape;margin:10mm 12mm}}</style><h1>แบบบันทึกการส่งสมุดโฮมรูม</h1><p>${all ? `ภาคเรียนที่ ${hT()} ปีการศึกษา ${+B.ay + 543}` : `ประจำเดือน ${MF[+m.slice(5) - 1]} พ.ศ. ${+m.slice(0, 4) + 543}`}</p><table><thead>${hd}</thead>${G.L.map((x, i) => `<tr><td class="c">${i + 1}</td><td>${esc(nm(x.r.p))}</td><td class="c">${esc(hNm(x.r))}</td>${all ? `<td class="c">${x.c1}</td><td class="c">${x.c2}</td><td class="c">${x.c3}</td>` : G.W.map(w => HRS.map(v => `<td class="c">${ck(x, w, v)}</td>`).join('')).join('')}<td class="c">${pc(x.v)}</td></tr>`).join('')}</table><div class="sg"><div>ลงชื่อ ......................................................<br>(${esc(rc.length === 1 ? rc[0].n + ' ' + rc[0].s : '......................................')})<br>ผู้บันทึก</div><div>ลงชื่อ ......................................................<br>(${esc(B.conf.sc || '......................................')})<br>ผู้ตรวจ</div></div>${B.hr.online ? `<div style="margin-top:14px;font-size:13px">${G.W.filter(w => w <= hLast() && !hClosed(w)).map(w => { const x = hSg(w); return `สัปดาห์ที่ ${w}: ${x.s === 'รับรอง' && !x.bad ? hBy(x) + ' · รหัสตรวจสอบ ' + esc(x.code) : 'ฉบับร่าง ยังไม่รับรอง'}`; }).join('<br>')}</div>` : ''}`;
  window.print();
}
function hClick(t, k) {
  if (k.ht) { if (k.ht !== S.ht && hLeave()) { S.ht = k.ht; S.hw = 0; S.hm = ''; S.hh = ''; S.hday = ''; draw(); } }
  else if (k.hw) { if (hLeave()) { S.hw = +k.hw; S.hday = ''; draw(); scrollTo(0, 0); } }
  else if (k.hr) { const w = hW(), g = hGet(k.hi, w) || { r: '', n: '' }, o = S.hd[k.hi] || g, v = o.r === k.hr ? '' : k.hr; if (v === g.r && (o.n || '') === (g.n || '')) delete S.hd[k.hi]; else S.hd[k.hi] = { r: v, n: v && v !== 'ส่ง' ? o.n || '' : '' }; draw(); }
  else if (t.id === 'hall') { const w = hW(); hRooms().forEach(r => { if (r.on && !(S.hd[r.id] || hGet(r.id, w) || {}).r) S.hd[r.id] = { r: 'ส่ง', n: '' }; }); draw(); }
  else if (t.id === 'hsv') { const items = Object.keys(S.hd).map(h => ({ h, ...S.hd[h] })); run(async () => { const x = await api('hrSave', { w: hW(), items }); S.hd = {}; hPut(x.rows); draw(); toast('บันทึกแล้ว ' + items.length + ' ห้อง'); }, t); }
  else if (t.id === 'hpr') hPrint();
  else if (k.hsd) run(async () => { await hSign(hW(), k.hsd); draw(); toast(k.hsd + 'แล้ว'); }, t);
  else if (k.hsg) hSignDlg(hW(), k.hsg);
  else if (k.hread) hReadDlg(k.hread, hW());
  else if (t.id === 'hpin') hPinDlg();
  else if (t.id === 'hsb') hSubDlg();
  else if (k.hpc) { if (confirm('ล้าง PIN ของ ' + nm(k.hpc) + ' หรือไม่ ผู้ตรวจต้องตั้งใหม่เอง')) run(async () => { await api('pinClear', { pid: k.hpc }); toast('ล้าง PIN แล้ว'); }, t); }
  else if (k.hday) { if (hLeave()) { S.hday = k.hday; draw(); } }
  else if ('hed' in k) hRoomDlg(k.hed);
  else if (t.id === 'hrb') hRecDlg();
  else if (t.id === 'hicx') { const f = S.him.file; S.him = null; draw(); if (f) api('drop', { file: f }).catch(e => toast(e.message)); }
  else return false;
  return true;
}
function hSubmit(e) {
  const id = e.target.id; if (!['hff', 'him', 'hcf'].includes(id)) return false; e.preventDefault();
  if (id === 'hff') run(async () => { const h = S.hh, v = keepF(), x = await api('hrForm', { h, d: S.hday, ...v }); S.fv = null; const F = S.hf[h]; F.list = F.list.filter(q => q.d !== x.form.d).concat(x.form); if (x.row) hPut([x.row]); draw(); scrollTo(0, 0); toast(x.row ? 'ส่งแล้ว ครบทั้งสัปดาห์' : 'ส่งแล้ว'); });
  if (id === 'him') { keepHim(); run(async () => { const X = S.him, x = await api('hrImport', { file: X.file, no: X.no, year: X.year, term: X.term, rows: X.rows.map(r => ({ n: r.n, s: r.s, p: r.p, nn: r.p ? '' : r.nn, ns: r.p ? '' : r.ns, co: r.co, on: r.on })) }); S.him = null; S.ay = String(+X.year - 543); S.ht = ''; await load(); draw(); toast(`บันทึกแล้ว ${x.rooms} ห้อง เช็ค ${x.on} ห้อง` + (x.people ? ` · เพิ่มคนใหม่ ${x.people} คน` : '')); }); }
  if (id === 'hcf') run(async () => { try { await api('hrConf', { y: B.ay, online: $('#hon').checked, terms: { 1: { a: val('hc1'), n: val('hn1') }, 2: { a: val('hc2'), n: val('hn2') } } }); } catch (x) { $('#fe2').innerHTML = `<div class="err">${esc(x.message)}</div>`; return; } toast('บันทึกแล้ว'); await load(); }, $('#hcs'));
  return true;
}
const keepF = () => { const o = {}; ['tt', 'x', 'all', 'in', 'lv', 'ab', 'fl', 'lvn', 'abn'].forEach(k => { o[k] = val('f_' + k); }); return o; };
function hInput(t, k) {
  if (k.hn) { const g = S.hd[k.hn] || { ...hGet(k.hn, hW()) }; S.hd[k.hn] = { r: g.r, n: t.value }; const b = $('#hsv'); b.disabled = false; b.parentNode.style.cssText = 'position:sticky;bottom:84px;z-index:3'; b.textContent = `บันทึก ${Object.keys(S.hd).length} ห้อง`; }
  else if (/^f_/.test(t.id)) { if (['f_all', 'f_lv', 'f_ab'].includes(t.id)) { const n = +val('f_all') - +val('f_lv') - +val('f_ab'); if (val('f_all') && n >= 0) $('#f_in').value = n; } S.fv = keepF(); }      // เข้าโฮมรูม = ทั้งหมด − ลา − ขาด แก้เองได้
  else if (k.hx) S.him.rows[+k.hx].n = t.value.trim(); else if (k.hs) S.him.rows[+k.hs].s = t.value; else if (k.hp) S.him.rows[+k.hp].p = t.value === '+' ? '' : t.value; else if (k.ho) S.him.rows[+k.ho].on = t.checked;
  else if (/^hc[12]$/.test(t.id) && t.value) t.nextElementSibling.firstElementChild.textContent = wd(t.value);
  else return false;
  return true;
}
function hChange(t) {
  const k = t.dataset;
  if (k.htk) { const on_ = t.checked; t.disabled = true; api('hrTick', { id: k.htk, on: on_ }).then(x => { hRoomPut(x.room); draw(); }, e => { t.checked = !on_; t.disabled = false; toast(e.message); }); }
  else if (t.id === 'hmm') { S.hm = t.value; draw(); }
  else if (t.id === 'hof') readOrder(t, 'hrOcr', r => { S.him = { file: r.file, rows: r.rows.map(x => ({ ...x, on: true })), warn: r.warn, no: '', year: r.meta.year, term: r.meta.term || '1' }; });
  else if (t.id === 'hfr') { if (hLeave()) { S.hh = t.value; S.hday = ''; } draw(); }
  else return false;
  return true;
}
MOD.push({
  unsaved: () => Object.keys(S.hd).length > 0 || !!S.fv, toss() { S.hd = {}; S.fv = null; }, pending: () => !!S.him, keep: () => keepHim(), fresh() { S.hf = {}; }, year() { S.ht = S.hm = S.hh = S.hday = ''; S.hw = 0; },
  after() { if (S.pg === 'hform' && B.hr && S.hh) getForms(S.hh); }, click: hClick, submit: hSubmit, input: hInput, change: hChange
});
