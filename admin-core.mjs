// admin-panel.mjs — لوحة تحكم «رد ذكي» (www.raddzaki.com/admin)
// v1 (Nov 27 2026):
//  - الدخول بكلمة المرور من أول مرة: نفس كلمة مرور مدونة AI Money Pilot، يتم التحقق منها
//    مباشرة عبر نقطة دخول المدونة نفسها (لا تُخزَّن كلمة المرور هنا إطلاقاً؛ أي تغيير لها
//    في المدونة يُطبَّق هنا تلقائياً). زر Google يُضاف لاحقاً بعد تسجيل نطاق الموقع في OAuth.
//  - إدارة النماذج التجريبية (D1 أولاً مع تراجع للملفات المرفقة).
//  - إدارة الباقات والمميزات التي تظهر في الصفحة الرئيسية.
//  - إحصائيات استخدام المحادثات.
// الجلسات: توكن عشوائي 32 بايت، يُخزَّن hashed، كوكي 400 يوم HttpOnly Secure SameSite=Lax.

export const ADMIN_COOKIE = "rdz_admin_session";
export const SESSION_MAX_AGE = 34560000; // 400 يوم
const BLOG_LOGIN_URL = "https://aimoneypilot.net/api/admin/login";
const RATE_MAX = 10;
const RATE_WINDOW_MS = 15 * 60 * 1000;
export const DEMO_SLUG = /^[a-z0-9-]{2,60}$/;

// النماذج المرفقة مع الموقع (demos/*.json) — تظهر في قائمة الاستيراد داخل اللوحة
export const ASSET_DEMO_SLUGS = ["access-institute","al-awlaqi-cars","al-raebi-motors","alaelah-supermarket","alanidah-seafood-restaurant","alaqeeq-events-hall","alemad-royal-broast","alkaf-aldhahabi-jewelry","alkhair-furniture-center","alkhaleej-international-hospital","almumayaz-perfumes-incense","alnaqib-smartphones","alraqi-mobiles","alrashad-private-schools","alrawdah-hospital","alsharif-furniture-taiz","alshumairi-restaurants","altaawun-hospital","alwafi-pharmacy","alwakeel-gold-bank","alzaghrouri-herbs","alzamalah-specialist-hospital","best-one-shoes","bin-mahyoub-furniture-market","bin-salman-gold-jewelry","dakka","dr-ezaldeen-alshaibani-hospital","galaxy-cake-taiz","heart-kidney-center","hollywood-smile-dental-clinic","jamahir-electronics","jawharat-taiz-hotel-suites","jawharat-taiz-mall","lady-rose","leader-juices","liwan-alarab","mali-american-institute-taiz","marriott-hypermarket","mobile-solar-world","najm-sharjah-motors","najm-taiz-real-estate","new-mart","noah-rassam-taiz-market","one-thousand-plus","qaat-taiz","saba-private-school","sama-taiz-real-estate","taif-albaroti","taiz-international-motors","taiz-model-hospital","taiz-shabab-clothing","taj-mall-taiz","ust-taiz-branch","wafi-renewable-energy","yemen-academic-hospital"];

export const BIZ_NAMES = { "restaurant": "مطعم ومطبخ السعيدة", "clinic": "مجمع الابتسامة لطب الأسنان", "store": "محل أناقة للأزياء", "home": "الصفحة الرئيسية" };

