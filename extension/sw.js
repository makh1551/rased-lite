/* راصد الآلي – الجدولة والفحص (Service Worker)
   إعداد وتطوير: عبدالمجيد السيد · 0561955430 */
const OFF = [3, 7, 18];        // الفحوص: بعد 3 ثم 7 ثم 18 دقيقة من بداية الحصة
const PRE_MIN = 10;            // فحص الروابط قبل الحصة بعشر دقائق
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const wdOf = s => { const [a, b, c] = s.split('-').map(Number); const g = new Date(a, b - 1, c).getDay(); return g <= 4 ? g : -1; };
const atTime = (date, t, add) => { const [a, b, c] = date.split('-').map(Number); const [h, m] = t.split(':').map(Number); return new Date(a, b - 1, c, h, m + add, 0).getTime(); };
const mk = (d, p, c) => `${d}|${p}|${c}`;
const getCfg = async () => (await chrome.storage.local.get('cfg')).cfg;
const notify = (id, title, message) => chrome.notifications.create(id, { type: 'basic', iconUrl: 'icon128.png', priority: 2, title, message });

/* حصص اليوم من مدرستي (إن سُحبت): المتزامنة برابط اليوم، وغير المتزامنة لا تُفحص */
const encT = u => String(u || '').trim().replace(/\{/g, '%7b').replace(/\}/g, '%7d').replace(/"/g, '%22').replace(/ /g, '%20');
const dayOf = async date => (await chrome.storage.local.get('mday:' + date))['mday:' + date] || null;
function effRows(cfg, day, d, p) {
  const L = day && Array.isArray(day.lessons) && day.lessons.length ? day.lessons : null;
  return cfg.rows.filter(r => r.d === d && r.p === p).map(r => {
    if (r.l) r = Object.assign({}, r, { l: encT(r.l) });
    if (!L) return r; const x = L.find(l => l.rk === r.p + '|' + r.c); if (!x) return r;
    if (x.k === 'sync') return Object.assign({}, r, { l: x.u || r.l, k: 'sync' });
    if (x.k === 'async') return Object.assign({}, r, { l: '', k: 'async' });
    return Object.assign({}, r, { k: 'unprep' });
  });
}
function plan(cfg, date, day) {
  const d = wdOf(date); if (d < 0 || !cfg) return [];
  const sk = new Set((cfg.auto && cfg.auto.sk) || []); const out = [];
  for (let p = 1; p <= 7; p++) {
    if (sk.has(d + '-' + p)) continue;
    const rows = effRows(cfg, day, d, p); const t = cfg.times[p - 1];
    if (!rows.length || !t) continue;
    out.push({ p, rows, linked: rows.filter(r => r.l), start: atTime(date, t[0], 0), end: atTime(date, t[1], 0) });
  }
  return out;
}

/* ---------- الجدولة ---------- */
async function schedule() {
  const all = await chrome.alarms.getAll();
  await Promise.all(all.filter(a => /^(chk|pre|prem|warep|morn|wkrep|mdp)\|/.test(a.name)).map(a => chrome.alarms.clear(a.name)));
  chrome.alarms.create('tick', { periodInMinutes: 30 });
  chrome.alarms.create('watch', { periodInMinutes: 5 });
  chrome.alarms.create('upd', { periodInMinutes: 360 });
  chrome.alarms.create('mweek', { periodInMinutes: 60 });
  chrome.alarms.create('mday', { periodInMinutes: 10 });
  prune();
  const cfg = await getCfg(); const DAY = await dayOf(ymd(new Date()));
  if (cfg && cfg.auto && cfg.auto.on) {
    const date = ymd(new Date()), now = Date.now();
    for (const P of plan(cfg, date, DAY)) {
      if (!P.linked.length) continue;
      OFF.forEach((o, i) => { const w = P.start + o * 60e3; if (w > now) chrome.alarms.create(`chk|${date}|${P.p}|${i + 1}`, { when: w }); });
      const w = P.start - PRE_MIN * 60e3; if (w > now) chrome.alarms.create(`pre|${date}|${P.p}`, { when: w });
      const wr = P.start - 5 * 60e3; if (cfg.auto.wa && cfg.auto.wa.pre && (cfg.watchT || []).length && wr > now) chrome.alarms.create(`prem|${date}|${P.p}`, { when: wr });
    }
  }
  if (cfg && cfg.auto && cfg.auto.mday) {   // سحب إضافي من مدرستي قبل كل حصة بخمس دقائق
    const date = ymd(new Date());
    for (const P of plan(cfg, date, null)) { const w = P.start - 5 * 60e3; if (w > Date.now()) chrome.alarms.create(`mdp|${date}|${P.p}`, { when: w }); }
  }
  if (cfg && cfg.auto && cfg.auto.wa && cfg.auto.wa.report && cfg.mgrPh) {
    const date = ymd(new Date()); const P = plan(cfg, date);
    if (P.length) { const w = P[P.length - 1].end + 20 * 60e3; if (w > Date.now()) chrome.alarms.create(`warep|${date}`, { when: w }); }
  }
  if (cfg && cfg.auto && cfg.auto.wa && cfg.mgrPh) {
    const date = ymd(new Date()); const P = plan(cfg, date);
    if (P.length && cfg.auto.wa.morn) { const w = P[0].start - 30 * 60e3; if (w > Date.now()) chrome.alarms.create(`morn|${date}`, { when: w }); }
    if (P.length && cfg.auto.wa.week && new Date().getDay() === 4) { const w = P[P.length - 1].end + 30 * 60e3; if (w > Date.now()) chrome.alarms.create(`wkrep|${date}`, { when: w }); }
  }
  watch();
}
chrome.runtime.onInstalled.addListener(() => { schedule(); openApp(); checkUpdate(); });
chrome.runtime.onStartup.addListener(() => { schedule(); checkUpdate(); });
chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && (ch.cfg || ch['mday:' + ymd(new Date())])) schedule(); });
chrome.alarms.onAlarm.addListener(a => {
  if (a.name === 'tick') return schedule();
  if (a.name === 'watch') return watch();
  if (a.name === 'upd') return checkUpdate();
  if (a.name === 'mweek') return madrasatiWeekly();
  if (a.name === 'mday') return madrasatiDay();
  const [kind, date, p, n] = a.name.split('|');
  if (kind === 'mdp') return madrasatiDay(false, true);
  if (kind === 'chk') enqueue({ date, p: +p, n: +n });
  if (kind === 'pre') enqueue({ pre: true, date, p: +p });
  if (kind === 'prem') preRemind(date, +p);
  if (kind === 'morn') enqueue({ wa: true, kind: 'morn', key: 'morn|' + date, date, name: 'المدير' });
  if (kind === 'wkrep') enqueue({ wa: true, kind: 'week', key: 'week|' + date, date, name: 'المدير' });
  if (kind === 'warep') enqueue({ wa: true, kind: 'rep', key: 'rep|' + date, date, name: 'المدير' });
});
chrome.action.onClicked.addListener(() => openApp());
chrome.notifications.onClicked.addListener(() => openApp());
chrome.runtime.onMessage.addListener((m, s, send) => {
  if (!m) return;
  if (m.cmd === 'runNow') { enqueue({ date: m.date, p: +m.p, force: true }); send({ ok: 1 }); }
  if (m.cmd === 'test') { enqueue({ test: true, link: m.link, teacher: m.teacher }); send({ ok: 1 }); }
  if (m.cmd === 'openApp') { openApp(); send({ ok: 1 }); }
  if (m.cmd === 'mpOpen') { openMadrasati(); send({ ok: 1 }); }
  if (m.cmd === 'mdNow') { madrasatiDay(true).then(r => send(r || { ok: 0 })); return true; }
  if (m.cmd === 'waTest') { enqueue({ wa: true, waTest: true, kind: 'test', key: 'test', date: ymd(new Date()), name: 'المدير' }); send({ ok: 1 }); }
});

