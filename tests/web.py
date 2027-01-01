# เปิดหน้าเว็บจริงกับเซิร์ฟเวอร์จำลองในเบราว์เซอร์ ตรวจ error ล้นจอ และขั้นตอนสำคัญ (ต้องมี playwright)
import os, sys, json, re, tempfile, http.server, threading, functools, shutil
from playwright.sync_api import sync_playwright
D = os.path.dirname(os.path.abspath(__file__)); T = tempfile.mkdtemp(); bad = 0
shutil.copytree(D + '/../docs', T, dirs_exist_ok=True)
rd = lambda p: open(D + '/' + p, encoding='utf8').read(); js = lambda s: json.dumps(s, ensure_ascii=False).replace('</', '<\\/')
shim = '<script>' + rd('mock.js') + rd('data.js') + '''
{ const RD = Date, NOW = new RD('2026-11-20T03:00:00Z').getTime(); window.Date = class extends RD { constructor(...a) { a.length ? super(...a) : super(NOW); } static now() { return NOW; } };
const w = WDS => WDS; let t = 'ภาคเรียนที่ ๒ ปีการศึกษา ๒๕๖๙\\nสัปดาห์ที่ ตารางเรียน\\n'; const th = n => String(n).replace(/\\d/g, x => '๐๑๒๓๔๕๖๗๘๙'[x]), W = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์'];
for (let i = 0; i < 10; i++) { const d = DATA.add('2027-01-11', Math.floor(i / 5) * 7 + i % 5); t += 'วัน' + W[i % 5] + '\\n' + (i === 9 ? 'นางสาวใหม่เอี่ยม\\nแกะกล่อง' : DATA.F[i] + '\\n' + DATA.L[i]) + '\\n' + th(+d.slice(8)) + ' ม.ค. ๒๕๗๐\\n'; }
const o = 'ปีการศึกษา ๒๕๖๙ ดังต่อไปนี้\\n๑. นายสอง ใจดี\\n๒. นางสามดี มีสุข\\nครูที่ปรึกษาชั้น ม.๑/๑\\nครูที่ปรึกษาชั้น ม.๑/๒\\nห้องเรียนวัดดอนจั่น\\n๓. นายแปลกหน้า มาใหม่\\nครูที่ปรึกษาชั้น ม.๑/๓, ม.๒/๔\\nสั่ง ณ';
const g = makeGas(DATA.sheets, NFC, () => window.HO ? o : t), A = loadGas(''' + js('\n'.join(rd('../apps-script/'+n+'.gs') for n in ('Main','Duty','Homeroom'))) + ''', g.env); window.G = g;
window.fetch = (u, o) => new Promise(ok => setTimeout(() => ok({ json: async () => JSON.parse(A.doPost({ postData: { contents: o.body } })) }), 60)); }
</script>'''
c = open(T + '/js/core.js', encoding='utf8').read(); open(T + '/js/core.js', 'w', encoding='utf8').write(re.sub(r"const API = '[^']*'", "const API = 'x'", c))
h = open(T + '/index.html', encoding='utf8').read(); h = h.replace('<body>', '<body>' + shim, 1); open(T + '/index.html', 'w', encoding='utf8').write(h)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 8791), functools.partial(Q, directory=T)); threading.Thread(target=s.serve_forever, daemon=True).start()
def ok(n, c, x=''):
    global bad; bad += not c; print(('✓ ' if c else '✗ ') + n + ('' if c else ' → ' + str(x)))