// أيقونات (Phosphor) مستخدمة في الموقع + بدائل
const ICONS = {
  moon: "M233.54,142.23a8,8,0,0,0-8-2,88.08,88.08,0,0,1-109.8-109.8,8,8,0,0,0-10-10,104.84,104.84,0,0,0-52.91,37A104,104,0,0,0,136,224a103.09,103.09,0,0,0,62.52-20.88,104.84,104.84,0,0,0,37-52.91A8,8,0,0,0,233.54,142.23ZM188.9,190.34A88,88,0,0,1,65.66,67.11a89,89,0,0,1,31.4-26A106,106,0,0,0,96,56,104.11,104.11,0,0,0,200,160a106,106,0,0,0,14.92-1.06A89,89,0,0,1,188.9,190.34Z",
  clipboard: "M72,104a8,8,0,0,1,8-8h96a8,8,0,0,1,0,16H80A8,8,0,0,1,72,104Zm8,40h96a8,8,0,0,0,0-16H80a8,8,0,0,0,0,16ZM232,56V208a8,8,0,0,1-11.58,7.15L192,200.94l-28.42,14.21a8,8,0,0,1-7.16,0L128,200.94,99.58,215.15a8,8,0,0,1-7.16,0L64,200.94,35.58,215.15A8,8,0,0,1,24,208V56A16,16,0,0,1,40,40H216A16,16,0,0,1,232,56Zm-16,0H40V195.06l20.42-10.22a8,8,0,0,1,7.16,0L96,199.06l28.42-14.22a8,8,0,0,1,7.16,0L160,199.06l28.42-14.22a8,8,0,0,1,7.16,0L216,195.06Z",
  chat: "M184,89.57V84c0-25.08-37.83-44-88-44S8,58.92,8,84v40c0,20.89,26.25,37.49,64,42.46V172c0,25.08,37.83,44,88,44s88-18.92,88-44V132C248,111.3,222.58,94.68,184,89.57ZM232,132c0,13.22-30.79,28-72,28-3.73,0-7.43-.13-11.08-.37C170.49,151.77,184,139,184,124V105.74C213.87,110.19,232,122.27,232,132ZM72,150.25V126.46A183.74,183.74,0,0,0,96,128a183.74,183.74,0,0,0,24-1.54v23.79A163,163,0,0,1,96,152,163,163,0,0,1,72,150.25Zm96-40.32V124c0,8.39-12.41,17.4-32,22.87V123.5C148.91,120.37,159.84,115.71,168,109.93ZM96,56c41.21,0,72,14.78,72,28s-30.79,28-72,28S24,97.22,24,84,54.79,56,96,56ZM24,124V109.93c8.16,5.78,19.09,10.44,32,13.57v23.37C36.41,141.4,24,132.39,24,124Zm64,48v-4.17c2.63.1,5.29.17,8,.17,3.88,0,7.67-.13,11.39-.35A121.92,121.92,0,0,0,120,171.41v23.46C100.41,189.4,88,180.39,88,172Zm48,26.25V174.4a179.48,179.48,0,0,0,24,1.6,183.74,183.74,0,0,0,24-1.54v23.79a165.45,165.45,0,0,1-48,0Zm64-3.38V171.5c12.91-3.13,23.84-7.79,32-13.57V172C232,180.39,219.59,189.4,200,194.87Z",
  cart: "M230.14,58.87A8,8,0,0,0,224,56H62.68L56.6,22.57A8,8,0,0,0,48.73,16H24a8,8,0,0,0,0,16h18L67.56,172.29a24,24,0,0,0,5.33,11.27,28,28,0,1,0,44.4,8.44h45.42A27.75,27.75,0,0,0,160,204a28,28,0,1,0,28-28H91.17a8,8,0,0,1-7.87-6.57L80.13,152h116a24,24,0,0,0,23.61-19.71l12.16-66.86A8,8,0,0,0,230.14,58.87ZM104,204a12,12,0,1,1-12-12A12,12,0,0,1,104,204Zm96,0a12,12,0,1,1-12-12A12,12,0,0,1,200,204Zm4-74.57A8,8,0,0,1,196.1,136H77.22L65.59,72H214.41Z",
  calendar: "M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM72,48v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80H48V48ZM208,208H48V96H208V208Zm-38.34-85.66a8,8,0,0,1,0,11.32l-48,48a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L116,164.69l42.34-42.35A8,8,0,0,1,169.66,122.34Z",
  bell: "M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216ZM48,184c7.7-13.24,16-43.92,16-80a64,64,0,0,1,128,0c0,36.05,8.28,66.73,16,80Z",
  check: "M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z",
  sparkle: "M208,144a15.78,15.78,0,0,1-10.42,14.94L146,178l-19,51.62a15.92,15.92,0,0,1-29.88,0L78,178l-51.62-19a15.92,15.92,0,0,1,0-29.88L78,110l19-51.62a15.92,15.92,0,0,1,29.88,0L146,110l51.62,19A15.78,15.78,0,0,1,208,144ZM152,48h16V64a8,8,0,0,0,16,0V48h16a8,8,0,0,0,0-16H184V16a8,8,0,0,0-16,0V32H152a8,8,0,0,0,0,16Zm88,32h-8V72a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16h8v8a8,8,0,0,0,16,0V96h8a8,8,0,0,0,0-16Z",
};