async function openApp() {
  const url = chrome.runtime.getURL('app.html');
  const tabs = (await chrome.tabs.query({})).filter(t => (t.url || '').startsWith(url));
  if (tabs[0]) { await chrome.tabs.update(tabs[0].id, { active: true }); chrome.windows.update(tabs[0].windowId, { focused: true }); }
  else chrome.tabs.create({ url });
}
async function prune() {
  if (!chrome.storage.local.getKeys) return;
  const keys = await chrome.storage.local.getKeys();
  const lim = ymd(new Date(Date.now() - 45 * 864e5));
  const old = keys.filter(k => (/^(res|img|pre):/.test(k) && k.slice(4, 14) < lim) || (/^(walog|dayrep):/.test(k) && k.split(':')[1].slice(0, 10) < lim));
  if (old.length) chrome.storage.local.remove(old);
}

/* ---------- التحديثات من GitHub ---------- */
const UPD_URL = 'https://rased-lite.wasl.uk/version.json';
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
async function checkUpdate() {
  try {
    const v = await (await fetch(UPD_URL + '?t=' + Date.now(), { cache: 'no-store' })).json();
    const cur = chrome.runtime.getManifest().version;
    if (v && v.version && newer(v.version, cur)) {
      const { upd } = await chrome.storage.local.get('upd');
      await chrome.storage.local.set({ upd: { ...v, current: cur, checked: hm(new Date()) } });
      if (!upd || upd.version !== v.version) notify('upd|' + v.version, `راصد · تحديث جديد ${v.version}`, (v.notes || 'نسخة جديدة متاحة') + ' – افتح راصد للتحديث.');
    } else await chrome.storage.local.remove('upd');
  } catch (e) { }
}

/* ---------- المراقبة: منع النوم + الفحص التعويضي + تنبيه الأعطال ---------- */
async function watch() {
  const cfg = await getCfg(); const date = ymd(new Date()); const now = Date.now();
  const on = !!(cfg && cfg.auto && cfg.auto.on); const P = on ? plan(cfg, date) : [];
  try {
    if (P.length && now >= P[0].start - 15 * 60e3 && now <= P[P.length - 1].end + 25 * 60e3) chrome.power.requestKeepAwake('display');
    else chrome.power.releaseKeepAwake();
  } catch (e) { }
  if (!P.length) return;
  const key = 'res:' + date; const res = (await chrome.storage.local.get(key))[key] || {};
  const { missN = [] } = await chrome.storage.session.get('missN'); let changed = false;
  for (const x of P) {
    if (!x.linked.length || now < x.start + (OFF[0] + 6) * 60e3) continue;
    if (queued.has(date + '|' + x.p)) continue;
    if (x.linked.some(r => res[mk(date, x.p, r.c)])) continue;
    const id = date + '|' + x.p; if (missN.includes(id)) continue;
    missN.push(id); changed = true;
    const inTime = now < x.end;
    notify('miss|' + id, `راصد · الحصة ${x.p} لم تُفحص في موعدها`,
      inTime ? 'بدأ فحص تعويضي الآن. تأكد أن الجهاز لا ينام وأن Teams مسجّل الدخول.' : 'انتهت الحصة دون فحص. تأكد أن الجهاز والمتصفح يعملان وقت الدوام.');
    if (inTime) enqueue({ date, p: x.p, force: true });
  }
  if (changed) await chrome.storage.session.set({ missN });
}

