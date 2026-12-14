// Raya Loop admin panel — rayaloop.wasl.uk/admin
// Edits the site files on GitHub (makh1551/rased-lite, branch rayaloop-site) and stores form requests in KV.
const OWNER = 'makh1551', REPO = 'rased-lite', BRANCH = 'rayaloop-site';
const UI_REF = 'rayaloop-admin', UI_PATH = 'admin/app.html';
const PAGES = { 'index.html': 'الصفحة الرئيسية (عربي)', 'en.html': 'الصفحة الإنجليزية' };
const CONTACT_FILES = ['index.html', 'en.html', 'assets/js/request.js'];
const LEAD_ORIGINS = ['https://rayaloop.com', 'https://www.rayaloop.com', 'https://rayaloop.wasl.uk'];
const SESSION_HOURS = 12;

const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (buf) => { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const utf8b64 = (str) => b64(enc.encode(str));
const fromb64utf8 = (s) => dec.decode(unb64(s.replace(/\s/g, '')));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const SEC = {
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'Cache-Control': 'no-store',
};
const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...SEC, ...extra } });
const fail = (msg, status = 400) => json({ ok: false, error: msg }, status);

// ---------- crypto ----------
async function hmacKey(secret) { return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']); }
async function sign(secret, data) { return b64(await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(data))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); }
async function pbkdf2(password, saltB64, iter = 100000) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(saltB64), iterations: iter }, key, 256));
}
function safeEq(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
async function aesKey(env) { return crypto.subtle.importKey('raw', unb64(env.ENC_KEY), 'AES-GCM', false, ['encrypt', 'decrypt']); }
async function encrypt(env, text) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(env), enc.encode(text)); return b64(iv) + '.' + b64(ct); }
async function decrypt(env, blob) { const [iv, ct] = blob.split('.'); return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, await aesKey(env), unb64(ct))); }