with sync_playwright() as p:
    b = p.chromium.launch(); U = 'http://127.0.0.1:8791/'
    for w in (360, 390, 1200):
        for who, n in (('a', 6), ('b', 6), ('c', 3)):
            c = b.new_context(viewport={'width': w, 'height': 800}); pg = c.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e)))
            pg.add_init_script(f"localStorage.setItem('nfc_sess','{who}'.repeat(48))"); pg.goto(U); pg.wait_for_selector('.card h2')
            P = pg.evaluate("[...new Set([...document.querySelectorAll('#tabs [data-go]')].map(x=>x.dataset.go))]"); over = []
            for z in P:
                pg.evaluate("n=>document.querySelector(`[data-go=\"${n}\"]`).click()", z); pg.wait_for_timeout(200)
                if pg.evaluate('document.documentElement.scrollWidth-innerWidth') > 0: over.append(z)
            if who == 'a':
                for a in ('ppl', 'cfg', 'log'):
                    pg.click(f'[data-at={a}]'); pg.wait_for_timeout(200)
                    if pg.evaluate('document.documentElement.scrollWidth-innerWidth') > 0: over.append(a)
            pg.click('#sys button:nth-child(3)'); pg.wait_for_selector('text=ยังไม่เปิดใช้'); pg.click('#sys button:nth-child(2)'); pg.wait_for_timeout(100)
            if pg.evaluate('document.documentElement.scrollWidth-innerWidth') > 0: over.append('sys')
            ok(f'{w}px สิทธิ์ {who}: {len(P)} หน้า', not err and not over and len(P) == n, (err, over, P)); c.close()
    c = b.new_context(viewport={'width': 390, 'height': 800}); pg = c.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e))); pg.goto(U); ok('ยังไม่ล็อกอิน เห็นปุ่ม LINE', pg.is_visible('#li'))
    pg.evaluate("localStorage.setItem('nfc_sess','b'.repeat(48))"); pg.goto(U + '#rec'); pg.reload(); pg.wait_for_selector('#fill'); pg.wait_for_selector('text=แตะบัตร 07:55')
    pg.click('#fill'); pg.click('.k4 [data-r="ปฏิบัติ"]'); pg.click('#svr'); pg.wait_for_selector('text=บันทึกครบแล้ว'); ok('เติมอัตโนมัติ + บันทึกผล', pg.evaluate("G.S['เวร'].d.filter(r=>r[1]==='2026-11-20'&&r[5]).length") == 3, pg.evaluate("G.S['เวร'].d.filter(r=>r[1]==='2026-11-20')"))
    pg.click('.k4 [data-r="ปฏิบัติ"]'); pg.click('#svr'); pg.wait_for_selector('text=เลือกผลก่อนบันทึก'); ok('กดซ้ำ = ล้างผล', pg.evaluate("G.S['เวร'].d.filter(r=>r[1]==='2026-11-20'&&r[5]).length") == 2)
    pg.click('#bnav [data-go=cal]'); ok('ตารางเวรเปิดที่สัปดาห์นี้ วันนี้ถูกเลือก', pg.get_attribute('[data-wd="2026-11-20"]', 'aria-pressed') == 'true')
    pg.select_option('#wm', '2026-11'); pg.click('.wkh [data-w="2026-11-09"]'); pg.click('[data-wd="2026-11-11"]'); ok('วันพระบอกว่าเลื่อนไปวันไหน', 'เลื่อนไป ส. 14 พ.ย.' in pg.inner_text('.wkp'), pg.inner_text('.wkp')); pg.click('[data-wd="2026-11-14"]'); ok('วันเสาร์บอกว่าแทนวันไหน', 'แทน พ. 11 พ.ย.' in pg.inner_text('.wkp'))
    pg.select_option('#wm', '2026-12'); pg.set_viewport_size({'width': 360, 'height': 800}); pg.evaluate("document.querySelector('.wkh h2').textContent='28 ธ.ค. 2569 – 2 ม.ค. 2570'"); ok('หัวสัปดาห์ยาว ปุ่มเลื่อนยังอยู่บรรทัดเดียวกัน', pg.evaluate("(()=>{const b=[...document.querySelectorAll('.wkh .btn')].map(x=>x.getBoundingClientRect().top);return b[0]===b[1]&&b[2]>b[0]+30&&document.querySelector('.wkh h2').offsetHeight<36})()")); pg.set_viewport_size({'width': 390, 'height': 800})
    pg.click('.xt'); pg.click('.wkh [data-w="2026-11-23"]'); pg.click('[data-wd="2026-11-24"]'); pg.click('.wkm [data-day="2026-11-24"]'); pg.click('[data-ed]'); pg.select_option('#sw', index=1); pg.click('#sv'); pg.wait_for_selector('text=สลับเวรแล้ว'); ok('สลับเวรจากหน้าตาราง', pg.evaluate("G.S['เวร'].d.filter(r=>r[11]).length") >= 2)
    pg.click('#bnav [data-go=adm]'); pg.set_input_files('#of', {'name': 'a.pdf', 'mimeType': 'application/pdf', 'buffer': b'x'}); pg.wait_for_selector('#imf'); pg.fill('#ino', '40/2569'); pg.click('#sv'); pg.wait_for_selector('text=เพิ่มคนใหม่ 1 คน'); ok('นำเข้า PDF ผ่านหน้าเว็บ', pg.evaluate("G.S['เวร'].d.filter(r=>String(r[10]).includes('40/2569')).length") == 30)
    pg.click('#bnav [data-go=sum]'); pg.evaluate('window.print=()=>{window.P=document.querySelector("#paper").innerText}'); pg.click('[data-pr=s]'); ok('พิมพ์ใบส่ง', 'ผู้ตรวจ' in pg.evaluate('P')); pg.click('[data-pr=d]'); ok('พิมพ์รายวัน', 'ผู้บันทึก' in pg.evaluate('P')); ok('ไม่มี error ระหว่างใช้งาน', not err, err)
    for w in (360, 1200):
        c = b.new_context(viewport={'width': w, 'height': 800}); pg = c.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.add_init_script("if(!localStorage.getItem('nfc_sess'))localStorage.setItem('nfc_sess','a'.repeat(48));window.HO=1"); nav = '#tabs' if w > 800 else '#bnav'; n = f'{w}px โฮมรูม: '
        fit = lambda: pg.evaluate('document.documentElement.scrollWidth-innerWidth') <= 0
        pg.goto(U + '#hset'); pg.wait_for_selector('#hof'); pg.set_input_files('#hof', {'name': 'a.pdf', 'mimeType': 'application/pdf', 'buffer': b'x'}); pg.wait_for_selector('#him'); ok(n + 'หน้าตรวจคำสั่งไม่ล้นจอ', fit()); pg.fill('#ino', '19/2569'); pg.uncheck('[data-ho="3"]'); pg.click('#sv'); pg.wait_for_selector('text=ห้องที่เช็ค 3 จาก 4'); ok(n + 'นำเข้าและติ๊กห้องออก', fit())
        pg.click('[data-htk] >> nth=3'); pg.wait_for_selector('text=ห้องที่เช็ค 4 จาก 4'); pg.click('#hrb'); pg.check('#hrc input[value=P04]'); pg.click('#sv'); pg.wait_for_selector('section >> text=น.ส. สี่สุข'); ok(n + 'เปลี่ยนผู้กรอก', fit())
        pg.click('[data-hed] >> nth=1'); pg.select_option('#hq1', 'P05'); pg.click('#sv'); pg.wait_for_selector('.hrm >> text=นายห้าวหาญ'); ok(n + 'แก้ห้อง เพิ่มที่ปรึกษาร่วม', True)
        pg.click(nav + ' [data-go=hrec]'); pg.click('[data-hr="ไม่ส่ง"] >> nth=0'); pg.fill('[data-hn]', 'ลืมสมุด'); pg.click('#hall'); ok(n + 'หน้ากรอกไม่ล้นจอ', fit()); pg.click('#hsv'); pg.wait_for_selector('text=บันทึกครบแล้ว'); ok(n + 'กรอกรายสัปดาห์', pg.evaluate("G.S['ส่งโฮมรูม'].d.slice(1).map(r=>r[5]+r[6]).join()") == 'ไม่ส่งลืมสมุด,ส่ง,ส่ง,ส่ง', pg.evaluate("G.S['ส่งโฮมรูม'].d"))
        pg.click('.hwk [data-hw="2"]'); pg.click('[data-hr="ส่งช้า"] >> nth=0'); pg.click('#hsv'); pg.wait_for_selector('text=เลือกผลก่อนบันทึก'); pg.click(nav + ' [data-go=hsum]'); ok(n + 'ร้อยละ = (0+50)/2', '25' in pg.inner_text('.tb tr:nth-child(2) td:nth-child(3)'), pg.inner_text('.tb')); ok(n + 'หน้าสรุปไม่ล้นจอ', fit())
        pg.evaluate('window.print=()=>{window.P=document.querySelector("#paper").innerText}'); pg.click('#hpr'); ok(n + 'พิมพ์รายเดือน', 'ประจำเดือน พฤศจิกายน' in pg.evaluate('P') and 'สัปดาห์ที่ 5' in pg.evaluate('P') and 'ผู้บันทึก' in pg.evaluate('P') and 'ผู้ตรวจ' in pg.evaluate('P')); pg.select_option('#hmm', 'all'); pg.click('#hpr'); ok(n + 'พิมพ์ทั้งภาค', 'ปีการศึกษา 2569' in pg.evaluate('P'))
        pg.click(nav + ' [data-go=hform]'); pg.wait_for_selector('#hff'); pg.fill('#f_x', 'อบรมเรื่องวินัย'); pg.fill('#f_all', '30'); pg.fill('#f_lv', '2'); ok(n + 'คำนวณผู้เข้าโฮมรูม', pg.input_value('#f_in') == '28'); pg.click('#sv'); pg.wait_for_selector('#fe .err'); pg.fill('#f_lvn', 'สามเณรก'); ok(n + 'แบบบันทึกไม่ล้นจอ', fit()); pg.click('#hff #sv'); pg.wait_for_selector('text=บันทึกการแก้ไข'); ok(n + 'ส่งแบบบันทึก (ทดลอง)', pg.evaluate("G.S['บันทึกโฮมรูม'].d[1][14]") == 'ทดลอง')
        pg.click(nav + ' [data-go=hset]'); pg.check('#hon'); pg.click('#hcs'); pg.wait_for_selector(nav + ' [data-go=hsign]', state='attached'); pg.click(nav + ' [data-go=hrec]'); pg.evaluate("document.querySelector('[data-hw=\"3\"]')?.click()"); pg.click('[data-hsd="ส่งตรวจ"]'); pg.wait_for_selector('[data-hsd="ดึงกลับ"]'); ok(n + 'ส่งตรวจแล้วปุ่มกรอกล็อก', pg.is_disabled('[data-hr] >> nth=0') and fit())
        pg.evaluate("localStorage.setItem('nfc_sess','e'.repeat(48))"); pg.click('#rf'); pg.wait_for_selector('#me >> text=พระอธิการจันทร์'); pg.click('#sys button:nth-child(2)'); pg.click('[data-hsg="รับรอง"]'); pg.fill('#hp1', '482913'); pg.fill('#hp2', '482913'); pg.click('#sv'); pg.wait_for_selector('text=รับรองแล้ว >> nth=0'); ok(n + 'ผู้ตรวจตั้ง PIN และรับรอง', pg.evaluate("G.S['รับรอง'].d.map(r=>r[2]).join()").endswith('ส่งตรวจ,รับรอง') and fit()); pg.click('[data-hread] >> nth=0'); pg.wait_for_selector('text=ตรวจจากสมุด'); pg.click('dialog [data-x]')
        pg.evaluate('window.print=()=>{window.P=document.querySelector("#paper").innerText}'); pg.click(nav + ' [data-go=hsum]'); pg.click('#hpr'); ok(n + 'ใบพิมพ์มีผู้รับรองและรหัส', 'รับรองโดย พระอธิการจันทร์' in pg.evaluate('P') and 'ฉบับร่าง' in pg.evaluate('P'), pg.evaluate('P'))
        ok(n + 'ไม่มี error', not err, err); c.close()
    c = b.new_context(viewport={'width': 390, 'height': 800}); pg = c.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e))); pg.add_init_script("localStorage.setItem('nfc_sess','a'.repeat(48));const F=window.fetch;window.addEventListener('DOMContentLoaded',()=>{});"); pg.goto(U); pg.wait_for_selector('.card h2')
    pg.evaluate("(()=>{const f=window.fetch;window.fetch=async(u,o)=>{const r=await(await f(u,o)).json();delete r.hr;delete r.files;if(r.me){delete r.me.hr;delete r.me.boss}return{json:async()=>r}}})()"); pg.click('#rf'); pg.wait_for_timeout(300); pg.click('#sys button:nth-child(2)'); pg.wait_for_timeout(100); ok('เซิร์ฟเวอร์รุ่นเก่า: เวรใช้ได้ โฮมรูมบอกให้รอ', 'รอแอดมินอัปเดต' in pg.inner_text('#app') and not err, err)
    b.close()
sys.exit(1 if bad else 0)