/* ---------- الطابور ---------- */
let chain = Promise.resolve(), busy = 0, ka = null; const queued = new Set();
function enqueue(job) {
  const qk = job.wa ? 'wa|' + job.key : job.test ? 'test' : `${job.date}|${job.p}${job.pre ? '|pre' : ''}`;
  busy++; queued.add(qk); keepAlive();
  chain = chain.then(() => job.wa ? runWA(job) : job.test ? runTest(job) : job.pre ? runPre(job) : runCheck(job))
    .catch(e => console.warn('راصد', e)).finally(() => { busy--; queued.delete(qk); });
}
function keepAlive() {
  if (ka) return;
  ka = setInterval(() => { if (busy <= 0) { clearInterval(ka); ka = null; return; } chrome.runtime.getPlatformInfo(); }, 20000);
}

async function runCheck({ date, p, n, force }) {
  const cfg = await getCfg(); if (!cfg) return;
  if (!force && !(cfg.auto && cfg.auto.on)) return;
  const d = wdOf(date); if (d < 0) return;
  const all = effRows(cfg, await dayOf(date), d, p), rows = all.filter(r => r.l);
  const key = 'res:' + date;
  const na = all.filter(r => r.k === 'async');
  if (na.length) { const res0 = (await chrome.storage.local.get(key))[key] || {}; let ch = false;
    na.forEach(r => { const k = mk(date, p, r.c); if (!res0[k]) { res0[k] = { t: r.t, final: true, st: 'na', why: 'حصة غير متزامنة في مدرستي', at: hm(new Date()), checks: [] }; ch = true; } });
    if (ch) await chrome.storage.local.set({ [key]: res0 }); }
  for (const r of rows) {
    const k = mk(date, p, r.c);
    let res = (await chrome.storage.local.get(key))[key] || {};
    let x = res[k];
    if (x && x.final) continue;
    const nn = force ? ((x && x.checks ? x.checks.length : 0) + 1) : n;
    if (nn > 3 || (x && x.checks.some(c => c.n === nn))) continue;

    const out = await checkOne(r, date, p, nn);

    res = (await chrome.storage.local.get(key))[key] || {};
    x = res[k] || { checks: [] }; x.t = r.t;
    x.checks.push(out);
    if (out.present) { x.final = true; x.st = nn === 1 ? 'ok' : 'late'; x.at = out.at; x.why = ''; }
    else if (nn >= 3) { x.final = true; x.st = out.err ? 'unk' : 'bad'; x.why = out.err || out.note || ''; x.at = out.at; }
    else { x.final = false; x.why = out.err || out.note || ''; x.next = hm(new Date(atTime(date, cfg.times[p - 1][0], OFF[nn]))); }
    res[k] = x;
    await chrome.storage.local.set({ [key]: res, hb: { at: hm(new Date()), date, p, err: out.err || '' } });

    if (!out.present && (nn === 1 || x.final)) {
      const what = x.final ? (x.st === 'bad' ? 'غائب بعد الفحص الأخير' : 'تعذّر التحقق') : (out.err ? 'تعذّر الفحص' : 'غير موجود');
      notify(`${k}|${nn}`, `راصد · الحصة ${p} · ${r.c}`, `الأستاذ/ ${r.t}: ${what} (${out.at})${out.err ? ' – ' + out.err : ''}`);
    }
    if (nn === 1 && !out.present && !out.err && r.ph && cfg.auto.wa && cfg.auto.wa.remind)
      await runWA({ wa: true, kind: 'rem', key: 'rem|' + k, k, date, to: r.ph, name: r.t, text: remindText(cfg, r, p), vars: { name: r.t, period: String(p), class: r.c, time: (cfg.times[p - 1] || [''])[0], school: cfg.school || '' } });
    if (nn === 2 && !out.present && !out.err) {
      const f = (cfg.fols || []).find(x => x.ph && (x.periods || []).includes(p));
      const to = f ? f.ph : cfg.mgrPh, who = f ? f.name : 'المدير';
      notify(`esc|${k}`, `راصد · متابعة الحصة ${p} · ${r.c}`, `الأستاذ/ ${r.t} لم يدخل الحصة حتى ${out.at}`);
      if (to && cfg.auto.wa && cfg.auto.wa.esc)
        await runWA({ wa: true, kind: 'esc', key: 'esc|' + k, k: '', date, to, name: who, vars: { name: r.t, period: String(p), class: r.c, time: out.at, school: cfg.school || '' },
          text: tplText(cfg, 'esc', r, p, out.at) || `تنبيه متابعة – ${cfg.school || ''}\nالأستاذ/ ${r.t} لم يدخل الحصة (${p}) للصف ${r.c} حتى الساعة ${out.at}.` });
    }
  }
}