export const DEFAULT_PRICING = {
  plans: [
    { name: "الأساسية", setup: "100", monthly: "50", featured: false,
      features: ["مساعد على رابط خاص بنشاطك", "تجهيز المنيو / الخدمات والأسعار", "الرد على الأسئلة 24 ساعة", "تعديل المعلومات مرة شهرياً"] },
    { name: "المتقدمة", setup: "200", monthly: "100", featured: true,
      features: ["كل ما في الأساسية", "استقبال الطلبات والحجوزات بملخص كامل", "ربط مع واتساب نشاطك", "تعديلات غير محدودة على المعلومات"] },
    { name: "الشاملة", setup: "300", monthly: "150", featured: false,
      features: ["كل ما في المتقدمة", "أكثر من فرع أو نشاط", "تقرير شهري بأكثر الأسئلة والطلبات", "دعم مباشر وأولوية في التعديلات"] },
  ],
};
export const DEFAULT_BENEFITS = {
  cards: [
    { icon: "moon", title: "ما تضيّع زبون", text: "يرد في نص الليل وأيام الإجازات وأوقات الزحمة، والزبون ما ينتظر ولا يروح للمنافس." },
    { icon: "clipboard", title: "يستقبل الطلبات والحجوزات", text: "يجمع الأصناف والكمية والاسم والعنوان أو الموعد، ويحسب المجموع لما تحدد أسعارك، ويحفظ كل طلب برقم." },
    { icon: "chat", title: "أرخص من موظف", text: "بأقل من تكلفة موظف بدوام جزئي، يرد على مئات الأسئلة المكررة ويريحك منها." },
  ],
};

// ---- أدوات عامة ----
const te = new TextEncoder();
function toHex(buf) {
  const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < u.length; i++) s += u[i].toString(16).padStart(2, "0");
  return s;
}
export function randomHex(bytes) { const u = new Uint8Array(bytes); crypto.getRandomValues(u); return toHex(u); }
export async function sha256Hex(str) { return toHex(await crypto.subtle.digest("SHA-256", te.encode(String(str)))); }
function safeEq(a, b) {
  const sa = String(a || ""), sb = String(b || "");
  if (sa.length !== sb.length || sa.length === 0) return false;
  let d = 0;
  for (let i = 0; i < sa.length; i++) d |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  return d === 0;
}
export function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
export function getCookie(request, name) {
  const c = request.headers.get("cookie") || "";
  for (const part of c.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return "";
}
export function jsonR(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8", "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow", "x-content-type-options": "nosniff", ...extra,
    },
  });
}
function clientIp(request) {
  return request.headers.get("cf-connecting-ip") || (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
}
export async function readJson(request) { try { return await request.json(); } catch { return {}; } }
export function safeJson(s, fallback) { try { return JSON.parse(s); } catch { return fallback; } }

// ---- الجداول ----
let tablesReady = null;
export function ensureTables(db) {
  if (!tablesReady) {
    tablesReady = (async () => {
      await db.prepare("CREATE TABLE IF NOT EXISTS rdz_admin_sessions (token_hash TEXT PRIMARY KEY, created_at TEXT NOT NULL, last_seen TEXT NOT NULL, expires_at INTEGER NOT NULL)").run();
      await db.prepare("CREATE TABLE IF NOT EXISTS rdz_login_attempts (ip TEXT NOT NULL, attempted_at INTEGER NOT NULL)").run();
      await db.prepare("CREATE TABLE IF NOT EXISTS rdz_demos (slug TEXT PRIMARY KEY, name TEXT NOT NULL, bot TEXT NOT NULL DEFAULT '', short TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT '', icon TEXT NOT NULL DEFAULT '', hello TEXT NOT NULL DEFAULT '', chips TEXT NOT NULL DEFAULT '[]', facts TEXT NOT NULL DEFAULT '[]', source TEXT NOT NULL DEFAULT '', info TEXT NOT NULL DEFAULT '', sort INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL)").run();
      await db.prepare("CREATE TABLE IF NOT EXISTS rdz_content (k TEXT PRIMARY KEY, v TEXT NOT NULL, updated_at TEXT NOT NULL)").run();
      // بذور المحتوى الافتراضي (نفس ما هو مكتوب ثابتاً في الصفحة الآن)
      const nowIso = new Date().toISOString();
      await db.prepare("INSERT INTO rdz_content (k, v, updated_at) VALUES ('pricing', ?, ?) ON CONFLICT(k) DO NOTHING").bind(JSON.stringify(DEFAULT_PRICING), nowIso).run();
      await db.prepare("INSERT INTO rdz_content (k, v, updated_at) VALUES ('benefits', ?, ?) ON CONFLICT(k) DO NOTHING").bind(JSON.stringify(DEFAULT_BENEFITS), nowIso).run();
    })().catch((e) => { tablesReady = null; throw e; });
  }
  return tablesReady;
}

// ---- التحقق من كلمة المرور عبر مدونة AI Money Pilot ----
async function verifyWithBlog(password) {
  try {
    const r = await fetch(BLOG_LOGIN_URL, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: String(password || "") }),
    });
    if (r.status === 200) { const j = await r.json().catch(() => ({})); return j.ok === true; }
    if (r.status === 401) return false;
    return null; // 400/429/5xx: لا نعرف — نرجّع «تعذر التحقق» بدل قفل الحساب
  } catch { return null; }
}

