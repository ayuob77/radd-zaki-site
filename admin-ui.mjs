import { ADMIN_COOKIE, ASSET_DEMO_SLUGS, DEMO_SLUG, DEFAULT_PRICING, DEFAULT_BENEFITS, authSession, demoRowToObj, ensureTables, esc, getCookie, getStats, jsonR, login, logout, readJson, safeJson, sha256Hex, validateDemo, validBenefits, validPlans } from "./admin-core.mjs";

// ---- مساعد حفظ نموذج ----
async function upsertDemo(db, v) {
  const nowIso = new Date().toISOString();
  await db.prepare(
    `INSERT INTO rdz_demos (slug, name, bot, short, city, icon, hello, chips, facts, source, info, sort, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(slug) DO UPDATE SET name=excluded.name, bot=excluded.bot, short=excluded.short, city=excluded.city,
       icon=excluded.icon, hello=excluded.hello, chips=excluded.chips, facts=excluded.facts, source=excluded.source,
       info=excluded.info, sort=excluded.sort, updated_at=excluded.updated_at`
  ).bind(v.slug, v.name, v.bot, v.short, v.city, v.icon, v.hello, JSON.stringify(v.chips), JSON.stringify(v.facts), v.source, v.info, v.sort, nowIso).run();
}

// ---- صفحة اللوحة ----
function adminPage() {
  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>لوحة تحكم رد ذكي</title>
<meta name="robots" content="noindex, nofollow">
<link rel="icon" href="/favicon-32.png">
<style>
@font-face{font-family:"Cairo";src:url("/fonts/cairo-arabic-var.woff2") format("woff2");font-display:swap}
:root{--ink:#0A0F1F;--night:#0B1226;--line:rgba(148,163,184,.16);--teal:#14B8A6;--teal-d:#0E8F79;--rose:#FF2E63;--paper:#F6F4EF;--muted:#93A3B8}
*{box-sizing:border-box}
body{margin:0;background:var(--ink);color:var(--paper);font-family:"Cairo",system-ui,sans-serif;min-height:100vh}
header.top{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 20px;background:rgba(10,15,31,.8);backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:10px;font-weight:700}
.brand .dot{width:12px;height:12px;border-radius:50%;background:var(--teal);box-shadow:0 0 12px rgba(20,184,166,.7)}
.wrap{max-width:1080px;margin:0 auto;padding:22px 18px 60px}
.card{background:var(--night);border:1px solid var(--line);border-radius:12px;padding:18px;margin-bottom:16px}
h1{font-size:22px;margin:0 0 6px}h2{font-size:18px;margin:0 0 12px}
.muted{color:var(--muted);font-size:13px}
.err{color:#ff7a9c;font-size:13px;min-height:18px;margin:6px 0 0}
label{display:block;font-size:13px;color:var(--muted);margin:10px 0}
input,textarea,select{width:100%;margin-top:5px;background:#101a33;border:1px solid var(--line);border-radius:10px;color:var(--paper);padding:10px 12px;font-family:inherit;font-size:14px}
textarea{resize:vertical}
input:focus,textarea:focus,select:focus{outline:none;border-color:var(--teal)}
.btn{cursor:pointer;border:1px solid var(--line);background:#101a33;color:var(--paper);border-radius:10px;padding:9px 16px;font-family:inherit;font-size:14px;transition:filter .2s}
.btn:hover{filter:brightness(1.15)}
.btn.primary{background:linear-gradient(135deg,var(--teal),var(--teal-d));border-color:transparent;color:#06251f;font-weight:700}
.btn.ghost{background:transparent}
.btn.danger{color:#ff7a9c;border-color:rgba(255,46,99,.35)}
.btn:disabled{opacity:.6;cursor:default}
.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:14px}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}
@media(max-width:640px){.grid2{grid-template-columns:1fr}}
.tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}
.tab{cursor:pointer;border:1px solid var(--line);background:var(--night);color:var(--muted);border-radius:999px;padding:8px 18px;font-family:inherit;font-size:14px}
.tab.active{background:rgba(20,184,166,.14);border-color:var(--teal);color:var(--paper)}
table.tbl{width:100%;border-collapse:collapse;font-size:14px}
.tbl th{text-align:right;color:var(--muted);font-weight:600;font-size:12px;padding:8px;border-bottom:1px solid var(--line)}
.tbl td{padding:10px 8px;border-bottom:1px solid var(--line);vertical-align:middle}
.tbl a{color:var(--teal);text-decoration:none}
.plan-ed{border-top:1px dashed var(--line);padding-top:10px;margin-top:10px}
.chk{display:flex;align-items:center;gap:8px;color:var(--paper);font-size:14px}
.chk input{width:auto}
.stat3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:14px}
@media(max-width:640px){.stat3{grid-template-columns:1fr}}
.stat3 .card{margin:0;text-align:center}
.stat3 b{font-size:28px;display:block;color:var(--teal)}
.login-card{max-width:420px;margin:60px auto 0}
.pill-note{display:inline-block;background:rgba(20,184,166,.12);border:1px solid rgba(20,184,166,.4);color:var(--paper);border-radius:999px;padding:4px 12px;font-size:12px}
</style>
</head>
<body>
<header class="top">
  <div class="brand"><span class="dot"></span> لوحة تحكم رد ذكي</div>
  <div id="userBox" hidden><button id="logoutBtn" class="btn ghost">تسجيل الخروج</button></div>
</header>
<main class="wrap">
  <section id="login" hidden>
    <div class="card login-card">
      <h1>تسجيل الدخول</h1>
      <p class="muted">كلمة المرور نفسها الخاصة بلوحة مدونة AI Money Pilot.</p>
      <form id="loginForm">
        <label>كلمة المرور<input id="pw" type="password" required autocomplete="current-password"></label>
        <button id="loginBtn" class="btn primary" type="submit">دخول</button>
        <p id="loginErr" class="err"></p>
      </form>
    </div>
  </section>
  <section id="app" hidden>
    <nav class="tabs">
      <button class="tab active" data-tab="demos">الشركات التجريبية</button>
      <button class="tab" data-tab="pricing">الباقات</button>
      <button class="tab" data-tab="benefits">المميزات</button>
      <button class="tab" data-tab="stats">الإحصائيات</button>
    </nav>
    <section id="tab-demos">
      <div class="row">
        <button id="addDemoBtn" class="btn primary">+ نموذج جديد</button>
        <select id="importSel" style="max-width:260px"></select>
        <button id="importBtn" class="btn">استيراد نموذج موجود</button>
      </div>
      <div id="demoForm" class="card" hidden>
        <h2 id="demoFormTitle">نموذج جديد</h2>
        <div class="grid2">
          <label>الرابط (slug)<input id="f_slug" dir="ltr" placeholder="my-business"></label>
          <label>اسم النشاط<input id="f_name"></label>
          <label>الاسم القصير<input id="f_short"></label>
          <label>المدينة<input id="f_city"></label>
          <label>اسم المساعد<input id="f_bot"></label>
          <label>الأيقونة (إيموجي)<input id="f_icon" maxlength="8" placeholder="&#127860;"></label>
          <label>الترتيب<input id="f_sort" type="number" value="0" min="0"></label>
        </div>
        <label>رسالة الترحيب<input id="f_hello"></label>
        <label>اقتراحات المحادثة (سطر لكل اقتراح)<textarea id="f_chips" rows="3"></textarea></label>
        <label>معلومات سريعة تظهر في صفحة النموذج (سطر لكل معلومة)<textarea id="f_facts" rows="3"></textarea></label>
        <label>المصدر<input id="f_source"></label>
        <label>معلومات النشاط الكاملة (ما يعتمد عليه المساعد في الإجابات)<textarea id="f_info" rows="8"></textarea></label>
        <div class="row"><button id="saveDemoBtn" class="btn primary">حفظ</button><button id="cancelDemoBtn" class="btn ghost">إلغاء</button></div>
        <p id="demoErr" class="err"></p>
      </div>
      <div class="card">
        <table class="tbl"><thead><tr><th></th><th>الاسم</th><th>الرابط</th><th>المدينة</th><th>تجربة</th><th></th></tr></thead><tbody id="demosBody"></tbody></table>
      </div>
    </section>
    <section id="tab-pricing" hidden>
      <div id="pricingEd"></div>
      <p class="muted">التغييرات تظهر في الصفحة الرئيسية خلال دقيقة تقريباً.</p>
      <p id="contentErr" class="err"></p>
    </section>
    <section id="tab-benefits" hidden>
      <div id="benefitsEd"></div>
    </section>
    <div class="row"><button id="saveContentBtn" class="btn primary">حفظ الباقات والمميزات</button></div>
    <section id="tab-stats" hidden>
      <div id="statsBox">جارٍ التحميل…</div>
    </section>
  </section>
</main>
<script>
var S = { demos: [], pricing: null, benefits: null, importable: [], stats: null };
function $(id){ return document.getElementById(id); }
function esc(s){ var d = document.createElement('div'); d.textContent = (s == null ? '' : String(s)); return d.innerHTML; }
function api(path, opts){
  opts = opts || {};
  opts.credentials = 'same-origin';
  opts.headers = Object.assign({'x-rdz-admin':'1'}, opts.headers || {});
  if (opts.body && typeof opts.body !== 'string'){ opts.headers['content-type'] = 'application/json'; opts.body = JSON.stringify(opts.body); }
  return fetch(path, opts).then(function(r){
    return r.json().catch(function(){ return {}; }).then(function(j){
      if (!r.ok) throw new Error((j && j.error) || ('HTTP ' + r.status));
      return j;
    });
  });
}
// التبويبات
document.querySelectorAll('.tab').forEach(function(t){
  t.addEventListener('click', function(){
    document.querySelectorAll('.tab').forEach(function(x){ x.classList.remove('active'); });
    t.classList.add('active');
    ['demos','pricing','benefits','stats'].forEach(function(name){
      var el = $('tab-' + name);
      if (name === 'stats') el = $('tab-stats');
      if (el) el.hidden = (t.getAttribute('data-tab') !== name);
    });
    if (t.getAttribute('data-tab') === 'stats') loadStats();
  });
});
function showLogin(){ $('login').hidden = false; $('app').hidden = true; $('userBox').hidden = true; }
function enterApp(){
  $('login').hidden = true; $('app').hidden = false; $('userBox').hidden = false;
  loadAll();
}
function loadAll(){
  loadDemos(); loadContent();
}
// الدخول
$('loginForm').addEventListener('submit', function(ev){
  ev.preventDefault();
  var b = $('loginBtn'); b.disabled = true; $('loginErr').textContent = '';
  api('/api/admin/login', { method:'POST', body:{ password: $('pw').value } })
    .then(function(){ $('pw').value = ''; enterApp(); })
    .catch(function(e){ $('loginErr').textContent = e.message || 'تعذر الدخول'; })
    .finally(function(){ b.disabled = false; });
});
$('logoutBtn').addEventListener('click', function(){
  api('/api/admin/logout', { method:'POST' }).then(function(){ location.reload(); });
});
// النماذج التجريبية
function loadDemos(){
  return api('/api/admin/demos').then(function(j){
    S.demos = j.demos; S.importable = j.importable; renderDemos();
  }).catch(function(e){ $('demosBody').innerHTML = '<tr><td colspan="6">' + esc(e.message) + '</td></tr>'; });
}
function renderDemos(){
  var h = '';
  for (var i = 0; i < S.demos.length; i++){
    var d = S.demos[i];
    h += '<tr><td>' + esc(d.icon || '') + '</td><td>' + esc(d.name) + '</td>'
      + '<td><bdi dir="ltr">' + esc(d.slug) + '</bdi></td><td>' + esc(d.city || '') + '</td>'
      + '<td><a href="/d/' + esc(d.slug) + '/" target="_blank" rel="noopener">فتح</a></td>'
      + '<td><button class="btn" data-edit="' + esc(d.slug) + '">تعديل</button> <button class="btn danger" data-del="' + esc(d.slug) + '">حذف</button></td></tr>';
  }
  $('demosBody').innerHTML = h || '<tr><td colspan="6" class="muted">لا توجد نماذج محفوظة بعد. أضف نموذجاً جديداً أو استورد نموذجاً موجوداً.</td></tr>';
  var o = '<option value="">— اختر نموذجاً —</option>';
  for (var k = 0; k < S.importable.length; k++) o += '<option>' + esc(S.importable[k]) + '</option>';
  $('importSel').innerHTML = o;
  document.querySelectorAll('[data-edit]').forEach(function(b){
    b.addEventListener('click', function(){ openDemoForm(b.getAttribute('data-edit')); });
  });
  document.querySelectorAll('[data-del]').forEach(function(b){
    b.addEventListener('click', function(){
      var s = b.getAttribute('data-del');
      if (!confirm('حذف النموذج ' + s + '؟')) return;
      api('/api/admin/demos/' + s, { method:'DELETE' }).then(loadDemos).catch(function(e){ alert(e.message); });
    });
  });
}
function openDemoForm(slug){
  $('demoForm').hidden = false; $('demoErr').textContent = '';
  var d = null;
  for (var i = 0; i < S.demos.length; i++) if (S.demos[i].slug === slug) d = S.demos[i];
  $('demoFormTitle').textContent = d ? ('تعديل: ' + d.name) : 'نموذج جديد';
  $('f_slug').value = d ? d.slug : ''; $('f_slug').disabled = !!d;
  $('f_name').value = d ? d.name : '';
  $('f_short').value = d ? (d.short || '') : '';
  $('f_city').value = d ? (d.city || '') : '';
  $('f_bot').value = d ? (d.bot || '') : '';
  $('f_icon').value = d ? (d.icon || '') : '';
  $('f_sort').value = d ? (d.sort || 0) : 0;
  $('f_hello').value = d ? (d.hello || '') : '';
  $('f_chips').value = d ? (d.chips || []).join('\\n') : '';
  $('f_facts').value = d ? (d.facts || []).join('\\n') : '';
  $('f_source').value = d ? (d.source || '') : '';
  $('f_info').value = d ? (d.info || '') : '';
  $('f_name').focus();
}
$('addDemoBtn').addEventListener('click', function(){ openDemoForm(null); });
$('cancelDemoBtn').addEventListener('click', function(){ $('demoForm').hidden = true; });
$('saveDemoBtn').addEventListener('click', function(){
  $('demoErr').textContent = '';
  var lines = function(id){ return $(id).value.split('\\n').map(function(x){ return x.trim(); }).filter(Boolean); };
  var body = {
    slug: $('f_slug').value.trim(), name: $('f_name').value.trim(), short: $('f_short').value.trim(),
    city: $('f_city').value.trim(), bot: $('f_bot').value.trim(), icon: $('f_icon').value.trim(),
    sort: +$('f_sort').value || 0, hello: $('f_hello').value.trim(),
    chips: lines('f_chips'), facts: lines('f_facts'), source: $('f_source').value.trim(), info: $('f_info').value
  };
  api('/api/admin/demos', { method:'POST', body: body })
    .then(function(){ $('demoForm').hidden = true; loadDemos(); })
    .catch(function(e){ $('demoErr').textContent = e.message; });
});
$('importBtn').addEventListener('click', function(){
  var s = $('importSel').value;
  if (!s) return;
  api('/api/admin/demos/import', { method:'POST', body:{ slug: s } })
    .then(loadDemos).catch(function(e){ alert(e.message); });
});
// الباقات والمميزات
function loadContent(){
  return api('/api/admin/content').then(function(j){
    S.pricing = j.pricing; S.benefits = j.benefits; renderContent();
  });
}
function renderContent(){
  var h = '';
  for (var i = 0; i < S.pricing.plans.length; i++){
    var p = S.pricing.plans[i];
    h += '<div class="card plan-ed"><h2>الباقة ' + (i + 1) + '</h2>'
      + '<div class="grid2">'
      + '<label>الاسم<input data-pi="' + i + '" data-pf="name" value="' + esc(p.name) + '"></label>'
      + '<label>سعر التجهيز (ر.س)<input data-pi="' + i + '" data-pf="setup" value="' + esc(p.setup) + '"></label>'
      + '<label>الاشتراك الشهري (ر.س)<input data-pi="' + i + '" data-pf="monthly" value="' + esc(p.monthly) + '"></label>'
      + '<label class="chk"><input type="checkbox" data-pi="' + i + '" data-pf="featured"' + (p.featured ? ' checked' : '') + '> باقة مميزة (الأكثر طلباً)</label>'
      + '</div>'
      + '<label>ما تشمله الباقة (سطر لكل ميزة)<textarea data-pi="' + i + '" data-pf="features" rows="4">' + esc((p.features || []).join('\\n')) + '</textarea></label>'
      + '</div>';
  }
  $('pricingEd').innerHTML = h;
  var hb = '';
  for (var j2 = 0; j2 < S.benefits.cards.length; j2++){
    var c = S.benefits.cards[j2];
    var opts = '';
    var iconNames = { moon:'الإتاحة 24 ساعة', clipboard:'الطلبات', chat:'المحادثة', cart:'المتجر', calendar:'الحجوزات', bell:'التذكيرات' };
    for (var key in iconNames) opts += '<option value="' + key + '"' + (c.icon === key ? ' selected' : '') + '>' + iconNames[key] + '</option>';
    hb += '<div class="card plan-ed"><h2>الميزة ' + (j2 + 1) + '</h2>'
      + '<div class="grid2">'
      + '<label>العنوان<input data-bi="' + j2 + '" data-bf="title" value="' + esc(c.title) + '"></label>'
      + '<label>الأيقونة<select data-bi="' + j2 + '" data-bf="icon">' + opts + '</select></label>'
      + '</div>'
      + '<label>الوصف<textarea data-bi="' + j2 + '" data-bf="text" rows="3">' + esc(c.text) + '</textarea></label>'
      + '</div>';
  }
  $('benefitsEd').innerHTML = hb;
  document.querySelectorAll('[data-pf]').forEach(function(el){ el.addEventListener('change', syncPlan); });
  document.querySelectorAll('[data-bf]').forEach(function(el){ el.addEventListener('change', syncBenefit); });
}
function syncPlan(el){
  var i = +el.getAttribute('data-pi'), f = el.getAttribute('data-pf'), p = S.pricing.plans[i];
  if (f === 'featured') p.featured = el.checked; else p[f] = el.value;
}
function syncBenefit(el){
  var i = +el.getAttribute('data-bi'), f = el.getAttribute('data-bf');
  S.benefits.cards[i][f] = el.value;
}
$('saveContentBtn').addEventListener('click', function(){
  $('contentErr').textContent = '';
  var payload = { pricing: { plans: S.pricing.plans.map(function(p){
    return { name: p.name, setup: p.setup, monthly: p.monthly, featured: !!p.featured, features: String(p.features || '').split('\\n').map(function(x){ return x.trim(); }).filter(Boolean) };
  }) }, benefits: { cards: S.benefits.cards } };
  api('/api/admin/content', { method:'PUT', body: payload })
    .then(function(){ $('contentErr').style.color = '#14B8A6'; $('contentErr').textContent = 'تم الحفظ ✓'; setTimeout(function(){ $('contentErr').textContent = ''; $('contentErr').style.color = ''; }, 2500); })
    .catch(function(e){ $('contentErr').textContent = e.message; });
});
// الإحصائيات
function loadStats(){
  $('statsBox').textContent = 'جارٍ التحميل…';
  api('/api/admin/stats').then(function(j){
    var s = j.stats;
    var h = '<div class="stat3">'
      + '<div class="card"><span class="muted">اليوم</span><b>' + s.today + '</b></div>'
      + '<div class="card"><span class="muted">أمس</span><b>' + s.yesterday + '</b></div>'
      + '<div class="card"><span class="muted">آخر 7 أيام</span><b>' + s.week + '</b></div>'
      + '</div>';
    h += '<div class="card"><table class="tbl"><thead><tr><th>النشاط</th><th>اليوم</th><th>آخر 7 أيام</th></tr></thead><tbody>';
    if (!s.perDemo.length) h += '<tr><td colspan="3" class="muted">لا توجد محادثات مسجلة بعد. العد يبدأ من تفعيل اللوحة.</td></tr>';
    for (var i = 0; i < s.perDemo.length; i++){
      var d = s.perDemo[i];
      h += '<tr><td>' + esc(d.label) + '</td><td>' + d.today + '</td><td>' + d.week + '</td></tr>';
    }
    h += '</tbody></table><p class="muted">الأرقام محسوبة بتوقيت UTC.</p></div>';
    $('statsBox').innerHTML = h;
  }).catch(function(e){ $('statsBox').textContent = e.message; });
}
// الإقلاع
api('/api/admin/me').then(function(j){
  if (j.authenticated) enterApp(); else showLogin();
}).catch(function(){ showLogin(); });
</script>
</body>
</html>`;
  return new Response(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8", "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow", "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "content-security-policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    },
  });
}

// ---- الموجِّه ----
export async function handleAdmin(request, env, url) {
  const method = request.method;
  let path = url.pathname;
  if (path.length > 1) path = path.replace(/\/+$/, "");
  try {
    if (path === "/admin" && method === "GET") return adminPage();
    if (path === "/api/admin/me" && method === "GET") {
      const authed = env.DB ? await authSession(request, env.DB) : false;
      return jsonR({ authenticated: authed });
    }
    if (path === "/api/admin/login" && method === "POST") {
      if (request.headers.get("x-rdz-admin") !== "1") return jsonR({ error: "طلب غير صالح." }, 403);
      return await login(request, env);
    }
    if (path === "/api/admin/logout" && method === "POST") return await logout(request, env);

    const db = env.DB;
    if (!db) return jsonR({ error: "قاعدة البيانات غير مربوطة لهذا المشروع." }, 503);
    if (!(await authSession(request, db))) return jsonR({ error: "انتهت الجلسة. سجّل الدخول من جديد." }, 401);
    if (method !== "GET" && request.headers.get("x-rdz-admin") !== "1") return jsonR({ error: "طلب غير صالح." }, 403);
    await ensureTables(db);

    if (path === "/api/admin/demos" && method === "GET") {
      const rows = await db.prepare("SELECT * FROM rdz_demos ORDER BY sort, slug").all();
      const have = new Set((rows.results || []).map((r) => r.slug));
      return jsonR({ ok: true, demos: (rows.results || []).map(demoRowToObj), importable: ASSET_DEMO_SLUGS.filter((s) => !have.has(s)) });
    }
    if (path === "/api/admin/demos" && method === "POST") {
      const b = await readJson(request);
      const v = validateDemo(b);
      if (v.error) return jsonR({ error: v.error }, 400);
      await upsertDemo(db, v);
      return jsonR({ ok: true, slug: v.slug });
    }
    if (path === "/api/admin/demos/import" && method === "POST") {
      const b = await readJson(request);
      const slug = String(b.slug || "").trim().toLowerCase();
      if (!DEMO_SLUG.test(slug) || !ASSET_DEMO_SLUGS.includes(slug)) return jsonR({ error: "النموذج غير موجود في النماذج المرفقة." }, 400);
      const r = await env.ASSETS.fetch(new Request(new URL("/demos/" + slug + ".json", url.toString())));
      if (!r.ok) return jsonR({ error: "تعذر قراءة النموذج المرفق." }, 404);
      const d = await r.json();
      const v = validateDemo({ ...d, slug });
      if (v.error) return jsonR({ error: v.error }, 400);
      await upsertDemo(db, v);
      return jsonR({ ok: true, slug });
    }
    const del = path.match(/^\/api\/admin\/demos\/([a-z0-9-]{2,60})$/);
    if (del && method === "DELETE") {
      await db.prepare("DELETE FROM rdz_demos WHERE slug = ?").bind(del[1]).run();
      return jsonR({ ok: true, deleted: del[1] });
    }
    if (path === "/api/admin/content" && method === "GET") {
      const rows = await db.prepare("SELECT k, v FROM rdz_content WHERE k IN ('pricing','benefits')").all();
      const out = { pricing: DEFAULT_PRICING, benefits: DEFAULT_BENEFITS };
      for (const r of rows.results || []) {
        if (r.k === "pricing") out.pricing = safeJson(r.v, out.pricing);
        if (r.k === "benefits") out.benefits = safeJson(r.v, out.benefits);
      }
      return jsonR({ ok: true, pricing: out.pricing, benefits: out.benefits });
    }
    if (path === "/api/admin/content" && method === "PUT") {
      const b = await readJson(request);
      const p = validPlans(b?.pricing?.plans);
      if (!p) return jsonR({ error: "بيانات الباقات غير صالحة." }, 400);
      const bf = validBenefits(b?.benefits?.cards);
      if (!bf) return jsonR({ error: "بيانات المميزات غير صالحة." }, 400);
      const nowIso = new Date().toISOString();
      await db.prepare("INSERT INTO rdz_content (k, v, updated_at) VALUES ('pricing', ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at").bind(JSON.stringify(p), nowIso).run();
      await db.prepare("INSERT INTO rdz_content (k, v, updated_at) VALUES ('benefits', ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at").bind(JSON.stringify(bf), nowIso).run();
      return jsonR({ ok: true });
    }
    if (path === "/api/admin/stats" && method === "GET") return jsonR({ ok: true, stats: await getStats(db) });

    return jsonR({ error: "not_found" }, 404);
  } catch (e) {
    return jsonR({ error: "خطأ غير متوقع: " + String((e && e.message) || e).slice(0, 140) }, 500);
  }
}