/* ---------- فحص الروابط قبل الحصة ---------- */
async function runPre({ date, p }) {
  const cfg = await getCfg(); if (!cfg || !(cfg.auto && cfg.auto.on)) return;
  const d = wdOf(date); if (d < 0) return;
  const rows = effRows(cfg, await dayOf(date), d, p).filter(r => r.l);
  const key = 'pre:' + date; let signinWarned = false;
  for (const r of rows) {
    const o = await probe(r);
    const pre = (await chrome.storage.local.get(key))[key] || {};
    pre[mk(date, p, r.c)] = { at: hm(new Date()), bad: o.bad, msg: o.msg };
    await chrome.storage.local.set({ [key]: pre });
    if (o.bad) notify(`pre|${date}|${p}|${r.c}`, `راصد · رابط لا يعمل – الحصة ${p}`, `الأستاذ/ ${r.t} – ${r.c}: ${o.msg}. أرسل له «طلب رابط» من راصد.`);
    if (o.signin && !signinWarned) { signinWarned = true; notify(`signin|${date}|${p}`, 'راصد · Teams غير مسجّل الدخول', 'سجّل الدخول إلى Teams في هذا المتصفح قبل بدء الحصة.'); }
  }
}
async function probe(r) {
  let tab; const o = { bad: false, msg: '' };
  try {
    const win = await ensureWin();
    tab = await chrome.tabs.create({ windowId: win, url: webJoin(r.l), active: true });
    await waitLoad(tab.id, 40000);
    const end = Date.now() + 60000; let ph = 'loading';
    while (Date.now() < end) {
      let s; try { s = await sendMsg(tab.id, { cmd: 'probe' }, 8000); } catch (e) { await sleep(1500); continue; }
      ph = s.phase;
      if (['prejoin', 'notstarted', 'lobby', 'meeting'].includes(ph)) break;
      if (ph === 'error') { o.bad = true; o.msg = s.msg || 'الاجتماع غير موجود أو انتهى'; break; }
      if (ph === 'guest' || ph === 'signin') { o.msg = 'Teams غير مسجّل الدخول'; o.signin = true; break; }
      await sleep(2500);
    }
    if (ph === 'loading' && !o.msg) o.msg = 'لم يكتمل التحقق';
  } catch (e) { o.msg = String(e && e.message || e); }
  finally { if (tab) chrome.tabs.remove(tab.id).catch(() => { }); }
  return o;
}

/* ---------- اختبار الإعداد ---------- */
async function runTest({ link, teacher }) {
  const st = { at: hm(new Date()), done: false, ok: false, steps: [], shot: null };
  const save = () => chrome.storage.local.set({ 'test:last': st });
  const log = (m, ok) => { st.steps.push({ m, ok, at: hm(new Date()) }); return save(); };
  if (!link) { await log('لا يوجد رابط للاختبار. أضف رابطًا أو ارفع الجدول.', false); st.done = true; return save(); }
  await log('فتح الرابط في نافذة الفحص');
  const out = await checkOne({ l: link, t: teacher || '', c: 'اختبار', p: 0 }, ymd(new Date()), 0, 1, { log, noFile: true });
  st.shot = out.shotRaw || null;
  st.ok = !!out.joined && !out.err;
  await log(out.joined ? (out.present ? 'النتيجة: المعلم موجود في الاجتماع' : 'النتيجة: المعلم غير موجود في الاجتماع') : ('النتيجة: ' + (out.err || out.note || 'لم يكتمل الدخول')), st.ok);
  st.done = true; await save();
}

/* ---------- فحص اجتماع واحد ---------- */
function webJoin(l) {
  try {
    const u = new URL(l);
    if (!/(^|\.)teams\.(microsoft|live)\.com$/.test(u.hostname) || u.pathname.startsWith('/v2/')) return l;
    return 'https://teams.microsoft.com/v2/?meetingjoin=true#' + u.pathname + u.search + '&launchAgent=join_launcher&laentry=hero&suppressPrompt=true';
  } catch (e) { return l; }
}
function sendMsg(tabId, msg, ms) {
  return Promise.race([chrome.tabs.sendMessage(tabId, msg), sleep(ms).then(() => { throw new Error('انتهت المهلة'); })]);
}
function waitLoad(tabId, ms) {
  return new Promise(res => {
    const t = setTimeout(done, ms);
    function l(id, info) { if (id === tabId && info.status === 'complete') done(); }
    function done() { clearTimeout(t); chrome.tabs.onUpdated.removeListener(l); res(); }
    chrome.tabs.onUpdated.addListener(l);
  });
}
/* ---------- الإرسال الآلي عبر واتساب ويب ---------- */
function normPhone(p) { let d = String(p || '').replace(/\D/g, ''); if (!d) return ''; if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('05') && d.length === 10) d = '966' + d.slice(1); else if (d.startsWith('5') && d.length === 9) d = '966' + d; return d; }
function fillTpl(t, v) { let s = String(t); const map = { 'الاسم': v.name, 'الحصة': v.period, 'الصف': v.class, 'الوقت': v.time, 'الرابط': v.link, 'المدرسة': v.school };
  s = s.split('\n').filter(l => !(/\{الرابط\}/.test(l) && !v.link)).join('\n'); return s.replace(/\{([^{}]+)\}/g, (m, k) => k in map ? String(map[k] ?? '') : m); }
function tplText(cfg, kind, r, p, time) { return cfg.tpl && cfg.tpl[kind] ? fillTpl(cfg.tpl[kind], { name: r.t, period: p, class: r.c, time: time || (cfg.times[p - 1] || [''])[0], link: r.l || '', school: cfg.school || '' }) : ''; }
function remindText(cfg, r, p) { const own = tplText(cfg, 'rem', r, p); if (own) return own; const tm = (cfg.times[p - 1] || [''])[0];
  return `الأستاذ/ ${r.t}\nالسلام عليكم ورحمة الله وبركاته\nحصتك (${p}) للصف ${r.c} بدأت الساعة ${tm}، نأمل الدخول إلى الحصة الافتراضية الآن.` + (r.l ? `\nرابط الحصة: ${r.l}` : '') + `\nشاكرين تعاونكم\n${cfg.school || ''}`; }
async function fallbackReport(cfg, date) { const res = (await chrome.storage.local.get('res:' + date))['res:' + date] || {};
  const v = Object.values(res).filter(x => x && x.final); const c = s => v.filter(x => x.st === s).length;
  return `📋 تقرير الفحص الآلي – ${cfg.school || ''}\n${date}\n✅ حاضر: ${c('ok')} · ⏱ متأخر: ${c('late')} · ❌ غائب: ${c('bad')}` +
    (c('bad') ? '\n\n❌ الغياب:\n' + Object.entries(res).filter(([k, x]) => x && x.st === 'bad').map(([k, x]) => `• الأستاذ/ ${x.t} – الحصة ${k.split('|')[1]} – ${k.split('|')[2]}`).join('\n') : ''); }