// ---- الجلسات ----
export async function authSession(request, db) {
  const raw = getCookie(request, ADMIN_COOKIE);
  if (!raw || !/^[0-9a-f]{64}$/i.test(raw)) return false;
  try {
    const h = await sha256Hex(raw);
    const row = await db.prepare("SELECT expires_at FROM rdz_admin_sessions WHERE token_hash = ?").bind(h).first();
    if (!row || row.expires_at < Date.now()) return false;
    const nowIso = new Date().toISOString();
    await db.prepare("UPDATE rdz_admin_sessions SET expires_at = ?, last_seen = ? WHERE token_hash = ?")
      .bind(Date.now() + SESSION_MAX_AGE * 1000, nowIso, h).run();
    if (Math.random() < 0.05) await db.prepare("DELETE FROM rdz_admin_sessions WHERE expires_at < ?").bind(Date.now()).run();
    return true;
  } catch { return false; }
}

export async function login(request, env) {
  const db = env.DB;
  if (!db) return jsonR({ error: "قاعدة البيانات غير مربوطة لهذا المشروع." }, 503);
  await ensureTables(db);
  const ip = clientIp(request);
  const cutoff = Date.now() - RATE_WINDOW_MS;
  const cnt = await db.prepare("SELECT COUNT(*) c FROM rdz_login_attempts WHERE ip = ? AND attempted_at >= ?").bind(ip, cutoff).first();
  if ((cnt?.c || 0) >= RATE_MAX) return jsonR({ error: "محاولات دخول فاشلة كثيرة. حاول بعد 15 دقيقة." }, 429);
  const body = await readJson(request);
  const password = String(body.password || "");
  if (!password) return jsonR({ error: "أدخل كلمة المرور." }, 400);
  const ok = await verifyWithBlog(password);
  if (ok === null) return jsonR({ error: "تعذر التحقق من كلمة المرور الآن (المدونة لا تستجيب). جرّب بعد قليل." }, 502);
  if (!ok) {
    await db.prepare("INSERT INTO rdz_login_attempts (ip, attempted_at) VALUES (?, ?)").bind(ip, Date.now()).run();
    await db.prepare("DELETE FROM rdz_login_attempts WHERE attempted_at < ?").bind(Date.now() - 3600 * 1000).run();
    return jsonR({ error: "كلمة المرور غير صحيحة." }, 401);
  }
  await db.prepare("DELETE FROM rdz_login_attempts WHERE ip = ?").bind(ip).run();
  const token = randomHex(32);
  const nowIso = new Date().toISOString();
  await db.prepare("INSERT INTO rdz_admin_sessions (token_hash, created_at, last_seen, expires_at) VALUES (?, ?, ?, ?)")
    .bind(await sha256Hex(token), nowIso, nowIso, Date.now() + SESSION_MAX_AGE * 1000).run();
  const cookie = `${ADMIN_COOKIE}=${token}; Path=/; Max-Age=${SESSION_MAX_AGE}; HttpOnly; Secure; SameSite=Lax`;
  return jsonR({ ok: true }, 200, { "set-cookie": cookie });
}

