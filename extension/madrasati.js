/* راصد الآلي – سحب جداول الفصول من منصة مدرستي (يعمل داخل جلستك المفتوحة)
   يعيد استخدام طريقة «أداة الرصد السريع» في قراءة الفصول وجدول كل فصل.
   لا يقرأ اسم المستخدم ولا كلمة المرور، ولا يحفظ أو يعدّل شيئًا في مدرستي.
   إعداد وتطوير: عبدالمجيد السيد · 0561955430 */
(function () {
  'use strict';
  if (window.__rasedMP) return; window.__rasedMP = true;
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
  const norm = s => String(s || '').replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, ' ').trim();
  const NDAYS = DAYS.map(norm);
  const pad = n => String(n).padStart(2, '0');
  const slash = d => d.getFullYear() + '/' + pad(d.getMonth() + 1) + '/' + pad(d.getDate());
  const weekStart = d => new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay());
  const weekOffset = ws => Math.round((ws - weekStart(new Date())) / (7 * 864e5));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const token = doc => ((doc || document).querySelector('input[name="__RequestVerificationToken"]') || document.querySelector('input[name="__RequestVerificationToken"]') || {}).value || '';
  async function pool(items, n, fn) { let i = 0; const w = async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }; await Promise.all(Array.from({ length: Math.max(1, n) }, w)); }
  const BREAK = /راحه|نشاط|فسحه|صلاه|استراحه/;
  const isBreak = t => { const n = norm(t); return /\((راحه|نشاط)\)/.test(n) || (BREAK.test(n) && n.length < 14); };

  /* ---------- المدرسة والفصول ---------- */
  function detectSchool() {
    const qs = new URLSearchParams(location.search);
    let id = qs.get('schoolId') || qs.get('SchoolId') || (document.getElementById('hSchoolId') || {}).value || (document.querySelector('input[name="SchoolId"]') || {}).value || '';
    if (!id) { try { id = localStorage.getItem('madrasati_hSchoolId') || localStorage.getItem('globalschoolId') || ''; } catch (e) {} }
    if (!id) { for (const a of document.querySelectorAll('a[href*="SchoolId="], a[href*="schoolId="]')) { const m = (a.getAttribute('href') || '').match(/[?&]schoolId=([^&#]+)/i); if (m) { id = decodeURIComponent(m[1]); break; } } }
    const el = document.querySelector('.school-name, .user-school-name, #schoolName, .navbar-brand span');
    let nm = el ? el.textContent.trim() : '';
    if (!nm) { try { nm = localStorage.getItem('school_name_' + id) || localStorage.getItem('madrasati_schoolName') || ''; } catch (e) {} }
    return id ? { id: String(id), name: nm } : null;
  }
  function classesFromDom() {
    const map = new Map();
    document.querySelectorAll('#divSearchClassroomResultId .dga-defualt-card, .dga-defualt-card').forEach(c => {
      if (c.querySelector('.dga-defualt-card')) return;
      const a = c.querySelector('a[href*="ClassRoomSchedule"]') || c.querySelector('a[href*="/TimeStructure/TimeTable/Index/"]') || c.querySelector('a[href*="/SchoolStructure/Classrooms/Students/"]');
      if (!a) return;
      const h = c.querySelector('h4, h5, h6, .card-title, .mb-1, strong'); const raw = h ? h.innerText.trim() : '';
      const name = cleanClass(raw) || raw; const href = a.getAttribute('href') || '';
      const m1 = href.match(/(?:[?&]ClassRoomId=|\/(?:Index|Students|Teachers)\/)([A-Fa-f0-9]{32})(?:[&#/]|$)/i);
      const m2 = href.match(/[?&]classRoomId=(\d+)(?:[&#]|$)/i) || href.match(/\/Classrooms\/(\d+)(?:[&#/]|$)/i);
      const enc = m1 ? m1[1] : '', num = !enc && m2 ? m2[1] : ''; const key = enc || num || name;
      if (key && !map.has(key)) map.set(key, { numericId: num, encId: enc, name: name || 'فصل' });
    });
    return map;
  }
  const cleanClass = s => String(s || '').replace(/المرحلة\s+[^-\n]+[-–]/g, '').replace(/مقررات\s+العام\s+الدراسي\s*[-–]?\s*/g, '').replace(/الصف\s+/g, '').replace(/\s+/g, ' ').trim();
  async function getClassrooms(school) {
    const map = classesFromDom();
    try {
      const r = await fetch('/SchoolManagmentReports/StudentStatistics/GetClassRooms', { method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest' },
        body: new URLSearchParams({ schoolId: school.id, treeId: '2' }).toString() });
      if (r.ok) {
        const list = await r.json();
        if (Array.isArray(list)) list.forEach(x => {
          const name = cleanClass(x.Title || x.Name || ''), id = x.Id ? String(x.Id).trim() : '', enc = x.Id_Enc || '';
          let hit = null;
          map.forEach(c => { if (!hit && ((enc && c.encId && c.encId.toLowerCase() === enc.toLowerCase()) || (name && c.name && (name.includes(c.name) || c.name.includes(name))))) hit = c; });
          if (hit) { if (id) hit.numericId = id; if (enc && !hit.encId) hit.encId = enc; }
          else if (name || id) map.set(enc || id || name, { numericId: id, encId: enc, name: name || 'فصل' });
        });
      }
    } catch (e) { console.warn('[راصد] GetClassRooms', e); }
    return Array.from(map.values());
  }
  async function numericId(school, c) {
    if (c.numericId && /^\d+$/.test(c.numericId)) return c.numericId;
    if (!c.encId) return '';
    try {
      const r = await fetch('/SchoolSchedule/Schedule/ClassRoomSchedule?SchoolId=' + encodeURIComponent(school.id) + '&ClassRoomId=' + encodeURIComponent(c.encId) + '&ClassroomType=1', { credentials: 'include' });
      if (r.ok) {
        const t = await r.text();
        const m = t.match(/id=["']ClassRooms["'][^>]*value=["'](\d+)["']/i) || t.match(/value=["'](\d+)["'][^>]*id=["']ClassRooms["']/i) ||
          t.match(/name=["']ClassRooms["'][^>]*value=["'](\d+)["']/i) || t.match(/<option[^>]*value=["'](\d+)["'][^>]*selected/i) || t.match(/[?&]classRoomId=(\d+)(?:[&#]|$)/i);
        if (m) c.numericId = m[1];
      }
    } catch (e) {}
    return c.numericId || '';
  }

  /* ---------- جدول فصل لأسبوع ---------- */
  function cleanName(s) {
    return String(s || '').replace(/<[^>]+>/g, ' ').replace(/(لم يتم الرصد|تم الرصد|رصد الحضور|عرض الحضور)/g, ' ')
      .replace(/(اسم\s*)?(المعلمه|المعلمة|المعلم|معلم المادة|معلم)\s*[:：-]?/g, ' ').replace(/[0-9٠-٩:/().\-–|]+/g, ' ')
      .replace(/\b(ص|م)\b/g, ' ').replace(/\s+/g, ' ').trim();
  }
  async function getWeek(school, c, ws) {
    const id = await numericId(school, c);
    if (!id) throw new Error('لم يُعرف رقم الفصل');
    const url = '/SchoolSchedule/Schedule/GetClassRoomSchedule?SchoolId=' + encodeURIComponent(school.id) + '&classRoomId=' + encodeURIComponent(id) +
      '&week=' + weekOffset(ws) + '&ScheduleDate=' + encodeURIComponent(slash(ws));
    const h = { Accept: '*/*', 'X-Requested-With': 'XMLHttpRequest' }, tk = token(); if (tk) h.RequestVerificationToken = tk;
    const r = await fetch(url, { method: 'POST', credentials: 'include', headers: h });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const txt = await r.text(); let html = txt;
    try { const j = JSON.parse(txt); html = j.html || (typeof j === 'string' ? j : ''); } catch (e) {}
    if (!html) return [];
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const table = doc.querySelector('table.schedule-table, table'); if (!table) return [];
    const trs = Array.from(table.querySelectorAll('tr'));
    // خريطة الأعمدة من صف العناوين: تُستبعد الراحة والنشاط، والباقي يُرقَّم 1..7
    let colP = null;
    const hdr = trs.find(tr => { const f = tr.querySelector('td, th'); return f && !NDAYS.some(d => norm(f.textContent).includes(d)); });
    if (hdr) { colP = []; let p = 0; Array.from(hdr.querySelectorAll('td, th')).forEach((cell, i) => { if (i === 0) { colP.push(0); return; } colP.push(isBreak(cell.textContent) ? 0 : ++p); }); if (!colP.some(Boolean)) colP = null; }
    const out = [];
    trs.forEach(tr => {
      const cells = Array.from(tr.querySelectorAll('td, th')); if (!cells.length) return;
      const ft = norm(cells[0].textContent); const di = NDAYS.findIndex(d => ft.includes(d)); if (di < 0) return;
      let slot = 0;
      cells.slice(1).forEach((td, j) => {
        const t = (td.textContent || '').replace(/\s+/g, ' ').trim();
        let p;
        if (colP) { p = colP[j + 1]; if (!p) return; if (!t) return; }
        else { if (!t || isBreak(t)) return; p = ++slot; }
        if (isBreak(t)) return;
        const a0 = td.querySelector('a'); let at = a0 ? a0.textContent.trim() : '';
        if (/^(عرض الحضور|رصد الحضور|تم الرصد|لم يتم الرصد|عرض|رصد)$/.test(at)) at = '';
        const title = at || t.replace(/(لم يتم الرصد|تم الرصد|رصد الحضور|عرض الحضور)/g, '').trim();
        let tip = ''; [td, a0, td.querySelector('[title],[data-original-title],[data-bs-original-title],[data-teacher]')].forEach(el => { if (el && !tip) tip = el.getAttribute('data-teacher') || el.getAttribute('title') || el.getAttribute('data-original-title') || el.getAttribute('data-bs-original-title') || ''; });
        const info = t.replace(/(لم يتم الرصد|تم الرصد|رصد الحضور|عرض الحضور)/g, '').replace(title, '').trim();
        const hrefEl = td.querySelector('a[href*="/AttendStudents/IndexDirector"]') || td.querySelector('a[href*="/AttendStudents/View"]') || a0;
        const href = hrefEl ? hrefEl.getAttribute('href') || '' : '';
        const g = k => { const m = href.match(new RegExp(k + '=([^&]+)', 'i')); return m ? decodeURIComponent(m[1]) : ''; };
        let tname = cleanName(tip); if (!/[؀-ۿ]{2,}\s+[؀-ۿ]{2,}/.test(tname)) tname = '';
        if (!tname) { const ci = cleanName(info); if (/[؀-ۿ]{2,}\s+[؀-ۿ]{2,}/.test(ci) && ci.split(' ').length <= 6) tname = ci; }
        out.push({ d: di, p, c: c.name, s: title.slice(0, 90), t: tname, tid: g('teacherId'), idSchedule: g('IdSchedule'), dateAttend: g('dateAttend'), lec: g('lectureClassId'), href, raw: t.slice(0, 160), tip: tip.slice(0, 160) });
      });
    });
    return out;
  }

  /* ---------- إكمال اسم المعلم من صفحة الحصة (قراءة فقط) ---------- */
  function findTeacher(doc) {
    const inp = doc.querySelector('input[name*="TeacherName" i], input[id*="TeacherName" i]'); if (inp && inp.value.trim()) return inp.value.trim();
    const sel = doc.querySelector('select[name*="Teacher" i] option:checked'); if (sel && /[؀-ۿ]/.test(sel.textContent)) return sel.textContent.trim();
    let best = '';
    doc.querySelectorAll('label,th,td,span,b,strong,dt,p,div,li,h4,h5,h6').forEach(el => {
      if (best || el.children.length > 3) return;
      const t = (el.textContent || '').replace(/\s+/g, ' ').trim(); if (t.length > 70) return;
      const m = t.match(/^(?:اسم\s*)?(?:المعلم|معلم المادة|المعلمة)\s*[:：\-]\s*([؀-ۿ][؀-ۿ\s.]{3,})$/); if (m) { best = m[1].trim(); return; }
      if (/^(?:اسم\s*)?(?:المعلم|معلم المادة)\s*[:：]?$/.test(t)) { const nx = el.nextElementSibling, v = nx ? (nx.value || nx.textContent || '').replace(/\s+/g, ' ').trim() : ''; if (v && v.length < 60 && /[؀-ۿ]/.test(v)) best = v; }
    });
    return best;
  }
  async function teacherFromLesson(school, x) {
    let href = x.href && x.href.includes('/AttendStudents/') ? x.href : '';
    if (!href && x.idSchedule) href = '/SchoolSchedule/AttendStudents/IndexDirector/' + encodeURIComponent(school.id) + '?IdSchedule=' + encodeURIComponent(x.idSchedule) +
      '&dateAttend=' + encodeURIComponent(x.dateAttend || '') + '&teacherId=' + encodeURIComponent(x.tid || '') + '&lectureClassId=' + encodeURIComponent(x.lec || '');
    if (!href) return '';
    try { const r = await fetch(href, { credentials: 'include', headers: { Accept: 'text/html' } }); if (!r.ok) return ''; return findTeacher(new DOMParser().parseFromString(await r.text(), 'text/html')); } catch (e) { return ''; }
  }
  async function fillTeachers(school, rows, onp) {
    const byId = {};
    rows.forEach(r => { if (r.tid && r.t && !byId[r.tid]) byId[r.tid] = r.t; });
    const need = {}; rows.forEach(r => { if (!r.t && r.tid && !byId[r.tid] && !need[r.tid]) need[r.tid] = r; });
    const list = Object.values(need); let k = 0;
    await pool(list, 3, async x => { const n = await teacherFromLesson(school, x); if (n) byId[x.tid] = n; onp && onp(++k, list.length); });
    // إن بقي بلا اسم: نجرّب حصة أخرى للمعلم نفسه مرة واحدة
    const again = {}; rows.forEach(r => { if (!r.t && r.tid && !byId[r.tid] && r !== need[r.tid] && !again[r.tid]) again[r.tid] = r; });
    await pool(Object.values(again), 3, async x => { const n = await teacherFromLesson(school, x); if (n) byId[x.tid] = n; });
    rows.forEach(r => { if (!r.t && r.tid && byId[r.tid]) r.t = byId[r.tid]; });
  }

  /* ---------- السحب الكامل ---------- */
  async function pull(opts) {
    const school = detectSchool(); if (!school) throw new Error('لم أتعرّف على المدرسة. افتح صفحة «الفصول» في مدرستي بعد اختيار المدرسة.');
    let classes = await getClassrooms(school); if (!classes.length) throw new Error('لم أجد فصولًا. افتح صفحة «الهيكل المدرسي ← الفصول» ثم أعد المحاولة.');
    if (opts.sample) classes = classes.slice(0, 1);
    const ws = weekStart(new Date()), nx = new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + 7);
    const rows = [], errs = []; let done = 0;
    await pool(classes, 4, async c => {
      try {
        let w = await getWeek(school, c, ws);
        const have = new Set(w.map(x => x.d));
        if (have.size < 5) { try { const w2 = await getWeek(school, c, nx); w = w.concat(w2.filter(x => !have.has(x.d))); } catch (e) {} }
        rows.push(...w);
      } catch (e) { errs.push(c.name + ': ' + e.message); }
      opts.onp && opts.onp('class', ++done, classes.length);
    });
    await fillTeachers(school, rows, (a, b) => opts.onp && opts.onp('teach', a, b));
    const seen = new Set(), clean = [];
    rows.sort((a, b) => a.c.localeCompare(b.c, 'ar', { numeric: true }) || a.d - b.d || a.p - b.p).forEach(r => { const k = r.d + '|' + r.p + '|' + r.c; if (seen.has(k) || !(r.p >= 1 && r.p <= 7)) return; seen.add(k); clean.push(r); });
    return { school, classes: classes.length, rows: clean, errs };
  }

  /* ---------- حصص المعلمين من «متابعة تحضير الحصص» (GetCal) ----------
     لكل معلم: الحصة ووقتها والصف والمادة والعنوان ونوعها (متزامنة/غير متزامنة/لم تُحضَّر) ورابط Teams.
     تحتاج صلاحية قائد أو وكيل في المدرسة. قراءة فقط. */
  const ymdL = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const LSK = 'rasedEnc:';
  async function getHTML(u) { const r = await fetch(u, { credentials: 'include', headers: { Accept: 'text/html' } }); if (!r.ok) throw new Error('HTTP ' + r.status); if (/\/Account\/Login|login\.madrasati/i.test(r.url)) throw new Error('انتهت جلسة مدرستي، سجّل الدخول ثم أعد المحاولة'); return r.text(); }
  const encIn = html => { const m = String(html).match(/\/SchoolManagment\/Teachers\?SchoolId=([^"'&#\s]+)/i); return m ? decodeURIComponent(m[1]) : ''; };
  async function teachersEnc() {
    let e = encIn(document.documentElement.innerHTML); if (e) return e;
    const sc = detectSchool(); try { e = localStorage.getItem(LSK + (sc ? sc.id : '')) || ''; } catch (x) {} if (e) return e;
    for (const u of ['/', '/Dashboards/Schools']) { try { e = encIn(await getHTML(u)); if (e) break; } catch (x) {} }
    if (!e && sc) e = sc.id;
    try { if (e && sc) localStorage.setItem(LSK + sc.id, e); } catch (x) {}
    return e;
  }
  async function getTeachers() {
    const enc = await teachersEnc(); if (!enc) throw new Error('لم أجد صفحة المعلمين. افتح الصفحة الرئيسية للمدرسة في مدرستي ثم أعد المحاولة.');
    const map = new Map();
    for (let pg = 1; pg <= 15; pg++) {
      const html = await getHTML('/SchoolManagment/Teachers?SchoolId=' + encodeURIComponent(enc) + '&Page=' + pg);
      const doc = new DOMParser().parseFromString(html, 'text/html'); let added = 0;
      doc.querySelectorAll('a[href*="/Lessons/TimeTable/"]').forEach(a => {
        const m = (a.getAttribute('href') || '').match(/\/Lessons\/TimeTable\/([^/?#"']+)/i); if (!m || map.has(m[1])) return;
        const row = a.closest('tr, .dga-defualt-card, .card, li');
        const name = bestName(row ? (row.matches('tr') ? [...row.children].map(c => c.textContent) : (row.innerText || row.textContent || '').split(/\n/)) : [a.textContent]) || cleanName(a.textContent);
        map.set(m[1], { id: m[1], name }); added++;
      });
      if (!added) break;
    }
    if (!map.size) throw new Error('لم أجد معلمين بجداول. تأكد أن حسابك قائد أو وكيل في هذه المدرسة.');
    return [...map.values()];
  }
  async function calCtx(tid) {
    const html = await getHTML('/SchoolManagment/Lessons/TimeTable/' + encodeURIComponent(tid));
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const sid = (doc.querySelector('#_hndSchoolId, input[name="_hndSchoolId"]') || {}).value || (html.match(/_hndSchoolId["'][^>]*value=["']([^"']+)/i) || [])[1] || '';
    if (!sid) throw new Error('لم أتعرّف على رقم المدرسة في صفحة جدول المعلم');
    return { sid, tk: token(doc) || token() };
  }
  const toHM = v => {
    if (v == null || v === '') return '';
    const s = String(v); const dm = s.match(/\/Date\((\d+)/); if (dm) { const d = new Date(+dm[1]); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
    const m = toAr(s).match(/(\d{1,2}):(\d{2})/); if (!m) return ''; let h = +m[1]; if (/م|PM/i.test(s) && h < 12) h += 12; if (/ص|AM/i.test(s) && h === 12) h = 0; return pad(h) + ':' + m[2];
  };
  // قاعدة السحب المعتمدة (30 نوفمبر): Status≠2 ← لم تُحضَّر · LessonType=1 ← متزامنة · LessonType=2 ← غير متزامنة
  const kindOf = x => +x.Status !== 2 ? 'unprep' : +x.LessonType === 1 ? 'sync' : +x.LessonType === 2 ? 'async' : (+x.ClassType === 3 || x.AllowVCR === true) ? 'sync' : 'async';
  // ترميز رابط Teams ({ } " والمسافات) ورفض الناقص
  const encT = u => String(u || '').trim().replace(/\{/g, '%7b').replace(/\}/g, '%7d').replace(/"/g, '%22').replace(/ /g, '%20');
  const okT = u => /^https:\/\/teams\.(microsoft|live)\.com\/(meet\/\d{6,}\?p=\w+|l\/meetup-join\/19%3a.+%40thread\.(v2|skype)\/\d+(\?context=%7b.*%7d)?$)/i.test(u);
  async function getCal(ctx, tid, date) {
    const body = new URLSearchParams({ Date: ymdL(date), index: String(date.getDay()), SchoolId: ctx.sid, TechearId: tid });
    const h = { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/json, text/javascript, */*' };
    if (ctx.tk) { h.RequestVerificationToken = ctx.tk; body.append('__RequestVerificationToken', ctx.tk); }
    const r = await fetch('/SchoolManagment/Lessons/GetCal', { method: 'POST', credentials: 'include', headers: h, body: body.toString() });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json(); const T = (j && (j.TimeTable || (j.data && j.data.TimeTable) || (j.Data && j.Data.TimeTable))) || (Array.isArray(j) ? j : []);
    return (T || []).filter(x => x && x.SlotNumber).map(x => {
      const k = kindOf(x), u = encT(x.PresenterUrl);
      return { p: +x.SlotNumber, start: toHM(x.StartTime || x.stime), end: toHM(x.EndTime), c: cleanClass(x.ClassRoomName || ''), s: String(x.SubjectName || '').trim(),
        title: k === 'unprep' ? null : (String(x.Title || '').trim() || null), k, u: k === 'sync' && okT(u) ? u : '', bad: k === 'sync' && !!u && !okT(u) ? 1 : 0, ms: +x.Status, school: x.SchoolName || '' };
    });
  }
  async function readCfg() { try { return (await chrome.storage.local.get('cfg')).cfg || null; } catch (e) { return null; } }
  const ckey = s => norm(s).replace(/الصف/g, ' ').split(' ').filter(Boolean).map(w => w.replace(/^ال/, '')).join(' ');
  const tkey = s => norm(s).split(' ').filter(w => w.length > 1).slice(0, 2).join(' ');
  // ربط كل حصة بصفّها في جدول راصد: الحصة + الصف، أو الحصة + المعلم
  function matchRows(lessons, rows, d) {
    const R = (rows || []).filter(r => r.d === d), byC = {}, byT = {};
    R.forEach(r => { byC[r.p + '|' + ckey(r.c)] = r; byT[r.p + '|' + tkey(r.t)] = r; });
    lessons.forEach(x => { const r = byC[x.p + '|' + ckey(x.c)] || byT[x.p + '|' + tkey(x.t)]; x.rk = r ? r.p + '|' + r.c : ''; });
    return lessons;
  }
  async function pullDay(opts) {
    opts = opts || {}; const date = opts.date ? new Date(opts.date + 'T12:00:00') : new Date(); const d = date.getDay();
    const sc = detectSchool() || { id: '', name: '' };
    if (d > 4) return { v: 2, date: ymdL(date), at: Date.now(), weekend: true, school: sc.name, lessons: [], sum: { total: 0, sync: 0, async: 0, unprep: 0 }, errs: [] };
    const T = await getTeachers(); const ctx = await calCtx(T[0].id);
    const lessons = [], errs = []; let done = 0, school = sc.name;
    await pool(T, 4, async t => {
      try { (await getCal(ctx, t.id, date)).forEach(x => { if (x.school && !school) school = x.school; lessons.push(Object.assign(x, { t: t.name, tid: t.id })); }); }
      catch (e) { errs.push((t.name || 'معلم') + ': ' + e.message); }
      opts.onp && opts.onp('day', ++done, T.length);
    });
    lessons.sort((a, b) => a.p - b.p || a.c.localeCompare(b.c, 'ar', { numeric: true }));
    const cfg = await readCfg(); matchRows(lessons, cfg && cfg.rows, d);
    const sum = { total: lessons.length, sync: 0, async: 0, unprep: 0 }; lessons.forEach(x => sum[x.k]++);
    return { v: 2, date: ymdL(date), at: Date.now(), school, teachers: T.length, lessons, sum, unmatched: lessons.filter(x => !x.rk).length, errs };
  }
  async function saveDay(day) { await chrome.storage.local.set({ ['mday:' + day.date]: day, mdayLast: { date: day.date, at: day.at, sum: day.sum, err: '' } }); }
  // الجدول الأسبوعي من حصص المعلمين: أدق من قراءة جداول الفصول لأن اسم المعلم يأتي مباشرة
  async function pullWeekCal(opts) {
    const T = await getTeachers(); const ctx = await calCtx(T[0].id);
    let ws = weekStart(new Date()); if (new Date().getDay() > 4) ws = new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + 7);
    const jobs = []; T.forEach(t => [0, 1, 2, 3, 4].forEach(i => jobs.push({ t, d: i, date: new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + i) })));
    const rows = [], errs = new Set(); let done = 0;
    await pool(jobs, 5, async j => {
      try { (await getCal(ctx, j.t.id, j.date)).forEach(x => rows.push({ d: j.d, p: x.p, c: x.c, s: x.s, t: j.t.name, tid: j.t.id, start: x.start, end: x.end, l: x.u || '' })); }
      catch (e) { errs.add((j.t.name || 'معلم') + ': ' + e.message); }
      opts.onp && opts.onp('cal', ++done, jobs.length);
    });
    const seen = new Set(), clean = [];
    rows.sort((a, b) => a.c.localeCompare(b.c, 'ar', { numeric: true }) || a.d - b.d || a.p - b.p).forEach(r => { const k = r.d + '|' + r.p + '|' + r.c; if (seen.has(k) || !(r.p >= 1 && r.p <= 8) || !r.c) return; seen.add(k); clean.push(r); });
    // أوقات الحصص الأكثر تكرارًا لكل رقم حصة
    const tm = {}; rows.forEach(r => { if (!r.start) return; const o = tm[r.p] || (tm[r.p] = {}); const k = r.start + '-' + (r.end || ''); o[k] = (o[k] || 0) + 1; });
    const times = {}; Object.keys(tm).forEach(p => { const best = Object.entries(tm[p]).sort((a, b) => b[1] - a[1])[0][0].split('-'); times[p] = best; });
    return { school: detectSchool() || { name: '' }, classes: new Set(clean.map(r => r.c)).size, rows: clean, errs: [...errs], times, via: 'cal' };
  }

  /* ---------- اللوحة ---------- */
  let box = null, last = null;
  const CSS = `#rasedMP{position:fixed;z-index:2147483646;bottom:18px;left:18px;width:min(440px,calc(100vw - 36px));max-height:calc(100vh - 36px);overflow:auto;direction:rtl;text-align:right;
    font:14px/1.6 "IBM Plex Sans Arabic",Tahoma,"Segoe UI",sans-serif;color:#10272b;background:#fff;border-radius:18px;box-shadow:0 20px 60px rgba(0,0,0,.28)}
    #rasedMP .hd{background:radial-gradient(120% 140% at 100% 0%,#1b8a8f 0%,#0d4f57 55%,#083a40 100%);color:#fff;padding:14px 16px;display:flex;align-items:center;gap:10px}
    #rasedMP .hd b{font-size:16px;flex:1}#rasedMP .mk{width:30px;height:30px;border-radius:9px;background:#fff;display:grid;place-items:center}
    #rasedMP .x{background:none;border:0;color:#fff;font-size:20px;cursor:pointer}
    #rasedMP .bd{padding:14px 16px;display:grid;gap:10px}#rasedMP .mu{color:#5f7376;font-size:13px}
    #rasedMP button.b{font:inherit;font-weight:600;border:1px solid #d5e2e2;background:#fff;color:#0d4f57;border-radius:10px;padding:8px 14px;cursor:pointer}
    #rasedMP button.p{background:#0d4f57;border-color:#0d4f57;color:#fff}#rasedMP button:disabled{opacity:.5;cursor:default}
    #rasedMP .row{display:flex;gap:8px;flex-wrap:wrap}#rasedMP .bar{height:6px;border-radius:9px;background:#e7eeee;overflow:hidden}#rasedMP .bar i{display:block;height:100%;background:#1b8a8f;width:0}
    #rasedMP table{border-collapse:collapse;width:100%;font-size:12.5px}#rasedMP td,#rasedMP th{border-bottom:1px solid #e7eeee;padding:4px 6px;text-align:right}
    #rasedMP .st{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#rasedMP .st div{background:#f1f8f7;border-radius:10px;padding:8px;text-align:center}#rasedMP .st b{display:block;font-size:20px;color:#0d4f57}
    #rasedMP .warn{background:#fdf0d8;color:#a65508;border-radius:10px;padding:8px 10px;font-size:13px}#rasedMP .ok{background:#e3f3e8;color:#15803d;border-radius:10px;padding:8px 10px;font-weight:600}
    #rasedMP pre{white-space:pre-wrap;font-size:11.5px;background:#f2f5f5;border-radius:8px;padding:8px;max-height:160px;overflow:auto;direction:rtl}`;
  function open() {
    if (box) { box.style.display = ''; return; }
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    box = document.createElement('div'); box.id = 'rasedMP'; document.body.appendChild(box); draw();
  }
  function draw(inner) {
    const sc = detectSchool();
    box.innerHTML = `<div class="hd"><span class="mk"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0d4f57" stroke-width="2.6" stroke-linecap="round" ><path d="M7.5 9.75A6.75 6.75 0 0 1 14.25 16.5" stroke="#1b8a8f"/><path d="M7.5 4.5A12 12 0 0 1 19.5 16.5"/><circle cx="7.5" cy="16.5" r="2.4" fill="#1b8a8f" stroke="none"/></svg></span><b>راصد · السحب من مدرستي</b><button class="x" id="mpX" title="إغلاق">×</button></div>
      <div class="bd">${inner || `<b>📅 حصص اليوم وروابط Teams</b>
        <div class="mu">يقرأ «متابعة تحضير الحصص» لكل معلم: المتزامنة برابطها، وغير المتزامنة، وما لم يُحضَّر بعد. يحتاج حساب قائد أو وكيل.</div>
        <div class="row"><button class="b p" id="mpD">سحب حصص اليوم</button></div>
        <hr style="border:0;border-top:1px solid #e7eeee;margin:4px 0">
        <b>🗓️ الجدول الأسبوعي</b>
        <div class="mu">${sc ? 'المدرسة محددة ✓' : '⚠️ اختر المدرسة أولًا.'} يقرأ راصد حصص كل معلم لهذا الأسبوع (الحصة، الصف، المادة، الوقت)، وإن لم تتوفر الصلاحية يقرأ جداول الفصول. لا يغيّر شيئًا في مدرستي.</div>
        <div class="row"><button class="b p" id="mpA">سحب الجدول الأسبوعي</button><button class="b" id="mpS">فحص عينة (فصل واحد)</button></div>
        <hr style="border:0;border-top:1px solid #e7eeee;margin:4px 0">
        <b>📱 أرقام جوالات المعلمين</b>
        <div class="mu">افتح «الإدارة المدرسية ← المعلمون» (أو أي صفحة فيها قائمة المعلمين)، ثم اضغط الزر. إن كانت القائمة على عدة صفحات فانتقل للتالية واضغط مرة أخرى، فيجمعها راصد معًا.</div>
        <div class="row"><button class="b p" id="mpPh">سحب الأرقام من هذه الصفحة</button>${PH.size ? `<button class="b" id="mpPhSend">إرسال ${PH.size} رقم إلى راصد</button>` : ''}</div>`}</div>`;
    box.querySelector('#mpX').onclick = () => { box.style.display = 'none'; chrome.storage.local.remove('mpUntil'); };
    const s = box.querySelector('#mpS'), a = box.querySelector('#mpA');
    if (s) s.onclick = () => run(true); if (a) a.onclick = () => run(false);
    const dd = box.querySelector('#mpD'); if (dd) dd.onclick = runDay;
    const ph = box.querySelector('#mpPh'); if (ph) ph.onclick = runPhones;
    const ps = box.querySelector('#mpPhSend'); if (ps) ps.onclick = sendPhones;
  }
  function prog(kind, a, b) {
    const L = box.querySelector('#mpL'), I = box.querySelector('#mpI'); if (!L) return;
    L.textContent = kind === 'class' ? `قراءة الفصول: ${a} من ${b}` : kind === 'day' ? `قراءة حصص المعلمين: ${a} من ${b}` : kind === 'cal' ? `قراءة أسبوع المعلمين: ${a} من ${b}` : `إكمال أسماء المعلمين: ${a} من ${b}`; I.style.width = Math.round(a / Math.max(1, b) * 100) + '%';
  }
  async function run(sample) {
    last = null; draw(`<div id="mpL" class="mu">جارٍ التحضير…</div><div class="bar"><i id="mpI"></i></div>`);
    try {
      if (!sample) { try { last = await pullWeekCal({ onp: prog }); if (!last.rows.length) throw new Error('لا حصص'); } catch (e) { console.warn('[راصد] حصص المعلمين', e); last = null; } }
      if (!last || sample) last = await pull({ sample, onp: prog });
      last.sample = sample; preview();
    }
    catch (e) { draw(`<div class="warn">${esc(e.message || e)}</div><div class="row"><button class="b" id="mpS">فحص عينة</button><button class="b p" id="mpA">إعادة المحاولة</button></div>`); }
  }
  function preview() {
    const R = last.rows, T = new Set(R.filter(r => r.t).map(r => r.t)), noT = R.filter(r => !r.t);
    const days = [0, 1, 2, 3, 4].map(d => R.filter(r => r.d === d).length);
    let h = `<div class="st"><div><b>${last.classes}</b>فصل</div><div><b>${R.length}</b>حصة</div><div><b>${T.size}</b>معلم</div></div>
      <div class="mu">${DAYS.map((d, i) => `${d} ${days[i]}`).join(' · ')}</div>`;
    if (noT.length) h += `<div class="warn">${noT.length} حصة لم يُعرف معلمها، ولن تُرسل. يمكنك إكمالها لاحقًا من ملف الخطة الأسبوعية.</div>`;
    if (last.errs.length) h += `<div class="warn">تعذّر قراءة: ${esc(last.errs.slice(0, 4).join(' · '))}${last.errs.length > 4 ? ' …' : ''}</div>`;
    h += `<table><tr><th>الفصل</th><th>اليوم</th><th>الحصة</th><th>المعلم</th><th>المادة</th></tr>${R.slice(0, last.sample ? 40 : 10).map(r => `<tr><td>${esc(r.c)}</td><td>${DAYS[r.d]}</td><td>${r.p}</td><td>${esc(r.t || '—')}</td><td>${esc(r.s)}</td></tr>`).join('')}</table>`;
    if (last.sample) {
      const ex = R.find(r => !r.t) || R[0];
      if (ex) h += `<details><summary class="mu" style="cursor:pointer">ما قرأه راصد من خانة واحدة (للتحقق)</summary><pre>${esc('النص: ' + ex.raw + '\nالتلميح: ' + (ex.tip || '—') + '\nمعرّف المعلم: ' + (ex.tid ? 'موجود' : 'غير موجود'))}</pre></details>`;
      h += `<div class="row"><button class="b p" id="mpA">الأسماء صحيحة، اسحب كل الفصول</button><button class="b" id="mpB">رجوع</button></div>`;
    } else {
      h += `<div class="row"><button class="b p" id="mpSend" ${R.some(r => r.t) ? '' : 'disabled'}>إرسال إلى راصد</button><button class="b" id="mpB">رجوع</button></div>`;
    }
    draw(h);
    const a = box.querySelector('#mpA'); if (a) a.onclick = () => run(false);
    box.querySelector('#mpB').onclick = () => draw();
    const sd = box.querySelector('#mpSend'); if (sd) sd.onclick = () => send(false);
  }
  const KL = { sync: 'متزامنة', async: 'غير متزامنة', unprep: 'لم تُحضَّر' };
  async function runDay() {
    draw(`<div id="mpL" class="mu">قراءة قائمة المعلمين…</div><div class="bar"><i id="mpI"></i></div>`);
    try {
      const day = await pullDay({ onp: prog }); await saveDay(day);
      const S_ = day.sum, un = day.lessons.filter(x => x.k === 'unprep');
      let h = `<div class="ok">✓ حُفظت حصص اليوم في راصد، ويستخدمها الفحص الآلي مباشرة.</div>
        <div class="st"><div><b>${S_.sync}</b>متزامنة</div><div><b>${S_.async}</b>غير متزامنة</div><div><b>${S_.unprep}</b>لم تُحضَّر</div></div>
        <div class="mu">${day.teachers} معلم · ${S_.total} حصة${day.unmatched ? ` · ${day.unmatched} حصة لا تقابل جدول راصد (حدّث الجدول الأسبوعي)` : ''}</div>`;
      if (day.errs.length) h += `<div class="warn">تعذّر قراءة: ${esc(day.errs.slice(0, 3).join(' · '))}${day.errs.length > 3 ? ' …' : ''}</div>`;
      if (un.length) h += `<b>لم تُحضَّر بعد</b><table><tr><th>الحصة</th><th>الصف</th><th>المعلم</th></tr>${un.slice(0, 15).map(x => `<tr><td>${x.p}</td><td>${esc(x.c)}</td><td>${esc(x.t)}</td></tr>`).join('')}</table>`;
      h += `<div class="row"><button class="b p" id="mpGo">فتح راصد</button><button class="b" id="mpD">سحب مرة أخرى</button><button class="b" id="mpB">رجوع</button></div>`;
      draw(h); box.querySelector('#mpGo').onclick = () => chrome.runtime.sendMessage({ cmd: 'openApp' });
      box.querySelector('#mpD').onclick = runDay; box.querySelector('#mpB').onclick = () => draw();
    } catch (e) { draw(`<div class="warn">${esc(e.message || e)}</div><div class="row"><button class="b p" id="mpD">إعادة المحاولة</button><button class="b" id="mpB">رجوع</button></div>`); box.querySelector('#mpD').onclick = runDay; box.querySelector('#mpB').onclick = () => draw(); }
  }

  /* ---------- أرقام المعلمين من صفحة المعلمين (قراءة فقط) ---------- */
  const PH = new Map();   // phone -> name (يتجمع عبر الصفحات خلال الجلسة)
  try { JSON.parse(sessionStorage.getItem('rasedPH') || '[]').forEach(x => PH.set(x.ph, x.name)); } catch (e) {}
  const keepPH = () => { try { sessionStorage.setItem('rasedPH', JSON.stringify([...PH].map(([ph, name]) => ({ ph, name })))); } catch (e) {} };
  const toAr = s => String(s || '').replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x));
  function phOf(s) { const d = toAr(s).replace(/[\s\-().]/g, ''); const m = d.match(/(?:\+?966|00966|0)?5\d{8}/); return m ? '05' + m[0].slice(-8) : ''; }
  const JOB = /^(معلم|معلمه|وكيل|مدير|موجه|مرشد|رائد|محضر|اداري|اخصائي|المرحله|الصف|التخصص|المسمي|رقم|السجل|الهويه|البريد|الجوال)/;
  function bestName(parts) {
    let best = '';
    parts.forEach(t => { t = String(t || '').replace(/\s+/g, ' ').trim(); if (!t || /[0-9٠-٩@]/.test(t)) return; const w = t.split(' ');
      if (w.length < 2 || w.length > 7 || !/^[\u0600-\u06FF\s.]+$/.test(t) || JOB.test(norm(t))) return; if (t.length > best.length) best = t; });
    return best;
  }
  async function expandTable() {
    let ch = false;
    document.querySelectorAll('select[name$="_length"], .dataTables_length select, select[aria-controls]').forEach(sel => {
      const opts = [...sel.options].map(o => +o.value); const mx = opts.includes(-1) ? -1 : Math.max(...opts.filter(n => !isNaN(n)));
      if (isFinite(mx) && +sel.value !== mx) { sel.value = String(mx); sel.dispatchEvent(new Event('change', { bubbles: true })); ch = true; } });
    if (ch) await new Promise(r => setTimeout(r, 1800));
  }
  function scanPage() {
    let n = 0;
    const units = document.querySelectorAll('tbody tr, .dga-defualt-card, .card, li');
    units.forEach(u => {
      if (u.closest('#rasedMP') || u.querySelector('tbody tr, .dga-defualt-card')) return;
      const parts = u.matches('tr') ? [...u.children].map(c => c.textContent) : (u.innerText || u.textContent).split(/\n/);
      const cands = parts.concat([...u.querySelectorAll('input')].map(i => i.value));
      let ph = ''; for (const c of cands) { const dg = toAr(c).replace(/\D/g, ''); if (dg.length >= 9 && dg.length <= 14) { ph = phOf(c); if (ph) break; } }
      if (!ph) return;
      const name = bestName(parts); if (!name) return;
      if (!PH.has(ph)) n++; PH.set(ph, name);
    });
    return n;
  }
  function detailLinks() {
    const out = new Map();
    document.querySelectorAll('tbody tr a[href], .dga-defualt-card a[href], .card a[href]').forEach(a => {
      const h = a.getAttribute('href') || ''; if (!h || h.startsWith('#') || /^javascript:/i.test(h) || /logout|delete|remove|حذف/i.test(h)) return;
      if (!/teacher|employee|staff|user|member|detail|profile|show|view|edit|info/i.test(h)) return;
      const u = new URL(h, location.href); if (u.origin !== location.origin) return;
      const row = a.closest('tr, .dga-defualt-card, .card'); const nm = bestName(row ? (row.matches('tr') ? [...row.children].map(c => c.textContent) : (row.innerText || '').split(/\n/)) : [a.textContent]);
      if (!out.has(u.href)) out.set(u.href, nm);
    });
    return [...out];
  }
  function fromDetail(doc, fallbackName) {
    let ph = '';
    doc.querySelectorAll('label, th, dt, span, b, strong, td, div').forEach(el => {
      if (ph || el.children.length > 3) return; const t = norm(el.textContent || ''); if (t.length > 30 || !/جوال|هاتف|موبايل|الجوال/.test(t)) return;
      const nx = el.nextElementSibling; const inp = el.parentElement && el.parentElement.querySelector('input');
      ph = phOf((nx && (nx.value || nx.textContent)) || '') || phOf(inp ? inp.value : '') || phOf(el.textContent);
    });
    if (!ph) ph = phOf([...doc.querySelectorAll('input')].map(i => i.value).join(' ') + ' ' + (doc.body ? doc.body.textContent : ''));
    let name = fallbackName || '';
    if (!name) { const ni = doc.querySelector('input[name*="FullName" i], input[name*="Name" i]'); name = bestName([ni ? ni.value : '', ...[...doc.querySelectorAll('h1,h2,h3,h4,h5')].map(h => h.textContent)]); }
    return { ph, name };
  }
  async function runPhones() {
    draw(`<div id="mpL" class="mu">قراءة الصفحة…</div><div class="bar"><i id="mpI"></i></div>`);
    try {
      await expandTable();
      let added = scanPage(), viaLinks = 0;
      if (!added) {
        const links = detailLinks();
        let k = 0;
        await pool(links, 4, async ([u, nm]) => {
          try { const r = await fetch(u, { credentials: 'include', headers: { Accept: 'text/html' } }); if (r.ok) { const x = fromDetail(new DOMParser().parseFromString(await r.text(), 'text/html'), nm); if (x.ph && x.name) { if (!PH.has(x.ph)) { added++; viaLinks++; } PH.set(x.ph, x.name); } } } catch (e) {}
          const L = box.querySelector('#mpL'), I = box.querySelector('#mpI'); if (L) { L.textContent = `فتح صفحات المعلمين: ${++k} من ${links.length}`; I.style.width = Math.round(k / links.length * 100) + '%'; }
        });
      }
      keepPH();
      const list = [...PH].map(([ph, name]) => ({ name, ph }));
      draw(`<div class="${added ? 'ok' : 'warn'}">${added ? `✓ أُضيف ${added} رقم من هذه الصفحة${viaLinks ? ' (من صفحات المعلمين)' : ''}. المجموع: ${PH.size}.` : 'لم أجد أرقام جوال في هذه الصفحة. افتح قائمة المعلمين أو صفحة بيانات معلم، أو انتقل للصفحة التالية.'}</div>
        ${list.length ? `<table><tr><th>الاسم</th><th>الجوال</th></tr>${list.slice(-8).map(x => `<tr><td>${esc(x.name)}</td><td dir="ltr">${esc(x.ph.slice(0, 3))}•••${esc(x.ph.slice(-3))}</td></tr>`).join('')}</table>` : ''}
        <div class="row"><button class="b" id="mpPh">سحب من هذه الصفحة مرة أخرى</button>${PH.size ? `<button class="b p" id="mpPhSend">إرسال ${PH.size} رقم إلى راصد</button>` : ''}<button class="b" id="mpB">رجوع</button></div>`);
      box.querySelector('#mpB').onclick = () => draw();
    } catch (e) { draw(`<div class="warn">${esc(e.message || e)}</div><div class="row"><button class="b" id="mpPh">إعادة المحاولة</button></div>`); }
  }
  async function sendPhones() {
    const list = [...PH].map(([ph, name]) => ({ name, ph }));
    await chrome.storage.local.set({ mphones: { at: Date.now(), list } });
    PH.clear(); keepPH();
    draw(`<div class="ok">✓ أُرسل ${list.length} رقم إلى راصد.</div><div class="mu">يعتمدها راصد تلقائيًا لكل معلم تطابق اسمه، ويعرض عليك فقط ما لم يتطابق.</div><div class="row"><button class="b p" id="mpGo">فتح راصد</button></div>`);
    box.querySelector('#mpGo').onclick = () => chrome.runtime.sendMessage({ cmd: 'openApp' });
  }

  async function send(auto) {
    const rows = last.rows.filter(r => r.t).map(r => ({ d: r.d, p: r.p, c: r.c, t: r.t, s: r.s, ph: '', l: r.l || '' }));
    await chrome.storage.local.set({ mpull: { at: Date.now(), auto: !!auto, via: last.via || 'class', times: last.times || null, school: last.school.name || '', classes: last.classes, skipped: last.rows.length - rows.length, rows } });
    if (!auto) { draw(`<div class="ok">✓ أُرسل الجدول إلى راصد: ${rows.length} حصة.</div><div class="mu">ارجع إلى صفحة راصد، وستجد الجدول محدّثًا مع بقاء الجوالات والروابط المحفوظة.</div><div class="row"><button class="b p" id="mpGo">فتح راصد</button></div>`);
      box.querySelector('#mpGo').onclick = () => chrome.runtime.sendMessage({ cmd: 'openApp' }); }
  }

  // الطلب من راصد (خلال 30 دقيقة) يفتح اللوحة تلقائيًا
  // الطلب من راصد يُبقي اللوحة ظاهرة أثناء التنقل في مدرستي لمدة ساعة أو حتى إغلاقها
  chrome.storage.local.get(['mreq', 'mpUntil']).then(o => {
    if (o.mreq && Date.now() - o.mreq < 30 * 60e3) { chrome.storage.local.set({ mpUntil: Date.now() + 60 * 60e3 }); chrome.storage.local.remove('mreq'); open(); }
    else if (o.mpUntil && o.mpUntil > Date.now()) open(); });
  chrome.runtime.onMessage.addListener((m, s, reply) => {
    if (!m) return;
    if (m.cmd === 'mpOpen') { chrome.storage.local.set({ mpUntil: Date.now() + 60 * 60e3 }); open(); reply({ ok: 1 }); }
    if (m.cmd === 'mdAuto') { (async () => { try { const day = await pullDay({}); await saveDay(day); reply({ ok: 1, day }); } catch (e) { const err = String(e.message || e); try { await chrome.storage.local.set({ mdayLast: { date: ymdL(new Date()), at: Date.now(), err } }); } catch (x) {} reply({ ok: 0, err }); } })(); return true; }
    if (m.cmd === 'mpAuto') { (async () => { try { try { last = await pullWeekCal({}); if (!last.rows.length) throw 0; } catch (e) { last = await pull({}); } await send(true); reply({ ok: 1, n: last.rows.length }); } catch (e) { reply({ ok: 0, err: String(e.message || e) }); } })(); return true; }
  });
})();