async function ping(tabId, ms) { const end = Date.now() + ms; while (Date.now() < end) { try { const r = await chrome.tabs.sendMessage(tabId, { cmd: 'ping' }); if (r && r.ok) return true; } catch (e) { } await sleep(1000); } return false; }
async function waTabId() {
  const { waTab } = await chrome.storage.session.get('waTab');
  if (waTab) { try { await chrome.tabs.get(waTab); return waTab; } catch (e) { } }
  const win = await ensureWin(); const t = await chrome.tabs.create({ windowId: win, url: 'about:blank', active: false });
  await chrome.storage.session.set({ waTab: t.id }); return t.id;
}
async function waSendNow(phone, text) {
  const id = await waTabId();
  await chrome.tabs.update(id, { url: `https://web.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(text)}` });
  await waitLoad(id, 45000);
  if (!await ping(id, 40000)) return { ok: false, err: 'واتساب ويب لم يفتح' };
  try { return await sendMsg(id, { cmd: 'waSend' }, 80000); } catch (e) { return { ok: false, err: String(e && e.message || e) }; }
}
/* ---------- الإرسال عبر واتساب الرسمي (خادم راصد) ---------- */
const FN = 'https://knrpjgppxdhkdyxcwroe.supabase.co/functions/v1/rased-send';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtucnBqZ3BweGRoa2R5eGN3cm9lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE5OTk4MzMsImV4cCI6MjEwNzU3NTgzM30.T_M5u9G1Ix9nMGCt2Ysm1bmiDzpBppOPsHdJTYVH6Qc';
async function apiSendSW(cfg, kind, to, vars, text, dkey) {
  try {
    const r = await fetch(FN, { method: 'POST', headers: { apikey: ANON, Authorization: 'Bearer ' + ANON, 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: cfg.api.code, key: cfg.api.key, kind, to, vars, text, dkey }) });
    const j = await r.json().catch(() => ({}));
    return j.ok ? { ok: true, ch: j.channel } : { ok: false, err: (j.err || ('HTTP ' + r.status)) + (j.detail ? ' ' + j.detail : '') };
  } catch (e) { return { ok: false, err: 'تعذّر الاتصال بخدمة الإرسال' }; }
}
const apiMode = cfg => !!(cfg.api && cfg.auto && cfg.auto.wa && cfg.auto.wa.via === 'api');
async function runWA(j) {
  const cfg = await getCfg(); if (!cfg) return; const wa = (cfg.auto && cfg.auto.wa) || {};
  const at = () => hm(new Date());
  if (j.waTest) {
    const ph = normPhone(cfg.mgrPh);
    const r = !ph ? { ok: false, err: 'أضف جوال المدير في بيانات المدرسة' } : apiMode(cfg) ? await apiSendSW(cfg, 'test', ph, { school: cfg.school || '' }, `✅ اختبار الإرسال الآلي من راصد\n${cfg.school || ''}`, '')
      : await waSendNow(ph, `✅ اختبار الإرسال الآلي من راصد\n${cfg.school || ''}`);
    await chrome.storage.local.set({ watest: { at: at(), ok: !!r.ok, err: r.err || '' } }); return;
  }
  if (!({ rem: wa.remind, rep: wa.report, esc: wa.esc, pre: wa.pre, morn: wa.morn, week: wa.week, prep: wa.prep })[j.kind]) return;
  const lk = 'walog:' + j.date; const log = (await chrome.storage.local.get(lk))[lk] || {};
  if (log[j.key] && log[j.key].ok) return;
  if (Object.values(log).filter(x => x.ok).length >= (wa.max || 40)) {
    log[j.key] = { ok: false, err: 'بلغ الحد اليومي للرسائل', at: at(), kind: j.kind, name: j.name, k: j.k || '' };
    await chrome.storage.local.set({ [lk]: log }); return;
  }
  let to = j.to, text = j.text, vars = j.vars || {};
  if (j.kind === 'rep') { to = cfg.mgrPh; text = (await chrome.storage.local.get('dayrep:' + j.date))['dayrep:' + j.date] || await fallbackReport(cfg, j.date);
    vars = (await chrome.storage.local.get('dayrepv:' + j.date))['dayrepv:' + j.date] || { school: cfg.school || '', date: j.date, ok: '-', late: '-', bad: '-', pct: '-' }; }
  if (j.kind === 'morn' || j.kind === 'week') { to = cfg.mgrPh; const sk = (j.kind === 'morn' ? 'mornrep:' : 'weekrep:') + j.date; text = (await chrome.storage.local.get(sk))[sk] || ''; vars = { school: cfg.school || '', date: j.date }; }
  const ph = normPhone(to); if (!ph || !text) return;
  const r = apiMode(cfg) ? await apiSendSW(cfg, j.kind, ph, vars, text, j.key + '|' + j.date) : await waSendNow(ph, text);
  const log2 = (await chrome.storage.local.get(lk))[lk] || {};
  log2[j.key] = { ok: !!r.ok, err: r.err || '', at: at(), kind: j.kind, name: j.name, k: j.k || '' };
  await chrome.storage.local.set({ [lk]: log2 });
  if (!r.ok) notify('wa|' + j.key, 'راصد · تعذّر الإرسال الآلي', `${j.name || ''}: ${r.err}`);
  await sleep(apiMode(cfg) ? 400 : 6000);
}