export async function logout(request, env) {
  const raw = getCookie(request, ADMIN_COOKIE);
  if (raw && env.DB && /^[0-9a-f]{64}$/i.test(raw)) {
    try { await env.DB.prepare("DELETE FROM rdz_admin_sessions WHERE token_hash = ?").bind(await sha256Hex(raw)).run(); } catch {}
  }
  return jsonR({ ok: true }, 200, { "set-cookie": `${ADMIN_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` });
}

// ---- النماذج التجريبية ----
export function demoRowToObj(r) {
  return {
    slug: r.slug, name: r.name, bot: r.bot, short: r.short, city: r.city, icon: r.icon,
    hello: r.hello, chips: safeJson(r.chips, []), facts: safeJson(r.facts, []), source: r.source,
    info: r.info, sort: r.sort, updated_at: r.updated_at,
  };
}
export function validateDemo(b) {
  const slug = String(b.slug || "").trim().toLowerCase();
  if (!DEMO_SLUG.test(slug)) return { error: "الرابط المختصر (slug) غير صالح: أحرف إنجليزية صغيرة وأرقام وشرطات فقط." };
  const name = String(b.name || "").trim();
  if (!name || name.length > 120) return { error: "اسم النشاط مطلوب (120 حرفاً كحد أقصى)." };
  const info = String(b.info || "");
  if (info.length > 8000) return { error: "معلومات النشاط طويلة جداً (8000 حرف كحد أقصى)." };
  const lines = (v) => String(v || "").split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 12);
  return {
    slug, name,
    bot: String(b.bot || "").trim().slice(0, 120) || ("مساعد " + name),
    short: String(b.short || "").trim().slice(0, 120),
    city: String(b.city || "").trim().slice(0, 60),
    icon: String(b.icon || "").trim().slice(0, 8),
    hello: String(b.hello || "").trim().slice(0, 400),
    chips: lines(b.chips), facts: lines(b.facts),
    source: String(b.source || "").trim().slice(0, 400),
    info,
    sort: Number.isFinite(+b.sort) ? Math.max(0, Math.min(999, Math.round(+b.sort))) : 0,
  };
}

// ---- المحتوى (الباقات والمميزات) ----
export function validPlans(input) {
  if (!Array.isArray(input) || input.length < 1 || input.length > 4) return null;
  const plans = [];
  for (const p of input) {
    const name = String(p?.name || "").trim().slice(0, 60);
    if (!name) return null;
    plans.push({
      name,
      setup: String(p?.setup ?? "").trim().slice(0, 20),
      monthly: String(p?.monthly ?? "").trim().slice(0, 20),
      featured: !!p?.featured,
      features: (Array.isArray(p?.features) ? p.features : String(p?.features || "").split("\n"))
        .map((x) => String(x).trim()).filter(Boolean).slice(0, 14),
    });
  }
  return { plans };
}
export function validBenefits(input) {
  if (!Array.isArray(input) || input.length < 1 || input.length > 4) return null;
  const cards = [];
  for (const c of input) {
    const title = String(c?.title || "").trim().slice(0, 80);
    if (!title) return null;
    cards.push({
      icon: ICONS[String(c?.icon || "")] ? String(c.icon) : "moon",
      title,
      text: String(c?.text || "").trim().slice(0, 400),
    });
  }
  return { cards };
}

