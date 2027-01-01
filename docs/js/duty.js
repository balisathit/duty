// งานกิจการนักเรียน: วาระเวรประจำวัน
Object.assign(S, { m: '', w: '', wd: '', d: '', dr: {}, nfc: {}, imp: null, at: 'imp' });
let LOG = null;
const TAP = false;                                                              // เวลาแตะบัตรจากระบบลงเวลา ปิดไว้ก่อน ผู้บันทึกกดผลเอง · จะเปิดให้เปลี่ยนเป็น true · การลา/ไปราชการยังแสดงเสมอ
PG.push(['home', 'วันนี้'], ['cal', 'ตารางเวร'], ['mine', 'เวรของฉัน'], ['rec', 'บันทึกผล', off], ['sum', 'สรุป', off], ['adm', 'จัดการ', off]);
const put = L => { L.forEach(x => { const i = B.rows.findIndex(r => r.i === x.i); if (i >= 0) B.rows[i] = x; }); save(); };
const on = d => B.rows.filter(r => r.e === d), talk = L => L.filter(r => r.t === 'k'), daily = L => L.filter(r => r.t === 'd');
const isMe = r => !!B.me.pid && r.p === B.me.pid;
const rtag = v => v ? `<span class="tag ${{ 'ปฏิบัติ': 'g', 'สาย': 'y', 'ไม่ปฏิบัติ': 'r' }[v] || 'b'}">${v}</span>` : '';
const TT = t => t === 'k' ? 'ให้ข้อคิด' : 'ประจำวัน';
const moved = r => r.w && r.e ? `<span class="tag y">${esc(r.w)} ${wd(r.d)}</span>` : '';
const subs = r => r.o ? `<small>แทน ${esc(PP(r.o).n)}</small>` : '';
// วันถัดไปที่มีเวร
const nextDay = d => B.rows.reduce((a, r) => r.e > d && (!a || r.e < a) ? r.e : a, '');
/* ร้อยละ (วิธีเดียวกับ Excel เดิม): เฉลี่ยเป็นรายวันของคนนั้น ปฏิบัติ = 100 · ไม่ปฏิบัติ = 0 · สายหักตามที่ตั้ง · ลา/ราชการไม่นับ */
function score(L) {
  const by = {}; L.forEach(r => { if (['ปฏิบัติ', 'สาย', 'ไม่ปฏิบัติ'].includes(r.r)) (by[r.e] = by[r.e] || []).push(r.r); });
  const v = Object.values(by).map(a => Math.max(0, a.reduce((x, y) => x + (y === 'ไม่ปฏิบัติ' ? 0 : 100), 0) / a.length - (a.includes('สาย') ? B.conf.cut : 0)));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
const todo = () => { const t = today(), o = {}; B.rows.forEach(r => { if (r.e && r.e <= t && !r.r) o[r.e] = (o[r.e] || 0) + 1; }); return Object.keys(o).sort().map(d => [d, o[d]]); };
const months = () => { const a = new Set(B.rows.map(r => (r.e || r.d).slice(0, 7))); return [...a].sort(); };
const mon = () => { const L = months(), t = today().slice(0, 7); if (!L.includes(S.m)) S.m = L.includes(t) ? t : L[L.length - 1] || t; return S.m; };
const mon1 = d => add(d, dow(d) ? 1 - dow(d) : -6), span = () => { const L = B.rows.map(r => r.d).sort(); return L.length ? [mon1(L[0]), L[L.length - 1]] : [mon1(today()), today()]; };       // วันจันทร์ของสัปดาห์ · ช่วงที่มีตาราง
const week = () => { const [lo, hi] = span(); if (!S.w) S.w = mon1(today()); if (S.w < lo) S.w = lo; if (S.w > hi) S.w = mon1(hi); return S.w; };
const mNav = () => { const L = months(), i = L.indexOf(mon()); return `<div class="dn" style="margin-bottom:14px"><button class="btn" data-m="${L[i - 1] || ''}" ${i > 0 ? '' : 'disabled'} aria-label="เดือนก่อน">‹</button><select id="mm" aria-label="เดือน">${opt(L.map(m => [m, mt(m)]), S.m)}</select><button class="btn" data-m="${L[i + 1] || ''}" ${i < L.length - 1 ? '' : 'disabled'} aria-label="เดือนถัดไป">›</button></div>`; };
const dayBox = d => { const L = on(d), k = talk(L), w = why(d);
  return (k.length ? k.map(r => `<div class="talk ${isMe(r) ? 'me' : ''}">เวรให้ข้อคิด<b>${esc(nm(r.p))}</b>${r.o ? '<span class="small">แทน ' + esc(nm(r.o)) + '</span> ' : ''}${moved(r)} ${rtag(r.r)}</div>`).join('') : '')
    + (daily(L).length ? `<p class="small muted" style="margin-bottom:7px">เวรประจำวัน${daily(L)[0].w ? ' · ' + esc(daily(L)[0].w) + ' ' + wd(daily(L)[0].d) : ''}</p><div class="duty">${daily(L).map(r => `<div class="${isMe(r) ? 'me' : ''}">${esc(PP(r.p).n)}<small>${esc(PP(r.p).s)}</small>${subs(r)}${rtag(r.r)}</div>`).join('')}</div>` : '')
    || `<p class="empty">ไม่มีเวร${w ? ' · ' + esc(w) : dow(d) % 6 ? '' : ' · วัน' + WF[dow(d)]}</p>`; };
Object.assign(V, {
  home() {
    const t = today(), n = nextDay(t), my = B.rows.filter(r => isMe(r) && r.e >= t && !r.r).sort((a, b) => a.e.localeCompare(b.e))[0], q = off() ? todo() : [];
    return `${q.length ? `<section class="card" style="background:var(--goldt)"><div class="ch" style="margin:0"><h3>ยังไม่บันทึกผล ${q.length} วัน</h3><button class="btn pri sm" data-rec="${q[q.length - 1][0]}">บันทึกผล</button></div></section>` : ''}
    <section class="card"><div class="ch"><h2>วันนี้ · วัน${WF[dow(t)]}ที่ ${td(t)}</h2></div>${dayBox(t)}</section>
    <div class="two"><section class="card">${n ? `<div class="ch"><h3>วันเวรถัดไป · ${wd(n)}</h3></div>${dayBox(n)}` : '<p class="empty">ยังไม่มีตารางเวรข้างหน้า</p>'}</section>
    <section class="card"><h3>เวรครั้งต่อไปของฉัน</h3>${my ? `<div class="talk" style="margin:10px 0 0">เวร${TT(my.t)}<b>วัน${WF[dow(my.e)]}ที่ ${td(my.e)}</b>${moved(my)}</div><button class="link" data-go="mine">ดูเวรของฉันทั้งหมด</button>` : `<p class="muted" style="margin-top:8px">${B.me.pid ? 'ไม่มีเวรข้างหน้าในปีการศึกษานี้' : 'บัญชีนี้ยังไม่ตรงกับชื่อในรายชื่อเวร ให้แจ้งแอดมิน'}</p>`}</section></div>`;
  },
  cal() {
    const t = today(), w = week(), D = [0, 1, 2, 3, 4, 5].map(i => add(w, i)), z = D[5], [lo, hi] = span();
    const X = D.map(d => { const L = on(d), mv = B.rows.find(r => r.d === d && r.e && r.e !== d), y = why(d);
      return { d, L, off: !L.length, k: talk(L), q: daily(L), me: L.some(isMe), from: (L.find(r => r.w && r.e) || {}).d, t1: mv ? 'วันพระ' : y || (dow(d) === 6 ? 'ไม่มีเวร' : B.rows.some(r => r.d === d) ? 'งดเวร' : 'ไม่มีเวร'), t2: mv ? 'เลื่อนไป ' + wd(mv.e).replace(/ \d{4}$/, '') : y ? 'งดเวร' : '' }; });
    if (!D.includes(S.wd)) S.wd = D.includes(t) ? t : (X.find(x => !x.off) || X[0]).d;
    const c = X.find(x => x.d === S.wd), rep = r => r.o ? `<small>แทน ${esc(PP(r.o).n)}</small>` : '', fr = x => x.from ? `<small>แทน ${wd(x.from).replace(/ \d{4}$/, '')} (วันพระ)</small>` : '';
    const kn = x => x.k.map(r => `<b>${esc(PP(r.p).n)}</b><small>${esc(PP(r.p).s)}${isMe(r) ? ' · เวรของฉัน' : ''}</small>${rep(r)}`).join('') || '<b>–</b>', dn = x => x.q.map(r => `<p><span class="${isMe(r) ? 'wkmy' : ''}">${esc(PP(r.p).n)}</span>${rep(r)}</p>`).join('') || '<p>–</p>';
    const y = z.slice(0, 4), h = w.slice(0, 7) === z.slice(0, 7) ? +w.slice(8) + ' – ' + td(z) : td(w).replace(w.slice(0, 4) === y ? / \d{4}$/ : /^$/, '') + ' – ' + td(z);
    return `<div class="wkh"><button class="btn" data-w="${add(w, -7)}" ${w > lo ? '' : 'disabled'} aria-label="สัปดาห์ก่อน">‹</button><h2>${h}</h2><button class="btn" data-w="${add(w, 7)}" ${add(w, 7) <= hi ? '' : 'disabled'} aria-label="สัปดาห์ถัดไป">›</button><button class="btn xt" data-w="${mon1(t)}">สัปดาห์นี้</button><select id="wm" aria-label="ไปที่เดือน">${opt(months().map(m => [m, mt(m)]), (w < months()[0] ? z : D.find(d => months().includes(d.slice(0, 7))) || w).slice(0, 7))}</select></div>
    <div class="wkg">${X.map(x => `<div class="wkc${x.off ? ' off' : ''}${x.from ? ' sat' : ''}${x.d === t ? ' now' : ''}"><div class="wkt">${WF[dow(x.d)]}<b>${+x.d.slice(8)}</b></div>${x.off ? `<div class="wkk"><b>${esc(x.t1)}</b><small>${esc(x.t2)}</small></div>` : `<div class="wkk${x.k.some(isMe) ? ' wkmy' : ''}"><small>ให้ข้อคิด</small>${kn(x)}${fr(x)}</div><div class="wkd"><small>ประจำวัน</small>${dn(x)}</div>${off() ? `<button class="btn sm" data-day="${x.d}">จัดเวร</button>` : ''}`}</div>`).join('')}</div>
    <div class="wkm"><div class="wkq">${X.map(x => `<button data-wd="${x.d}" aria-pressed="${x.d === S.wd}" class="${x.d === S.wd ? 'on' : x.off ? 'off' : x.me ? 'mine' : ''}${x.d === t ? ' now' : ''}">${W[dow(x.d)]}<b>${+x.d.slice(8)}</b></button>`).join('')}</div>
    <div class="wkp${c.off ? ' off' : ''}"><div class="a"><small>วัน${WF[dow(c.d)]}ที่ ${td(c.d)}${c.off ? '' : ' · เวรให้ข้อคิด'}</small>${c.off ? `<b>${esc(c.t1)}</b><small>${esc(c.t2)}</small>` : kn(c) + fr(c)}</div>${c.off ? '' : `<div><small>เวรประจำวัน</small>${dn(c)}</div>`}</div>${off() && !c.off ? `<button class="btn" style="width:100%" data-day="${c.d}">จัดเวร</button>` : ''}</div>`;
  },
  mine() {
    if (!B.me.pid) return '<section class="card"><p class="empty">บัญชีนี้ยังไม่ตรงกับชื่อในรายชื่อเวร ให้แจ้งแอดมินใส่รหัสในหน้าจัดการ</p></section>';
    const t = today(), L = B.rows.filter(isMe), up = L.filter(r => r.e >= t && !r.r).sort((a, b) => a.e.localeCompare(b.e)), past = L.filter(r => r.e && (r.e < t || r.r)).sort((a, b) => b.e.localeCompare(a.e)), c = v => L.filter(r => r.r === v).length;
    const li = r => `<div class="set"><span><b>${wd(r.e)}</b><br><span class="small muted">เวร${TT(r.t)}${r.o ? ' · แทน ' + esc(PP(r.o).n) : ''}${r.n ? ' · ' + esc(r.n) : ''}</span> ${moved(r)}</span>${r.e <= t ? rtag(r.r) || '<span class="tag">ยังไม่บันทึก</span>' : rtag(r.r)}</div>`;
    return `<div class="kp"><div class="k">ร้อยละปีนี้<b>${pc(score(L))}</b></div><div class="k">ปฏิบัติ<b>${c('ปฏิบัติ') + c('สาย')}</b></div><div class="k">ไม่ปฏิบัติ<b>${c('ไม่ปฏิบัติ')}</b></div><div class="k">ลา / ราชการ<b>${c('ลา') + c('ราชการ')}</b></div></div>
    <div class="two"><section class="card"><h2>เวรข้างหน้า</h2>${up.slice(0, S.all ? 999 : 10).map(li).join('') || '<p class="empty">ไม่มี</p>'}${up.length > 10 && !S.all ? `<button class="btn" id="more" style="width:100%;margin-top:10px">แสดงทั้งหมด (${up.length})</button>` : ''}</section><section class="card"><h2>ที่ผ่านมา</h2>${past.slice(0, S.all ? 999 : 10).map(li).join('') || '<p class="empty">ไม่มี</p>'}</section></div>`;
  },
  rec() {
    const q = todo(); if (!S.d) S.d = on(today()).length ? today() : (q.length ? q[q.length - 1][0] : today());
    const d = S.d, L = [...daily(on(d)), ...talk(on(d))], N = S.nfc[d], dr = i => S.dr[i], fut = d > today(), late = B.conf.late;
    const hint = r => { const x = N && N.m && N.m[r.p]; if (!x) return TAP && N && N.m ? '<span class="tag">ไม่พบในระบบลงเวลา</span>' : ''; return (x.l ? `<span class="tag b">${esc(x.l)}${x.part && x.part !== 'เต็มวัน' ? ' ' + esc(x.part) : ''}</span> ` : '') + (!TAP ? '' : x.ex ? '<span class="tag">ไม่ต้องแตะบัตร</span>' : x.t ? `<span class="tag ${r.t === 'd' && x.t > late ? 'y' : 'g'}">แตะบัตร ${x.t}</span>` : x.l ? '' : '<span class="tag r">ยังไม่แตะบัตร</span>'); };
    const it = r => { const v = dr(r.i) ? dr(r.i).r : r.r, n = dr(r.i) ? dr(r.i).n : r.n; return `<div class="it"><div class="ih"><b>${esc(nm(r.p))}${r.o ? ` <span class="small muted">แทน ${esc(PP(r.o).n)}</span>` : ''}</b><span>${hint(r)}</span></div><div class="rs ${r.t === 'k' ? 'k4' : ''}">${(r.t === 'k' ? RS.filter(x => x !== 'สาย') : RS).map(x => `<button data-r="${x}" data-i="${r.i}" class="${v === x ? 'on' : ''}" aria-pressed="${v === x}" ${fut && x !== 'ลา' && x !== 'ราชการ' ? 'disabled' : ''}>${x}</button>`).join('')}</div>${v && v !== 'ปฏิบัติ' ? `<input data-n="${r.i}" maxlength="150" placeholder="หมายเหตุ (ถ้ามี)" value="${esc(n || '')}">` : ''}</div>`; };
    const ch = L.filter(r => dr(r.i)).length, left = L.filter(r => !(dr(r.i) ? dr(r.i).r : r.r)).length;
    return `<div class="two"><div><section class="card"><div class="dn"><button class="btn" data-rec="${add(d, -1)}" aria-label="วันก่อน">‹</button>${date('rd', d)}<button class="btn" data-rec="${add(d, 1)}" aria-label="วันถัดไป">›</button></div></section>
    ${L.length ? `<section class="card"><div class="ch"><h2>เวรประจำวัน</h2>${TAP && left && !fut ? '<button class="btn sm" id="fill">เติมให้อัตโนมัติ</button>' : ''}</div>${N && N.err ? `<p class="small" style="color:var(--red)">ดึง${TAP ? 'เวลาแตะบัตร' : 'ข้อมูลการลา'}ไม่ได้: ${esc(N.err)}</p>` : !N ? `<p class="small muted"><span class="spin"></span> กำลังดึง${TAP ? 'เวลาแตะบัตร' : 'ข้อมูลการลา'}</p>` : ''}${daily(L).map(it).join('') || '<p class="empty">ไม่มี</p>'}</section>
    <section class="card"><h2>เวรให้ข้อคิด</h2>${talk(L).map(it).join('') || '<p class="empty">ไม่มี</p>'}</section>
    <div style="${ch ? 'position:sticky;bottom:84px;z-index:3' : ''}"><button class="btn pri" id="svr" style="width:100%" ${ch ? '' : 'disabled'}>${ch ? `บันทึก ${ch} รายการ` : left ? 'เลือกผลก่อนบันทึก' : 'บันทึกครบแล้ว'}</button></div><div id="fe" style="margin-top:10px"></div>` : `<section class="card">${dayBox(d)}</section>`}</div>
    <section class="card"><h3>วันที่ยังบันทึกไม่ครบ</h3>${q.length ? q.slice().reverse().slice(0, 30).map(([x, n]) => `<div class="set"><span><b>${wd(x)}</b> <span class="small muted">เหลือ ${n} รายการ</span></span><button class="btn sm" data-rec="${x}">เปิด</button></div>`).join('') : '<p class="empty">บันทึกครบทุกวันแล้ว</p>'}</section></div>`;
  },
  sum() {
    const m = mon(), G = sums(m);
    return mNav() + `<section class="card"><div class="ch" style="flex-wrap:wrap"><h2>สรุป ${mt(m)}</h2><span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri sm" data-pr="s">พิมพ์ใบส่ง</button><button class="btn sm" data-pr="d">พิมพ์รายวัน</button></span></div>${G.left ? `<p class="small" style="background:var(--goldt);border-radius:12px;padding:8px 12px;margin-bottom:10px">เดือนนี้ยังไม่บันทึกผล ${G.left} รายการ จึงยังไม่นับรวม</p>` : ''}
    <div class="tw"><table class="tb"><tr><th>ที่</th><th>ชื่อ</th><th>ร้อยละ</th><th>ประจำวัน<br>ปฏิบัติ / ไม่</th><th>ให้ข้อคิด<br>ปฏิบัติ / ไม่</th><th>หมายเหตุ</th></tr>${G.L.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.p.n)} ${esc(x.p.s)}</td><td><b>${pc(x.v)}</b></td><td>${x.d1} / ${x.d0}</td><td>${x.k1} / ${x.k0}</td><td class="small">${esc(x.note)}</td></tr>`).join('')}</table></div></section>`;
  },
  adm() {
    const T = [['imp', 'นำเข้าคำสั่ง'], ...(adm() ? [['ppl', 'รายชื่อ'], ['cfg', 'ตั้งค่า'], ['log', 'ประวัติ']] : [])]; if (!T.some(x => x[0] === S.at)) S.at = 'imp';
    return `<div class="seg">${T.map(x => `<button data-at="${x[0]}" class="${S.at === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div>` + A[S.at]();
  }
});
const RS = ['ปฏิบัติ', 'สาย', 'ไม่ปฏิบัติ', 'ราชการ', 'ลา'];
function sums(m) {
  const R = B.rows.filter(r => r.e.startsWith(m)), L = B.people.map(p => { const a = R.filter(r => r.p === p.id), c = (t, v) => a.filter(r => r.t === t && v.includes(r.r)).length, o = v => a.filter(r => r.r === v).length, y = ['ปฏิบัติ', 'สาย'], z = ['ไม่ปฏิบัติ'];
    return { p, n: a.length, d1: c('d', y), d0: c('d', z), k1: c('k', y), k0: c('k', z), v: score(a), note: [['สาย', o('สาย')], ['ราชการ', o('ราชการ')], ['ลา', o('ลา')]].filter(x => x[1]).map(x => x[0] + ' ' + x[1]).join(' · ') }; }).filter(x => x.n || (x.p.on && x.p.dow));
  return { L, R, left: R.filter(r => !r.r).length };
}
const A = {
  imp() {
    const X = S.imp;
    if (!X) return `<section class="card"><h2>นำเข้าคำสั่งให้ข้อคิด</h2><p class="muted" style="margin:6px 0 12px">เลือกไฟล์ PDF ที่สแกนจากคำสั่ง ระบบจะอ่านชื่อและวันที่ แล้วให้ตรวจก่อนบันทึก</p><label class="fl">ไฟล์คำสั่ง (PDF หรือรูป ไม่เกิน 15 MB)<input type="file" id="of" accept="application/pdf,image/jpeg,image/png"></label><div id="fe" style="margin-top:12px"></div></section>
      <section class="card"><h3>คำสั่งในระบบ</h3>${B.orders.slice().reverse().map(o => `<div class="set"><span><b>คำสั่งที่ ${esc(o.no)}</b><br><span class="small muted">ภาคเรียนที่ ${esc(o.term)}/${esc(o.year)} · ${td(o.a)} – ${td(o.b)}</span></span>${o.url ? `<a class="btn sm" href="${esc(o.url)}" target="_blank" rel="noopener">เปิดไฟล์</a>` : ''}</div>`).join('') || '<p class="empty">ยังไม่มี</p>'}</section>`;
    const bad = X.rows.filter(r => r.f.length && !/^วันที่ในคำสั่ง/.test(r.f.join())).length, sh = X.rows.filter(r => r.f.some(f => /^วันที่ในคำสั่ง/.test(f))).length, L = X.all ? X.rows : X.rows.filter(r => r.f.length);
    return `<form class="card f" id="imf"><h2>ตรวจก่อนบันทึก</h2><p>อ่านได้ <b>${X.rows.length} วัน</b> · ${td(X.rows[0].d)} – ${td(X.rows[X.rows.length - 1].d)}</p>
      ${sh ? `<div class="err" style="background:var(--goldt)">วันที่ในไฟล์ไม่ตรงกับวันในสัปดาห์ ${sh} แถว ระบบยึดวันในสัปดาห์และปรับวันที่ให้แล้ว</div>` : ''}${bad ? `<div class="err">มี ${bad} แถวที่ควรตรวจชื่อหรือวันที่</div>` : ''}${X.warn.map(w => `<div class="err">${esc(w)}</div>`).join('')}
      <div class="g3"><label>เลขที่คำสั่ง (ดูจากต้นฉบับ)<input id="ino" value="${esc(X.no)}" placeholder="เช่น 40/2569" required></label><label>ภาคเรียนที่<select id="ite">${opt([['1', '1'], ['2', '2']], X.term, 'เลือก')}</select></label><label>ปีการศึกษา<input id="iyr" inputmode="numeric" value="${esc(X.year)}" required></label></div>
      <label class="ck"><input type="checkbox" id="idl" ${X.daily ? 'checked' : ''}>สร้างเวรประจำวันของช่วงนี้ให้ด้วย ตามวันประจำของแต่ละคน (เฉพาะวันที่ยังไม่มี)</label>
      <div><div class="ch" style="margin:0"><h3>${X.all ? 'ทุกแถว' : 'แถวที่ควรดู ' + L.length + ' แถว'}</h3><button type="button" class="link" id="ial">${X.all ? 'ดูเฉพาะที่ควรดู' : 'ดูทุกแถว'}</button></div>${L.map(r => { const i = X.rows.indexOf(r); return `<div class="imp"><b>${wd(r.d)}</b><select data-ip="${i}" aria-label="ชื่อ ${wd(r.d)}">${r.nn ? `<option value="+" ${r.p ? '' : 'selected'}>เพิ่มคนใหม่: ${esc(r.nn + ' ' + (r.ns || ''))}</option>` : ''}${pOpt(r.p, r.nn ? '' : 'เลือกชื่อ')}</select>${r.f.length ? `<span class="fl2">${esc(r.f.join(' · '))}${r.src && r.src !== r.d ? ' (ในไฟล์ ' + td(r.src) + ')' : ''}</span>` : ''}</div>`; }).join('')}</div>
      <p class="small muted">เวรให้ข้อคิดเดิมในช่วงนี้ที่ยังไม่บันทึกผลจะถูกแทนที่ ส่วนวันที่บันทึกผลแล้วคงไว้</p><div id="fe"></div>
      <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap"><button type="button" class="btn" id="icx">ยกเลิก</button><button class="btn pri" id="sv">บันทึกตารางเวร</button></div></form>`;
  },
  ppl() { return `<section class="card"><div class="ch"><h2>รายชื่อ ${B.people.filter(p => p.on).length} คน</h2><button class="btn pri sm" data-pp="">เพิ่มคน</button></div>${B.people.map(p => `<div class="set"><span><b>${esc(p.n)} ${esc(p.s)}</b> ${p.job ? `<span class="tag b">${esc(p.job)}</span>` : ''}${p.on ? '' : '<span class="tag r">ไม่ใช้งาน</span>'}<br><span class="small muted">${p.dow ? 'เวรประจำวัน วัน' + WF[p.dow] : 'ไม่มีเวรประจำวัน'}${p.nfc ? ' · รหัส NFC ' + esc(p.nfc) : ''}</span></span><button class="btn sm" data-pp="${p.id}">แก้ไข</button></div>`).join('')}</section>`; },
  cfg() { const c = B.conf; return `<form class="card f" id="cff"><h2>ตั้งค่า</h2><div class="g2"><label ${TAP ? '' : 'hidden'}>แตะบัตรหลังเวลานี้ = สาย<input type="time" id="cl" value="${esc(c.late)}" required></label><label>หักเมื่อสาย (คะแนน)<input id="cc" inputmode="numeric" value="${esc(c.cut)}" required></label></div><label>ชื่อผู้บันทึก (ท้ายใบส่ง)<input id="cr" value="${esc(c.sr)}"></label><label>ชื่อผู้ตรวจ (ท้ายใบส่ง)<input id="ck" value="${esc(c.sc)}"></label><div id="fe"></div><div><button class="btn pri" id="sv">บันทึก</button></div></form>`; },
  log() { return `<section class="card"><h2>ประวัติล่าสุด</h2>${LOG ? LOG.map(x => `<div class="lg"><b>${esc(x[2])}</b> · ${esc(x[1])} <span class="muted small">${td(x[0].slice(0, 10))} ${esc(x[0].slice(11))}</span><br><span class="small">${esc(x[3])}</span></div>`).join('') || '<p class="empty">ยังไม่มี</p>' : '<p class="empty"><span class="spin"></span> กำลังโหลด</p>'}</section>`; }
};

/* ---------- พิมพ์ ---------- */
function print_(k) {
  const m = mon(), G = sums(m), sg = `<div class="sg"><div>ลงชื่อ ......................................................<br>(${esc(B.conf.sr || '......................................')})<br>ผู้บันทึก</div>${k === 's' ? `<div>ลงชื่อ ......................................................<br>(${esc(B.conf.sc || '......................................')})<br>ผู้ตรวจ</div>` : ''}</div>`;
  const T = `<h1>แบบบันทึกการส่งวาระเวรให้ข้อคิดประจำวัน</h1><p>ประจำเดือน ${MF[+m.slice(5) - 1]} พ.ศ. ${+m.slice(0, 4) + 543}</p>`, ck = (r, y) => r && (y ? ['ปฏิบัติ', 'สาย'] : ['ไม่ปฏิบัติ']).includes(r.r) ? '/' : '';
  let h;
  if (k === 's') h = `<table><thead><tr><th rowspan="2">ที่</th><th rowspan="2">ชื่อ – สกุล/ฉายา</th><th colspan="2">เวรประจำวัน</th><th colspan="2">วาระเวรให้ข้อคิด</th><th rowspan="2">คิดเป็น<br>ร้อยละ</th><th rowspan="2">หมายเหตุ</th></tr><tr><th>ปฏิบัติ</th><th>ไม่ปฏิบัติ</th><th>ปฏิบัติ</th><th>ไม่ปฏิบัติ</th></tr></thead>${G.L.map((x, i) => `<tr><td class="c">${i + 1}</td><td>${esc(x.p.n)} ${esc(x.p.s)}</td><td class="c">${x.d1}</td><td class="c">${x.d0}</td><td class="c">${x.k1}</td><td class="c">${x.k0}</td><td class="c">${pc(x.v)}</td><td>${esc(x.note)}</td></tr>`).join('')}</table>`;
  else { const D = [...new Set(G.R.map(r => r.e))].sort(); let n = 0;
    h = `<table><thead><tr><th rowspan="2">ที่</th><th rowspan="2">วัน/เดือน/ปี</th><th rowspan="2">ชื่อ – สกุล/ฉายา</th><th colspan="2">เวรประจำวัน</th><th colspan="2">เวรให้ข้อคิด</th><th rowspan="2">คิดเป็น<br>ร้อยละ</th><th rowspan="2">หมายเหตุ</th></tr><tr><th>ปฏิบัติ</th><th>ไม่ปฏิบัติ</th><th>ปฏิบัติ</th><th>ไม่ปฏิบัติ</th></tr></thead>${D.map(d => { const L = G.R.filter(r => r.e === d), P = [...new Set([...daily(L), ...talk(L)].map(r => r.p))]; return P.map((p, i) => { const a = L.find(r => r.p === p && r.t === 'd'), b = L.find(r => r.p === p && r.t === 'k'), q = [a, b].filter(x => x), nt = [...new Set(q.flatMap(x => [['สาย', 'ราชการ', 'ลา'].includes(x.r) ? x.r : '', x.n]).filter(x => x))].join(' '); return `<tr><td class="c">${++n}</td>${i ? '' : `<td class="c" rowspan="${P.length}">${wd(d)}</td>`}<td>${esc(nm(p))}</td><td class="c">${ck(a, 1)}</td><td class="c">${ck(a, 0)}</td><td class="c">${ck(b, 1)}</td><td class="c">${ck(b, 0)}</td><td class="c">${pc(score(q))}</td><td>${esc(nt)}</td></tr>`; }).join(''); }).join('')}</table>`; }
  $('#paper').innerHTML = T + h + sg; window.print();
}

const byId = i => B.rows.find(r => r.i === i);
function dayDlg(d) {
  const L = on(d); dlg.innerHTML = head('จัดเวร', `<p class="muted">วัน${WF[dow(d)]}ที่ ${td(d)}</p>`) + `<div class="db">${[...talk(L), ...daily(L)].map(r => `<div class="set"><span><b>${esc(nm(r.p))}</b><br><span class="small muted">เวร${TT(r.t)}${r.o ? ' · แทน ' + esc(PP(r.o).n) : ''}</span></span>${r.r ? rtag(r.r) : `<button class="btn sm" data-ed="${r.i}">เปลี่ยน</button>`}</div>`).join('')}<p class="small muted" style="margin-top:10px">เวรที่บันทึกผลแล้วเปลี่ยนคนไม่ได้ ต้องกดผลเดิมซ้ำเพื่อล้างก่อน</p></div>`; show();
}
function edDlg(r) {
  const t = today(), C = B.rows.filter(x => x.t === r.t && x.i !== r.i && !x.r && x.e && x.e >= t && x.p !== r.p).sort((a, b) => a.e.localeCompare(b.e));
  dlg.innerHTML = head('เปลี่ยนเวร' + TT(r.t), `<p class="muted">${wd(r.e)} · ${esc(nm(r.p))}</p>`) + `<form class="db f" id="edf"><label>สลับวันกับ<select id="sw">${opt(C.map(x => [x.i, wd(x.e) + ' · ' + nm(x.p)]), '', 'ไม่สลับ')}</select></label><label>หรือให้คนอื่นแทนวันนี้<select id="cg">${pOpt('', 'ไม่เปลี่ยน')}</select></label><div id="fe"></div></form><div class="df"><button class="btn" type="button" data-day="${r.e}">กลับ</button><button class="btn pri" id="sv" form="edf">บันทึก</button></div>`; show();
  $('#edf').onsubmit = e => { e.preventDefault(); run(async () => { const a = val('sw'), b = val('cg'); if (!a && !b) throw new Error('เลือกอย่างใดอย่างหนึ่ง'); if (a && b) throw new Error('เลือกได้อย่างเดียว สลับวัน หรือให้คนอื่นแทน'); const x = a ? await api('swap', { id: r.i, id2: a }) : await api('change', { id: r.i, pid: b }); put(x.rows); dlg.close(); draw(); toast(a ? 'สลับเวรแล้ว' : 'เปลี่ยนคนแล้ว'); }); };
}
function pDlg(id) {
  const p = B.people.find(x => x.id === id) || { id: '', n: '', s: '', dow: 0, nfc: '', job: '', on: true };
  dlg.innerHTML = head(p.id ? 'แก้ไขรายชื่อ' : 'เพิ่มคน') + `<form class="db f" id="pf"><div class="g2"><label>คำนำหน้าและชื่อ<input id="pn" value="${esc(p.n)}" required></label><label>สกุล/ฉายา<input id="ps" value="${esc(p.s)}"></label></div><div class="g2"><label>วันเวรประจำวัน<select id="pd">${opt([1, 2, 3, 4, 5].map(k => [String(k), 'วัน' + WF[k]]), String(p.dow || ''), 'ไม่มี')}</select></label><label>หน้าที่ในระบบเวร<select id="pj">${opt([['ผู้บันทึก', 'ผู้บันทึก'], ['ผู้ตรวจ', 'ผู้ตรวจ']], p.job, 'ไม่มี')}</select></label></div><label>รหัสในระบบลงเวลา (ใส่เมื่อชื่อสองระบบไม่ตรงกัน)<input id="pc" value="${esc(p.nfc)}"></label><label class="ck"><input type="checkbox" id="po" ${p.on ? 'checked' : ''}>ใช้งาน</label><p class="small muted">เปลี่ยนวันเวรมีผลกับตารางที่สร้างครั้งต่อไป ตารางที่มีแล้วให้แก้ในหน้าตารางเวร</p><div id="fe"></div></form><div class="df"><button class="btn pri" id="sv" form="pf">บันทึก</button></div>`; show();
  $('#pf').onsubmit = e => { e.preventDefault(); run(async () => { await api('setPerson', { id: p.id, n: val('pn'), s: val('ps'), dow: val('pd'), job: val('pj'), nfc: val('pc'), on: $('#po').checked }); dlg.close(); toast('บันทึกแล้ว'); await load(); }); };
}
function goRec(d) { if (S.d !== d && Object.keys(S.dr).length) { if (!confirm('ยังไม่ได้บันทึกผลที่เลือกไว้ เปลี่ยนวันหรือไม่')) return draw(); S.dr = {}; } S.d = d; S.pg = 'rec'; history.replaceState(null, '', '#rec'); draw(); }
async function getNfc(d) { if (d in S.nfc || !on(d).length) return; S.nfc[d] = null; let r; try { r = await api('nfc', { d }); } catch (e) { r = { err: e.message }; } S.nfc[d] = r; if (S.pg === 'rec' && S.d === d && !(document.activeElement && document.activeElement.dataset.n)) draw(); }
const keepImp = () => { const X = S.imp; if (X && $('#imf')) { X.no = val('ino'); X.term = val('ite'); X.year = val('iyr'); X.daily = $('#idl').checked; } };

MOD.push({
  unsaved: () => Object.keys(S.dr).length > 0, toss() { S.dr = {}; }, pending: () => !!S.imp, keep: keepImp, fresh() { S.nfc = {}; LOG = null; }, year() { S.m = S.w = S.wd = ''; },
  after() {
    if (S.pg === 'rec') getNfc(S.d);
    if (S.pg === 'adm' && S.at === 'log' && !LOG) api('log').then(r => { LOG = r.list; if (S.pg === 'adm') draw(); }, e => toast(e.message));
  },
  click(t, k) {
    if (k.rec) goRec(k.rec);
    else if (k.m) { S.m = k.m; draw(); }
    else if (k.w) { S.w = k.w; S.wd = ''; draw(); }
    else if (k.wd) { S.wd = k.wd; draw(); }
    else if (k.day) dayDlg(k.day);
    else if (k.ed) edDlg(byId(k.ed));
    else if (k.r) { const r = byId(k.i), o = S.dr[r.i] || { r: r.r, n: r.n }, v = o.r === k.r ? '' : k.r; if (v === r.r) delete S.dr[r.i]; else S.dr[r.i] = { r: v, n: v ? o.n : '' }; draw(); }     // กดซ้ำ = ล้างผล
    else if (t.id === 'fill') { const N = S.nfc[S.d], L = on(S.d), no = []; L.forEach(r => { if (r.r || S.dr[r.i]) return; const x = N && N.m && N.m[r.p]; let v = ''; if (x) v = x.l && (x.part === 'เต็มวัน' || !x.t) ? (x.l === 'ไปราชการ' ? 'ราชการ' : 'ลา') : x.ex ? 'ปฏิบัติ' : x.t ? (r.t === 'd' && x.t > B.conf.late ? 'สาย' : 'ปฏิบัติ') : ''; if (r.t === 'k' && v === 'ปฏิบัติ') v = ''; if (v) S.dr[r.i] = { r: v, n: '' }; else no.push(PP(r.p).n); }); draw(); toast(no.length ? 'เลือกเอง: ' + no.join(', ') : 'เติมครบแล้ว ตรวจแล้วกดบันทึก'); }
    else if (t.id === 'svr') { const items = on(S.d).filter(r => S.dr[r.i]).map(r => ({ id: r.i, r: S.dr[r.i].r, n: S.dr[r.i].n })); run(async () => { const x = await api('save', { items }); put(x.rows); S.dr = {}; draw(); toast('บันทึกแล้ว ' + items.length + ' รายการ'); }, t); }
    else if (k.pr) print_(k.pr);
    else if (k.at) { S.at = k.at; if (k.at === 'log') LOG = null; draw(); }
    else if ('pp' in k) pDlg(k.pp);
    else if (t.id === 'ial') { keepImp(); S.imp.all = !S.imp.all; draw(); }
    else if (t.id === 'icx') { const f = S.imp.file; S.imp = null; draw(); if (f) api('drop', { file: f }).catch(() => {}); }
    else if (t.id === 'more') { S.all = true; draw(); }
    else return false;
    return true;
  },
  submit(e) {
    if (e.target.id === 'cff') { e.preventDefault(); run(async () => { await api('setConf', { late: val('cl'), cut: val('cc'), sr: val('cr'), sc: val('ck') }); toast('บันทึกแล้ว'); await load(); }); }
    if (e.target.id === 'imf') { e.preventDefault(); keepImp(); run(async () => { const X = S.imp, x = await api('import', { file: X.file, no: X.no, term: X.term, year: X.year, daily: X.daily, rows: X.rows.map(r => ({ d: r.d, p: r.p, nn: r.p ? '' : r.nn, ns: r.p ? '' : r.ns })) });
      S.imp = null; await load(); S.w = mon1(x.a); S.wd = x.a; go('cal'); toast(`บันทึกแล้ว ให้ข้อคิด ${x.talk} วัน` + (x.daily ? ` · ประจำวัน ${x.daily} รายการ` : '') + (x.people ? ` · เพิ่มคนใหม่ ${x.people} คน` : '') + (x.kept ? ` · คงผลเดิม ${x.kept} วัน` : '')); }); }
  },
  input(t, k) {
    if (k.n) { const r = byId(k.n), o = S.dr[r.i] || { r: r.r, n: r.n }; o.n = t.value; S.dr[r.i] = o; const b = $('#svr'); b.disabled = false; b.parentNode.style.cssText = 'position:sticky;bottom:84px;z-index:3'; b.textContent = `บันทึก ${Object.keys(S.dr).length} รายการ`; }
    if (t.id === 'rd' && t.value) goRec(t.value);
    if (t.id === 'mm') { S.m = t.value; draw(); }
    if (t.id === 'wm') { const f = t.value + '-01', a = B.rows.filter(x => (x.e || x.d) >= f).map(x => x.e || x.d).sort()[0] || f; S.w = mon1(a); S.wd = a; draw(); }
    if (k.ip) { const r = S.imp.rows[+k.ip]; r.p = t.value === '+' ? '' : t.value; }
  },
  change(t) { if (t.id === 'of') readOrder(t, 'ocr', r => { S.imp = { file: r.file, rows: r.rows, warn: r.warn, no: '', term: r.meta.term, year: r.meta.year, daily: true, all: false }; }); }
});