async function ensureWin() {
  const { winId } = await chrome.storage.session.get('winId');
  if (winId) { try { const w = await chrome.windows.get(winId); if (w.state === 'minimized') await chrome.windows.update(winId, { state: 'normal' }); return winId; } catch (e) { } }
  const w = await chrome.windows.create({ url: 'about:blank', width: 1280, height: 820, focused: false, type: 'normal' });
  await chrome.storage.session.set({ winId: w.id });
  return w.id;
}
const PH = {
  loading: 'تحميل الصفحة', launcher: 'صفحة الإطلاق ← المتابعة في المتصفح', prejoin: 'شاشة ما قبل الانضمام ← إيقاف الصوت والكاميرا ثم الانضمام',
  meeting: 'داخل الاجتماع', lobby: 'ردهة الانتظار', notstarted: 'الاجتماع لم يبدأ (لا يوجد أحد)',
  guest: 'Teams يطلب اسم ضيف: غير مسجّل الدخول', signin: 'صفحة تسجيل الدخول: Teams غير مسجّل الدخول', error: 'خطأ في الاجتماع'
};

async function checkOne(r, date, p, n, opt = {}) {
  const log = opt.log || (() => { });
  const out = { n, at: hm(new Date()), present: false, att: null, img: null, err: '', note: '', joined: false };
  let tab, win;
  try {
    win = await ensureWin();
    tab = await chrome.tabs.create({ windowId: win, url: webJoin(r.l), active: true });
    await waitLoad(tab.id, 40000);

    const end = Date.now() + 100000; let ph = '', lobbySince = 0;
    while (Date.now() < end) {
      let s; try { s = await sendMsg(tab.id, { cmd: 'step' }, 8000); } catch (e) { await sleep(1500); continue; }
      if (s.phase !== ph) { ph = s.phase; await log(PH[ph] || ph, ['error', 'guest', 'signin'].includes(ph) ? false : undefined); }
      if (ph === 'meeting') break;
      if (ph === 'guest' || ph === 'signin') { out.err = 'Teams غير مسجّل الدخول في هذا المتصفح'; break; }
      if (ph === 'notstarted') { out.note = 'الاجتماع لم يبدأ (لا يوجد أحد)'; break; }
      if (ph === 'lobby') { lobbySince = lobbySince || Date.now(); if (Date.now() - lobbySince > 25000) { out.err = 'في ردهة الانتظار ولم يُقبل الدخول'; break; } }
      if (ph === 'error') { out.err = s.msg || 'رابط الاجتماع لا يعمل'; break; }
      await sleep(2500);
    }
    if (!ph) await log('صفحة Teams لم تستجب', false);

    let rd = {};
    if (ph === 'meeting') {
      out.joined = true;
      try { rd = await sendMsg(tab.id, { cmd: 'read', teacher: r.t }, 30000); } catch (e) { rd = {}; }
      out.present = !!rd.present; out.att = rd.att ?? null;
      await log(`قراءة المشاركين: ${rd.readable ? 'تمت' : 'تعذّرت'} · المنظِّم ${rd.org ? 'موجود' : 'غير موجود'} · اسم المعلم ${rd.nameHit ? 'ظاهر' : 'غير ظاهر'} · العدد ${out.att ?? '—'}`, !!rd.readable);
      if (!rd.readable) out.err = 'تعذّرت قراءة قائمة المشاركين';
      else if (!out.present) out.note = 'المعلم غير موجود في الاجتماع';
    } else if (!out.err && !out.note) out.err = 'تعذّر الانضمام للاجتماع';

    await sleep(1500);
    const shot = await chrome.tabs.captureVisibleTab(win, { format: 'jpeg', quality: 72 }).catch(() => null);
    await log(shot ? 'التقاط الشاشة: تم' : 'التقاط الشاشة: فشل (لا تصغّر نافذة الفحص)', !!shot);
    if (shot) {
      const img = await stamp(shot, `${date}  ${hm(new Date())}  ·  ${p ? 'الحصة ' + p + '  ·  ' + r.c + '  ·  ' : 'اختبار  ·  '}الأستاذ/ ${r.t || '—'}  ·  فحص ${n}`);
      if (opt.noFile) out.shotRaw = img;
      else {
        const id = `${date}|${p}|${r.c}|${n}`;
        await chrome.storage.local.set({ ['img:' + id]: img });
        out.img = id; out.file = await saveJpg(img, date, p, r, n);
      }
    } else if (!out.err) out.note = (out.note ? out.note + ' · ' : '') + 'لم تُلتقط الشاشة';

    await sendMsg(tab.id, { cmd: 'leave' }, 15000).catch(() => { });
    if (out.joined) await log('المغادرة');
    await sleep(1500);
  } catch (e) { out.err = out.err || String(e && e.message || e); await log('خطأ: ' + out.err, false); }
  finally { if (tab) chrome.tabs.remove(tab.id).catch(() => { }); }
  return out;
}

/* ---------- حفظ اللقطة ملفًا في التنزيلات/راصد ---------- */
const clean = t => String(t).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '');
async function saveJpg(dataUrl, date, p, r, n) {
  const name = `راصد/${date}/الحصة ${p}/${clean(r.c)} – الأستاذ ${clean(r.t)} – فحص ${n} – ${hm(new Date()).replace(':', '-')}.jpg`;
  try { if (chrome.downloads.setUiOptions) await chrome.downloads.setUiOptions({ enabled: false }); } catch (e) { }
  try { await chrome.downloads.download({ url: dataUrl, filename: name, conflictAction: 'uniquify', saveAs: false }); return name; }
  catch (e) { console.warn('حفظ اللقطة', e); return ''; }
  finally { setTimeout(() => { try { chrome.downloads.setUiOptions && chrome.downloads.setUiOptions({ enabled: true }); } catch (e) { } }, 4000); }
}