// ---------- sessions ----------
async function authVer(env) { return (await env.KV.get('authver')) || '1'; }
async function makeSession(env) {
  const exp = Date.now() + SESSION_HOURS * 3600e3, ver = await authVer(env);
  const nonce = b64(crypto.getRandomValues(new Uint8Array(9))).replace(/[+/=]/g, 'x');
  const body = `${exp}.${ver}.${nonce}`;
  return `${body}.${await sign(env.SESSION_KEY, body)}`;
}
async function checkSession(req, env) {
  const m = (req.headers.get('Cookie') || '').match(/(?:^|;\s*)rl_s=([^;]+)/);
  if (!m) return false;
  const parts = m[1].split('.'); if (parts.length !== 4) return false;
  const body = parts.slice(0, 3).join('.');
  if (!safeEq(await sign(env.SESSION_KEY, body), parts[3])) return false;
  if (Number(parts[0]) < Date.now()) return false;
  return parts[1] === (await authVer(env));
}
const cookie = (v, maxAge) => `rl_s=${v}; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

async function throttle(env, key, limit, ttl) {
  const k = 'rl:' + key, n = Number((await env.KV.get(k)) || 0);
  if (n >= limit) return false;
  await env.KV.put(k, String(n + 1), { expirationTtl: ttl });
  return true;
}

// ---------- GitHub ----------
async function ghToken(env) { const blob = await env.KV.get('gh'); return blob ? decrypt(env, blob) : null; }
async function gh(env, path, opts = {}, token) {
  token = token || (await ghToken(env));
  if (!token) throw Object.assign(new Error('لم يتم ربط حساب GitHub بعد. افتح «الإعدادات» وأضف مفتاح الربط.'), { status: 428 });
  const r = await fetch(`${env.GH_API || 'https://api.github.com'}${path}`, {
    method: opts.method || 'GET',
    headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'rayaloop-admin', Accept: opts.accept || 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (opts.raw) return r;
  const data = r.status === 204 ? null : await r.json().catch(() => null);
  if (!r.ok) {
    const msg = r.status === 401 ? 'مفتاح GitHub غير صالح أو انتهت صلاحيته. حدّثه من «الإعدادات».' : r.status === 403 || r.status === 404 ? 'مفتاح GitHub لا يملك صلاحية الكتابة على مستودع الموقع.' : `GitHub: ${data?.message || r.status}`;
    throw Object.assign(new Error(msg), { status: r.status === 409 ? 409 : 502 });
  }
  return data;
}
const R = `/repos/${OWNER}/${REPO}`;
async function getFile(env, path, ref = BRANCH) {
  const d = await gh(env, `${R}/contents/${path}?ref=${encodeURIComponent(ref)}`);
  return { sha: d.sha, text: fromb64utf8(d.content) };
}
async function headSha(env) { return (await gh(env, `${R}/git/ref/heads/${BRANCH}`)).object.sha; }
// files: [{path, text} | {path, b64}]
async function commitFiles(env, files, message) {
  const head = await headSha(env);
  const base = await gh(env, `${R}/git/commits/${head}`);
  const tree = [];
  for (const f of files) {
    const blob = await gh(env, `${R}/git/blobs`, { method: 'POST', body: f.b64 != null ? { content: f.b64, encoding: 'base64' } : { content: utf8b64(f.text), encoding: 'base64' } });
    tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
  }
  const t = await gh(env, `${R}/git/trees`, { method: 'POST', body: { base_tree: base.tree.sha, tree } });
  const c = await gh(env, `${R}/git/commits`, { method: 'POST', body: { message: message + '\n\n(من لوحة تحكم رايا لوب)', tree: t.sha, parents: [head] } });
  await gh(env, `${R}/git/refs/heads/${BRANCH}`, { method: 'PATCH', body: { sha: c.sha, force: false } });
  return c.sha;
}

// ---------- HTML ----------
const BAD_HTML = /<\s*\/?\s*(script|iframe|object|embed|style|link|meta|form|input|textarea|base)\b|\son[a-z]+\s*=|javascript:|data:text/i;
function rewritePage(text, edits, meta) {
  let n = 0;
  const byId = new Map(edits.map((e) => [Number(e.i), e]));
  const used = new Set();
  let rw = new HTMLRewriter().on('*', {
    element(el) {
      const i = n++, e = byId.get(i);
      if (!e) return;
      used.add(i);
      if (e.html != null) el.setInnerContent(e.html, { html: true });
      if (e.src != null && el.tagName === 'img') el.setAttribute('src', e.src);
      if (e.alt != null && el.tagName === 'img') el.setAttribute('alt', e.alt);
    },
  });
  if (meta) {
    if (meta.title != null) rw = rw.on('title', { element(el) { el.setInnerContent(esc(meta.title)); } });
    const setMeta = (sel, v) => { if (v != null) rw = rw.on(sel, { element(el) { el.setAttribute('content', v); } }); };
    setMeta('meta[name="description"]', meta.description);
    setMeta('meta[property="og:title"]', meta.title);
    setMeta('meta[property="og:description"]', meta.description);
    setMeta('meta[name="twitter:title"]', meta.title);
    setMeta('meta[name="twitter:description"]', meta.description);
  }
  return { res: rw.transform(new Response(text, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })), used };
}

function previewPage(text, page, fileSha, head) {
  let n = 0;
  return new HTMLRewriter()
    .on('*', { element(el) { el.setAttribute('data-rl', String(n++)); } })
    .on('script', { element(el) { el.remove(); } })
    .on('head', {
      element(el) {
        el.prepend(`<base href="/admin/site/${head}/"><meta name="rl-page" content="${esc(page)}"><meta name="rl-file-sha" content="${fileSha}"><meta name="rl-head" content="${head}">`, { html: true });
        el.append('<style>.reveal,.pre{opacity:1!important;transform:none!important}html{scroll-behavior:auto!important}</style>', { html: true });
      },
    })
    .transform(new Response(text, { headers: { 'Content-Type': 'text/html; charset=utf-8', ...SEC, 'X-Frame-Options': 'SAMEORIGIN' } }));
}

// ---------- contacts ----------
function phoneForms(local) { // 05XXXXXXXX -> all formats used on the site
  const d = local.replace(/\D/g, '').replace(/^966/, '').replace(/^0/, '');
  return { spaced: `+966 ${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}`, intl: `966${d}`, local: `0${d}` };
}
function countAll(text, s) { return s ? text.split(s).length - 1 : 0; }
async function readContacts(env) {
  const files = {};
  for (const p of CONTACT_FILES) files[p] = (await getFile(env, p)).text;
  const tel = files['index.html'].match(/tel:\+966(5\d{8})/);
  const mail = files['index.html'].match(/mailto:([^"?]+@[^"?]+)/);
  const phone = tel ? '0' + tel[1] : '';
  const email = mail ? mail[1] : '';
  return { files, phone, email };
}

// ---------- leads ----------
function cors(req) {
  const o = req.headers.get('Origin');
  return LEAD_ORIGINS.includes(o) ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' } : {};
}
const clip = (v, n) => String(v ?? '').trim().slice(0, n);


// ---------- Telegram alerts (via watsabi's queue: tg_out:* keys are sent within a minute) ----------
const RIYADH = new Intl.DateTimeFormat('ar-SA-u-nu-latn-ca-gregory', { timeZone: 'Asia/Riyadh', dateStyle: 'medium', timeStyle: 'short' });
function device(req) {
  const ua = req.headers.get('User-Agent') || '';
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'جهاز غير معروف';
  const br = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'متصفح آخر';
  return `${br} على ${os}`;
}
function who(req) {
  const cf = req.cf || {};
  const place = [cf.city, cf.country].filter(Boolean).join('، ');
  return `الوقت: ${RIYADH.format(new Date())}\nالجهاز: ${device(req)}\nالموقع التقريبي: ${place || 'غير معروف'}\nIP: ${req.headers.get('CF-Connecting-IP') || '-'}`;
}
function alert(env, ctx, req, title, body) {
  if (!env.WA) return;
  const text = `${title}\n${body ? body + '\n' : ''}\n${who(req)}\n\nلوحة التحكم:\nhttps://rayaloop.wasl.uk/admin`;
  const key = `tg_out:rayaloop:${Date.now()}:${crypto.randomUUID().slice(0, 6)}`;
  ctx.waitUntil(env.WA.put(key, text.slice(0, 3900)).catch(() => {}));
}

