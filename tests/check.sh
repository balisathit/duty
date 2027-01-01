#!/usr/bin/env bash
# ด่านตรวจก่อน push: bash tests/check.sh
cd "$(dirname "$0")/.." || exit 1; f=0
node tests/test.js 2>/dev/null | grep -v '^✓' && f=1; node tests/test.js >/dev/null 2>&1 && echo "✓ เซิร์ฟเวอร์ $(node tests/test.js 2>/dev/null | grep -c '^✓') ข้อ" || f=1
python3 tests/web.py || f=1
v=$(grep -o "VER = '[^']*'" docs/js/core.js | head -1 | cut -d"'" -f2); [ "$(grep -c "js?v=$v" docs/index.html)" = 3 ] && echo "✓ เลขรุ่นไฟล์ js ตรงกัน" || { echo "✗ ?v= ใน index.html ไม่ตรงกับ VER ใน core.js"; f=1; }
git ls-files -co --exclude-standard | grep -E '\.(xlsx|csv|pdf)$' && { echo "✗ มีไฟล์ข้อมูลจริง"; f=1; }
[ $f = 0 ] && echo "ผ่าน push ได้" || echo "ไม่ผ่าน ห้าม push"; exit $f