/* ---------- ختم اللقطة (دون طمس – للتوثيق) ---------- */
async function stamp(dataUrl, text) {
  const bmp = await createImageBitmap(await (await fetch(dataUrl)).blob());
  const W = bmp.width, H = bmp.height, band = Math.max(44, Math.round(H * 0.055));
  const c = new OffscreenCanvas(W, H + band), x = c.getContext('2d');
  x.drawImage(bmp, 0, 0);
  x.fillStyle = '#0d4f57'; x.fillRect(0, H, W, band);
  x.fillStyle = '#ffffff'; x.font = `600 ${Math.round(band * 0.42)}px Tahoma, "Segoe UI", Arial, sans-serif`;
  x.direction = 'rtl'; x.textAlign = 'right'; x.textBaseline = 'middle';
  x.fillText(text, W - 18, H + band / 2);
  x.font = `${Math.round(band * 0.3)}px Tahoma, "Segoe UI", Arial, sans-serif`; x.textAlign = 'left'; x.globalAlpha = .8;
  x.fillText('راصد · عبدالمجيد السيد', 14, H + band / 2);
  const blob = await c.convertToBlob({ type: 'image/jpeg', quality: 0.7 });
  const u8 = new Uint8Array(await blob.arrayBuffer()); let bin = '';
  for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return 'data:image/jpeg;base64,' + btoa(bin);
}

/* ---------- جدول مدرستي: فتح اللوحة، والتحديث الأسبوعي صباح الأحد ---------- */
const MAD = 'https://schools.madrasati.sa/';
async function openMadrasati() {
  await chrome.storage.local.set({ mreq: Date.now() });
  const tabs = await chrome.tabs.query({ url: MAD + '*' });
  if (tabs[0]) { await chrome.tabs.update(tabs[0].id, { active: true }); chrome.windows.update(tabs[0].windowId, { focused: true });
    try { await chrome.tabs.sendMessage(tabs[0].id, { cmd: 'mpOpen' }); await chrome.storage.local.remove('mreq'); } catch (e) {} }
  else chrome.tabs.create({ url: MAD + 'SchoolStructure/ClassRooms' });
}
async function madrasatiWeekly() {
  const cfg = await getCfg(); if (!cfg || !cfg.auto || !cfg.auto.mweekly) return;
  const now = new Date(); if (now.getDay() !== 0 || now.getHours() < 6 || now.getHours() > 13) return;
  const today = ymd(now); const o = await chrome.storage.local.get(['mweekDone', 'mweekAsk']);
  if (o.mweekDone === today) return;
  const tabs = await chrome.tabs.query({ url: MAD + '*' });
  for (const t of tabs) {
    try { const r = await chrome.tabs.sendMessage(t.id, { cmd: 'mpAuto' }); if (r && r.ok) { await chrome.storage.local.set({ mweekDone: today }); return; } } catch (e) {}
  }
  if (o.mweekAsk !== today) { await chrome.storage.local.set({ mweekAsk: today });
    notify('mweek', 'راصد · تحديث الجدول الأسبوعي', 'افتح منصة مدرستي وسجّل الدخول، وسيُحدَّث جدول راصد تلقائيًا خلال ساعة.'); }
}