// ---------- router ----------
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const p = url.pathname.replace(/\/+$/, '') || '/';
    try {
      // public: lead capture from the site form
      if (p === '/admin/api/lead') {
        if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
        if (req.method !== 'POST') return fail('method', 405);
        const h = cors(req);
        const ip = req.headers.get('CF-Connecting-IP') || '0';
        let d = {};
        try { d = JSON.parse(await req.text()); } catch { return json({ ok: false }, 400, h); }
        if (d.hp) return json({ ok: true }, 200, h);
        if (!(await throttle(env, 'lead:' + ip, 20, 3600))) return json({ ok: false }, 429, h);
        const lead = {
          type: d.type === 'contact' ? 'contact' : 'service', org: clip(d.org, 200), name: clip(d.name, 120), phone: clip(d.phone, 30), email: clip(d.email, 160),
          service: clip(d.service, 200), message: clip(d.message, 4000), lang: d.lang === 'en' ? 'en' : 'ar', page: clip(d.page, 300),
          at: new Date().toISOString(), country: req.cf?.country || '', status: 'new', note: '',
        };
        if (!lead.name || (!lead.phone && !lead.email)) return json({ ok: false }, 400, h);
        const key = `lead:${String(9e15 - Date.now()).padStart(16, '0')}:${crypto.randomUUID().slice(0, 8)}`;
        await env.KV.put(key, JSON.stringify(lead));
        alert(env, ctx, req, lead.type === 'contact' ? '📩 رسالة جديدة من موقع رايا لوب' : '📩 طلب خدمة جديد من موقع رايا لوب', [`الاسم: ${lead.name}`, lead.org && `الجهة: ${lead.org}`, lead.service && `الخدمة: ${lead.service}`, lead.phone && `الجوال: ${lead.phone}`, lead.email && `البريد: ${lead.email}`, lead.message && `الرسالة: ${lead.message.slice(0, 600)}`].filter(Boolean).join('\n'));
        return json({ ok: true }, 200, h);
      }

      // public: site asset proxy for the editor preview (sha- or branch-pinned)
      const am = p.match(/^\/admin\/site\/([A-Za-z0-9._-]{1,64})\/((?:assets|og|img)\/[A-Za-z0-9._\-\/]+)$/);
      if (am && req.method === 'GET') {
        const r = await fetch(`${env.RAW_BASE || 'https://raw.githubusercontent.com'}/${OWNER}/${REPO}/${am[1]}/${am[2]}`, { cf: { cacheTtl: /^[0-9a-f]{40}$/.test(am[1]) ? 86400 : 300, cacheEverything: true } });
        if (!r.ok) return new Response('Not found', { status: 404 });
        const ext = am[2].split('.').pop().toLowerCase();
        const types = { css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', ico: 'image/x-icon', gif: 'image/gif' };
        return new Response(r.body, { headers: { 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': 'public, max-age=300', 'X-Content-Type-Options': 'nosniff' } });
      }

      // app shell (login + panel). Same page whether logged in or not; API decides.
      if (p === '/admin' && req.method === 'GET') {
        const cache = caches.default, ck = new Request('https://rayaloop-admin.cache/app');
        let r = url.searchParams.has('fresh') ? null : await cache.match(ck);
        if (!r) {
          const src = await fetch(`${env.RAW_BASE || 'https://raw.githubusercontent.com'}/${OWNER}/${REPO}/${UI_REF}/${UI_PATH}?t=${Date.now()}`);
          if (!src.ok) return new Response('تعذّر تحميل اللوحة', { status: 502 });
          r = new Response(await src.text(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'max-age=60' } });
          ctx.waitUntil(cache.put(ck, r.clone()));
        }
        return new Response(r.body, { headers: { 'Content-Type': 'text/html; charset=utf-8', ...SEC, 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "frame-ancestors 'none'" } });
      }

      // ---- everything below needs a valid session; writes need the X-RL header (blocks cross-site posts)
      if (req.method !== 'GET' && req.headers.get('X-RL') !== '1') return fail('bad request', 400);

      if (p === '/admin/api/login' && req.method === 'POST') {
        const ip = req.headers.get('CF-Connecting-IP') || '0';
        if (!(await throttle(env, 'login:' + ip, 8, 900))) { if (!(await env.KV.get('rl:lockalert:' + ip))) { await env.KV.put('rl:lockalert:' + ip, '1', { expirationTtl: 900 }); alert(env, ctx, req, '🚫 إيقاف مؤقت لمحاولات الدخول', 'تجاوز هذا الجهاز 8 محاولات خاطئة، وأُوقف ربع ساعة.'); } return fail('محاولات كثيرة. حاول بعد ربع ساعة.', 429); }
        const { password } = await req.json().catch(() => ({}));
        const auth = JSON.parse((await env.KV.get('auth')) || 'null');
        if (!auth || !password || !safeEq(await pbkdf2(String(password), auth.salt, auth.iter), auth.hash)) { alert(env, ctx, req, '⚠️ محاولة دخول فاشلة إلى لوحة تحكم رايا لوب', 'كلمة مرور خاطئة.'); return fail('كلمة المرور غير صحيحة.', 401); }
        alert(env, ctx, req, '🔐 تم تسجيل دخول إلى لوحة تحكم رايا لوب', '');
        await env.KV.delete('rl:login:' + ip);
        return json({ ok: true }, 200, { 'Set-Cookie': cookie(await makeSession(env), SESSION_HOURS * 3600) });
      }
      if (p === '/admin/api/logout') return json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) });

      if (!(await checkSession(req, env))) return fail('auth', 401);

      if (p === '/admin/api/status') {
        const out = { ok: true, pages: PAGES, gh: { ok: false } };
        const blob = await env.KV.get('gh');
        if (blob) {
          try {
            const token = await decrypt(env, blob);
            const r = await gh(env, `${R}`, { raw: true }, token);
            const repo = await r.json().catch(() => ({}));
            out.gh = { ok: r.ok && !!repo.permissions?.push, expires: r.headers.get('github-authentication-token-expiration') || null, status: r.status };
            if (out.gh.ok) {
              const c = await gh(env, `${R}/commits?sha=${BRANCH}&per_page=1`);
              out.last = c[0] ? { sha: c[0].sha, msg: c[0].commit.message.split('\n')[0], date: c[0].commit.committer.date } : null;
            }
          } catch (e) { out.gh = { ok: false, error: e.message }; }
        }
        const list = await env.KV.list({ prefix: 'lead:', limit: 1000 });
        out.leads = { total: list.keys.length };
        return json(out);
      }

      if (p === '/admin/preview' && req.method === 'GET') {
        const page = url.searchParams.get('page') || 'index.html';
        if (!PAGES[page]) return new Response('page', { status: 400 });
        const [f, head] = await Promise.all([getFile(env, page), headSha(env)]);
        return previewPage(f.text, page, f.sha, head);
      }

      if (p === '/admin/api/page' && req.method === 'POST') {
        const body = await req.json();
        const page = body.page;
        if (!PAGES[page]) return fail('صفحة غير معروفة');
        const edits = Array.isArray(body.edits) ? body.edits.slice(0, 500) : [];
        for (const e of edits) {
          if (e.html != null && (typeof e.html !== 'string' || e.html.length > 20000 || BAD_HTML.test(e.html))) return fail('يحتوي أحد النصوص على عناصر غير مسموحة.');
          if (e.alt != null) e.alt = clip(e.alt, 300);
        }
        let meta = null;
        if (body.meta) meta = { title: body.meta.title != null ? clip(body.meta.title, 200) : null, description: body.meta.description != null ? clip(body.meta.description, 400) : null };
        const files = [];
        const uploads = Array.isArray(body.uploads) ? body.uploads.slice(0, 10) : [];
        for (const u of uploads) {
          const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(u.data || '');
          if (!m) return fail('صيغة الصورة غير مدعومة (PNG أو JPG أو WEBP).');
          if (m[2].length > 2.8e6) return fail('حجم الصورة أكبر من 2 ميجابايت.');
          const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
          const path = `assets/img/uploads/${Date.now()}-${files.length}.${ext}`;
          files.push({ path, b64: m[2] });
          const e = edits.find((x) => Number(x.i) === Number(u.i));
          if (e) e.src = path; else edits.push({ i: Number(u.i), src: path });
        }
        if (!edits.length && !meta) return fail('لا توجد تعديلات للحفظ.');
        const cur = await getFile(env, page);
        if (body.fileSha && body.fileSha !== cur.sha && !body.force) return fail('تغيّرت الصفحة منذ فتحها (ربما من جهاز آخر). أعد تحميل المحرر ثم أعد تعديلك.', 409);
        const { res, used } = rewritePage(cur.text, edits, meta);
        const text = await res.text();
        if (edits.some((e) => !used.has(Number(e.i)))) return fail('تعذّر مطابقة بعض العناصر. أعد تحميل المحرر.', 409);
        if (text === cur.text && !files.length) return json({ ok: true, unchanged: true });
        files.push({ path: page, text });
        const n = edits.length + (meta ? 1 : 0);
        const sha = await commitFiles(env, files, `تحديث ${PAGES[page]}: ${n} ${n === 1 ? 'تعديل' : 'تعديلات'}`);
        alert(env, ctx, req, '✏️ نُشر تعديل على موقع رايا لوب', `الصفحة: ${PAGES[page]}\nعدد التعديلات: ${n}${uploads.length ? `\nصور جديدة: ${uploads.length}` : ''}${meta && meta.title != null ? `\nالعنوان الجديد: ${meta.title}` : ''}\nالتفاصيل:\nhttps://github.com/${OWNER}/${REPO}/commit/${sha}`);
        return json({ ok: true, sha });
      }

      if (p === '/admin/api/contacts' && req.method === 'GET') {
        const { files, phone, email } = await readContacts(env);
        const f = phone ? phoneForms(phone) : null;
        const counts = {};
        for (const [k, t] of Object.entries(files)) counts[k] = (f ? countAll(t, f.local) + countAll(t, f.intl) + countAll(t, f.spaced) : 0) + countAll(t, email);
        return json({ ok: true, phone, email, counts });
      }
      if (p === '/admin/api/contacts' && req.method === 'POST') {
        const body = await req.json();
        const { files, phone, email } = await readContacts(env);
        const pairs = [];
        if (body.phone) {
          if (!/^05\d{8}$/.test(body.phone)) return fail('أدخل رقم الجوال بصيغة 05XXXXXXXX.');
          if (body.phone !== phone) { const a = phoneForms(phone), b = phoneForms(body.phone); pairs.push([a.spaced, b.spaced], [a.intl, b.intl], [a.local, b.local]); }
        }
        if (body.email) {
          if (!/^[^\s@"<>]+@[^\s@"<>]+\.[a-z]{2,}$/i.test(body.email)) return fail('البريد الإلكتروني غير صحيح.');
          if (body.email !== email) pairs.push([email, body.email]);
        }
        if (!pairs.length) return json({ ok: true, unchanged: true });
        const out = [];
        for (const [path, t] of Object.entries(files)) { let s = t; for (const [a, b] of pairs) s = s.split(a).join(b); if (s !== t) out.push({ path, text: s }); }
        if (!out.length) return json({ ok: true, unchanged: true });
        const sha = await commitFiles(env, out, 'تحديث بيانات التواصل في الموقع');
        alert(env, ctx, req, '☎️ تغيّرت بيانات التواصل في موقع رايا لوب', [body.phone && body.phone !== phone && `الجوال: ${phone} ← ${body.phone}`, body.email && body.email !== email && `البريد: ${email} ← ${body.email}`].filter(Boolean).join('\n'));
        return json({ ok: true, sha, files: out.map((f) => f.path) });
      }

      if (p === '/admin/api/replace' && req.method === 'POST') {
        const { find, replace = '', dry } = await req.json();
        if (!find || find.length < 2) return fail('اكتب النص المراد البحث عنه (حرفان على الأقل).');
        if (BAD_HTML.test(replace)) return fail('النص البديل يحتوي على عناصر غير مسموحة.');
        const res = [], out = [];
        for (const path of Object.keys(PAGES)) {
          const t = (await getFile(env, path)).text;
          // only replace inside text, never inside tags/attributes
          let c = 0;
          const rep = String(replace).replace(/</g, '&lt;').replace(/>/g, '&gt;');
          const s = t.replace(/(<[^>]*>)|([^<]+)/g, (m, tag, txt) => {
            if (tag) return tag;
            const k = txt.split(find).length - 1;
            c += k;
            return k ? txt.split(find).join(rep) : txt;
          });
          res.push({ path, count: c });
          if (c && s !== t) out.push({ path, text: s });
        }
        if (dry) return json({ ok: true, results: res });
        if (!out.length) return json({ ok: true, unchanged: true, results: res });
        const sha = await commitFiles(env, out, `استبدال «${clip(find, 40)}» بـ «${clip(replace, 40)}»`);
        alert(env, ctx, req, '✏️ استبدال نص في موقع رايا لوب', `«${clip(find, 80)}» ← «${clip(replace, 80)}»\nعدد المواضع: ${res.reduce((a, x) => a + x.count, 0)}`);
        return json({ ok: true, sha, results: res });
      }

      if (p === '/admin/api/history') {
        const c = await gh(env, `${R}/commits?sha=${BRANCH}&per_page=25`);
        return json({ ok: true, items: c.map((x) => ({ sha: x.sha, msg: x.commit.message.split('\n')[0], panel: /لوحة تحكم رايا لوب/.test(x.commit.message), date: x.commit.committer.date, author: x.commit.author.name, url: x.html_url })) });
      }
      if (p === '/admin/api/restore' && req.method === 'POST') {
        const { sha } = await req.json();
        if (!/^[0-9a-f]{40}$/.test(sha || '')) return fail('نسخة غير صحيحة');
        const out = [];
        for (const path of CONTACT_FILES) {
          let old; try { old = await getFile(env, path, sha); } catch { continue; }
          const now = await getFile(env, path);
          if (old.sha !== now.sha) out.push({ path, text: old.text });
        }
        if (!out.length) return json({ ok: true, unchanged: true });
        const c = await commitFiles(env, out, `استعادة نسخة الموقع ${sha.slice(0, 7)}`);
        alert(env, ctx, req, '↩️ استُعيدت نسخة سابقة من موقع رايا لوب', `النسخة: ${sha.slice(0, 7)}\nالملفات: ${out.map((f) => f.path).join('، ')}`);
        return json({ ok: true, sha: c });
      }

      if (p === '/admin/api/leads' && req.method === 'GET') {
        const list = await env.KV.list({ prefix: 'lead:', limit: 300 });
        const items = await Promise.all(list.keys.map(async (k) => ({ key: k.name, ...JSON.parse((await env.KV.get(k.name)) || '{}') })));
        return json({ ok: true, items });
      }
      if (p === '/admin/api/leads' && req.method === 'POST') {
        const { key, status, note, remove } = await req.json();
        if (!/^lead:\d{16}:[0-9a-f]{8}$/.test(key || '')) return fail('key');
        if (remove) { const old = JSON.parse((await env.KV.get(key)) || '{}'); await env.KV.delete(key); alert(env, ctx, req, '🗑️ حُذف طلب عميل من اللوحة', `الاسم: ${old.name || '-'}${old.org ? `\nالجهة: ${old.org}` : ''}`); return json({ ok: true }); }
        const cur = JSON.parse((await env.KV.get(key)) || 'null');
        if (!cur) return fail('غير موجود', 404);
        if (['new', 'contacted', 'won', 'closed'].includes(status)) cur.status = status;
        if (note != null) cur.note = clip(note, 2000);
        await env.KV.put(key, JSON.stringify(cur));
        return json({ ok: true });
      }

      if (p === '/admin/api/github' && req.method === 'POST') {
        const { token } = await req.json();
        if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(token || '')) return fail('المفتاح غير صحيح. يبدأ عادة بـ github_pat_');
        const r = await gh(env, R, { raw: true }, token);
        const repo = await r.json().catch(() => ({}));
        if (r.status === 401) return fail('GitHub رفض هذا المفتاح. تأكد من نسخه كاملًا.');
        if (!r.ok || !repo.permissions?.push) return fail('المفتاح لا يملك صلاحية الكتابة على المستودع rased-lite. فعّل صلاحية Contents: Read and write.');
        await env.KV.put('gh', await encrypt(env, token));
        alert(env, ctx, req, '🔑 تغيّر مفتاح ربط GitHub في لوحة رايا لوب', '');
        return json({ ok: true, expires: r.headers.get('github-authentication-token-expiration') || null });
      }
      if (p === '/admin/api/password' && req.method === 'POST') {
        const { current, next } = await req.json();
        const auth = JSON.parse((await env.KV.get('auth')) || 'null');
        if (!auth || !safeEq(await pbkdf2(String(current || ''), auth.salt, auth.iter), auth.hash)) return fail('كلمة المرور الحالية غير صحيحة.', 401);
        if (!next || String(next).length < 10) return fail('اختر كلمة مرور من 10 أحرف على الأقل.');
        const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
        await env.KV.put('auth', JSON.stringify({ salt, iter: 100000, hash: await pbkdf2(String(next), salt) }));
        await env.KV.put('authver', String(Date.now()));
        alert(env, ctx, req, '🔑 تغيّرت كلمة مرور لوحة تحكم رايا لوب', 'سُجّل الخروج من كل الأجهزة الأخرى.');
        return json({ ok: true }, 200, { 'Set-Cookie': cookie(await makeSession(env), SESSION_HOURS * 3600) });
      }

      return fail('not found', 404);
    } catch (e) {
      return fail(e.message || 'خطأ غير متوقع', e.status || 500);
    }
  },
};