// ---- الإحصائيات ----
export async function getStats(db) {
  const day = new Date().toISOString().slice(0, 10);
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    days.push(d);
  }
  const rows = await db.prepare("SELECT k, v FROM kv WHERE k LIKE 'st:d:%' OR k LIKE 'st:b:%'").all();
  const byDate = {}, perBiz = {};
  for (const r of rows.results || []) {
    const n = parseInt(r.v, 10) || 0;
    if (r.k.startsWith("st:d:")) { const d = r.k.slice(5); byDate[d] = (byDate[d] || 0) + n; }
    else {
      const rest = r.k.slice(5); const i = rest.lastIndexOf(":");
      if (i > 0) {
        const key = rest.slice(0, i), d = rest.slice(i + 1);
        if (!perBiz[key]) perBiz[key] = {};
        perBiz[key][d] = (perBiz[key][d] || 0) + n;
      }
    }
  }
  let week = 0;
  for (const d of days) week += byDate[d] || 0;
  const demoNames = {};
  try {
    const dr = await db.prepare("SELECT slug, name FROM rdz_demos").all();
    for (const r of dr.results || []) demoNames["d:" + r.slug] = r.name;
  } catch {}
  const label = (k) => BIZ_NAMES[k] || demoNames[k] || (k.startsWith("d:") ? k.slice(2) : k);
  const perDemo = Object.keys(perBiz).map((k) => {
    let wk = 0;
    for (const d of days) wk += perBiz[k][d] || 0;
    return { key: k, label: label(k), today: perBiz[k][day] || 0, week: wk };
  }).sort((a, b) => b.week - a.week).slice(0, 12);
  return {
    today: byDate[day] || 0,
    yesterday: byDate[days[1]] || 0,
    week,
    perDemo,
    days: days.map((d) => ({ date: d, count: byDate[d] || 0 })),
  };
}

// ---- توليد أقسام الصفحة الرئيسية من المحتوى ----
export function svgIcon(path, cls = "ic") {
  return '<svg class="' + cls + '" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="' + path + '"/></svg>';
}
export function planHtml(p) {
  let h = "";
  if (p.featured) h += '<span class="badge pill">' + svgIcon(ICONS.sparkle, "ic-sm") + "الأكثر طلباً</span>";
  h += '<h3 class="h3">' + esc(p.name) + "</h3>";
  h += '<p class="price"><b>' + esc(p.setup) + " ر.س</b><span>تجهيز</span></p>";
  h += '<p class="monthly">+ ' + esc(p.monthly) + " ر.س شهرياً</p><hr>";
  h += '<ul class="checklist">' + (p.features || []).map((f) =>
    '<li><span class="ck">' + svgIcon(ICONS.check) + '</span><span>' + esc(f) + "</span></li>").join("") + "</ul>";
  return h;
}
export function benefitHtml(c) {
  return '<div class="tile">' + svgIcon(ICONS[c.icon] || ICONS.moon) + '</div><h3 class="h3">' + esc(c.title) + "</h3><p>" + esc(c.text) + "</p>";
}

export async function serveHome(request, env) {
  const page = await env.ASSETS.fetch(new Request(new URL("/index.html", request.url).toString()));
  if (!env.DB) return page;
  let pricing = null, benefits = null;
  try {
    await ensureTables(env.DB);
    const rows = await env.DB.prepare("SELECT k, v FROM rdz_content WHERE k IN ('pricing','benefits')").all();
    for (const r of rows.results || []) {
      if (r.k === "pricing") pricing = safeJson(r.v, null);
      if (r.k === "benefits") benefits = safeJson(r.v, null);
    }
  } catch { return page; }
  if (!pricing && !benefits) return page;
  let pi = 0, bi = 0;
  const res = new HTMLRewriter()
    .on("#pricing .plans article.plan", {
      element(e) {
        const p = (pricing?.plans || [])[pi++];
        if (p && p.name) e.setInnerContent(planHtml(p), { html: true });
      },
    })
    .on("#benefits .grid-3 article.card", {
      element(e) {
        const c = (benefits?.cards || [])[bi++];
        if (c && c.title) e.setInnerContent(benefitHtml(c), { html: true });
        else e.remove();
      },
    })
    .transform(page);
  const h = new Headers(res.headers);
  h.set("content-type", "text/html; charset=utf-8");
  h.set("cache-control", "public, max-age=60");
  return new Response(res.body, { status: 200, headers: h });
}

// عدّادات الاستخدام (تُحدَّث مع كل محادثة ناجحة)
export async function bumpStats(env, biz) {
  if (!env.DB) return;
  try {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT, exp INTEGER)").run();
    const day = new Date().toISOString().slice(0, 10);
    const exp = Date.now() + 40 * 86400000;
    const up = "INSERT INTO kv (k, v, exp) VALUES (?, '1', ?) ON CONFLICT(k) DO UPDATE SET v = CAST(CAST(v AS INTEGER) + 1 AS TEXT)";
    await env.DB.prepare(up).bind("st:d:" + day, exp).run();
    await env.DB.prepare(up).bind("st:b:" + String(biz || "home") + ":" + day, exp).run();
  } catch {}
}