/* ---------- سحب حصص اليوم من مدرستي تلقائيًا (كل 10 دقائق خلال الدوام + قبل كل حصة بخمس دقائق) ---------- */
const MD_FROM = '06:45', MD_TO = '13:30';
async function madrasatiDay(force, pre) {
  const cfg = await getCfg(); if (!cfg) return { ok: 0, err: 'افتح راصد مرة أولًا' };
  if (!force && !(cfg.auto && cfg.auto.mday)) return;
  const now = new Date(), date = ymd(now), d = wdOf(date);
  if (!force) {
    if (d < 0) return;
    const P = plan(cfg, date, null); if (!P.length) return;
    const from = Math.min(atTime(date, MD_FROM, 0), P[0].start - 75 * 60e3), to = Math.max(atTime(date, MD_TO, 0), P[P.length - 1].end);
    if (now.getTime() < from || now.getTime() > to) return;
    const o = (await chrome.storage.local.get('mdayLast')).mdayLast;
    if (o && o.date === date && !o.err && Date.now() - o.at < (pre ? 2 : 8) * 60e3) return;
  }
  const prev = await dayOf(date);
  let tabs = await chrome.tabs.query({ url: MAD + '*' }), made = false;
  if (!tabs.length) { const t = await chrome.tabs.create({ url: MAD, pinned: true, active: false }); made = true; await waitLoad(t.id, 45000); await sleep(1500); tabs = [await chrome.tabs.get(t.id)]; }
  let r = null;
  for (const t of tabs) { for (let i = 0; i < (made ? 8 : 2); i++) { try { r = await chrome.tabs.sendMessage(t.id, { cmd: 'mdAuto' }); break; } catch (e) { await sleep(1500); } } if (r && r.ok) break; }
  if (!r) r = { ok: 0, err: 'منصة مدرستي لم تفتح أو لم يُسجَّل الدخول' };
  if (!r.ok) {   // تنبيه بعد فشلين متتاليين (مرة لكل سلسلة فشل)
    const f = (await chrome.storage.local.get('mdayFail')).mdayFail || {};
    const n = f.date === date ? (f.n || 0) + 1 : 1, told = f.date === date && f.told;
    await chrome.storage.local.set({ mdayFail: { date, n, told: told || n >= 2 } });
    if (!force && n >= 2 && !told) notify('mday|' + date, 'راصد · جلسة مدرستي منتهية', 'تعذّر سحب حصص اليوم مرتين متتاليتين. سجّل الدخول في منصة مدرستي (حساب القائد أو الوكيل). ' + (r.err || ''));
    return r;
  }
  await chrome.storage.local.set({ mdayFail: { date, n: 0, told: false } });
  await mdayChanges(prev, r.day);
  await prepRemind(cfg, r.day);
  return { ok: 1, sum: r.day.sum };
}
/* تنبيه عند تغيّر نوع حصة أو رابطها بين سحبين، وعند رابط ناقص */
async function mdayChanges(prev, day) {
  if (!day || !Array.isArray(day.lessons)) return;
  const AR = { sync: 'متزامنة', async: 'غير متزامنة', unprep: 'لم تُحضَّر' }, key = x => x.p + '|' + (x.tid || x.t) + '|' + x.c;
  const P = {}; ((prev && prev.lessons) || []).forEach(x => { P[key(x)] = x; });
  const ch = [];
  if (prev && Array.isArray(prev.lessons)) day.lessons.forEach(x => {
    const o = P[key(x)]; if (!o) return;
    if (o.k !== x.k) ch.push(`ح${x.p} · ${x.c} · ${x.t}: ${AR[o.k] || o.k} ← ${AR[x.k] || x.k}${x.k === 'sync' ? (x.u ? ' (الرابط متوفر)' : ' (بلا رابط)') : ''}`);
    else if (x.k === 'sync' && (o.u || '') !== (x.u || '')) ch.push(`ح${x.p} · ${x.c} · ${x.t}: ${x.u ? 'تغيّر رابط الحصة' : 'حُذف رابط الحصة'}`);
  });
  const bad = day.lessons.filter(x => x.bad && !(P[key(x)] || {}).bad).map(x => `ح${x.p} · ${x.c} · ${x.t}: رابط Teams ناقص في مدرستي`);
  const all = ch.concat(bad); if (!all.length) return;
  const log = (await chrome.storage.local.get('mdayLog')).mdayLog || [];
  const at = hm(new Date()); all.forEach(t => log.unshift({ date: day.date, at, t }));
  await chrome.storage.local.set({ mdayLog: log.slice(0, 60) });
  notify('mdch|' + Date.now(), `راصد · تغيّر في حصص اليوم (${all.length})`, all.slice(0, 4).join('\n') + (all.length > 4 ? `\n… و${all.length - 4} أخرى` : ''));
}
/* تذكير المعلم بتحضير حصته في مدرستي قبل موعدها (مرة واحدة يوميًا لكل معلم) */
async function prepRemind(cfg, day) {
  if (!day || !cfg.auto || !cfg.auto.on || !cfg.auto.wa || !cfg.auto.wa.prep) return;
  const now = Date.now(), by = {};
  day.lessons.filter(x => x.k === 'unprep' && x.rk).forEach(x => {
    const tm = (cfg.times[x.p - 1] || [x.start])[0] || x.start; if (!tm) return;
    const st = atTime(day.date, tm, 0); if (st - now < 10 * 60e3 || st - now > 75 * 60e3) return;
    const r = cfg.rows.find(z => z.p + '|' + z.c === x.rk && z.d === wdOf(day.date)) || {}; const t = r.t || x.t;
    const ph = r.ph || (cfg.rows.find(z => z.t === t && z.ph) || {}).ph; if (!ph) return;
    (by[t] = by[t] || { t, ph, L: [] }).L.push({ p: x.p, c: r.c || x.c, tm });
  });
  for (const o of Object.values(by)) {
    o.L.sort((a, b) => a.p - b.p); const per = o.L.map(x => x.p).join('، '), cls = [...new Set(o.L.map(x => x.c))].join('، '), tm = o.L[0].tm;
    const r = { t: o.t, c: cls, l: '' };
    enqueue({ wa: true, kind: 'prep', key: 'prep|' + o.t, k: '', date: day.date, to: o.ph, name: o.t, vars: { name: o.t, period: per, class: cls, time: tm, school: cfg.school || '' },
      text: tplText(cfg, 'prep', r, per, tm) || `الأستاذ/ ${o.t}\nالسلام عليكم ورحمة الله وبركاته\nحصتك (${per}) للصف ${cls} اليوم لم تُحضَّر بعد في منصة مدرستي، نأمل تحضيرها قبل موعدها الساعة ${tm}.\nشاكرين تعاونكم\n${cfg.school || ''}` });
  }
}

/* ---------- تذكير قبل الحصة لمن تكرر تأخره هذا الأسبوع ---------- */
async function preRemind(date, p) {
  const cfg = await getCfg(); if (!cfg || !cfg.auto || !cfg.auto.on || !cfg.auto.wa || !cfg.auto.wa.pre) return;
  const d = wdOf(date); if (d < 0) return; const W = new Set(cfg.watchT || []); const tm = (cfg.times[p - 1] || [''])[0];
  for (const r of cfg.rows.filter(x => x.d === d && x.p === p && x.ph && W.has(x.t)))
    enqueue({ wa: true, kind: 'pre', key: 'pre|' + mk(date, p, r.c), k: '', date, to: r.ph, name: r.t, vars: { name: r.t, period: String(p), class: r.c, time: tm, school: cfg.school || '' },
      text: tplText(cfg, 'pre', r, p, tm) || (`الأستاذ/ ${r.t}\nالسلام عليكم ورحمة الله وبركاته\nتذكير بحصتك (${p}) للصف ${r.c} الساعة ${tm}.` + (r.l ? `\nرابط الحصة: ${r.l}` : '') + `\nشاكرين تعاونكم\n${cfg.school || ''}`) });
}
