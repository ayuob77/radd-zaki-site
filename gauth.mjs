// gauth.mjs — «Sign in with Google» for Radd Zaki Admin Panel.
// WebCrypto + fetch only (Cloudflare Workers / Pages / Node 20).
// Allowed owner emails are stored ONLY as SHA-256 hex digests (no plaintext personal emails in public repo).

export const GOOGLE_CLIENT_ID = "874308744707-u0m3raugom6vrs465anpq6or4vnhnhc3.apps.googleusercontent.com";
export const ALLOWED_EMAIL_HASHES = [
  "e2cfbe1966d70f41c524aceceeafadf120328a5da5092ecf6f3523d077a7464a",
  "1bd4332da84c63f0cd88aa27576dede4efc39fd0744e32e312306a309b5c1117",
  "67dc13289f7ab53de749d564657c53aa94878d62f3db66fb55e7f1b6e696cd6a",
];
export const HUB_URL = "https://ayoub-signin.sites.tab.bot/";
const ISS = ["accounts.google.com", "https://accounts.google.com"];
const JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const NONCE_COOKIE = "__Host-gnonce";

// Lifetime sliding sessions (~10y stored expiry, 400d browser cookie max renewed on each visit)
export const LIFETIME_DAYS = 3650;
export const LIFETIME_MAX_AGE = 34560000;

const te = new TextEncoder();

function bytesToHex(u8) {
  let s = "";
  for (let i = 0; i < u8.length; i++) s += u8[i].toString(16).padStart(2, "0");
  return s;
}

const b64uDec = (s) => {
  s = String(s).replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
};

const b64uEnc = (u8) => {
  let s = "";
  const u = u8 instanceof Uint8Array ? u8 : new Uint8Array(u8);
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const jsonPart = (s) => JSON.parse(new TextDecoder().decode(b64uDec(s)));

export const normEmail = (e) => String(e || "").trim().toLowerCase();

function safeEq(a, b) {
  const sa = String(a || "");
  const sb = String(b || "");
  if (sa.length !== sb.length || sa.length === 0) return false;
  let x = 0;
  for (let i = 0; i < sa.length; i++) x |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  return x === 0;
}

export async function emailSha256(email) {
  const d = await crypto.subtle.digest("SHA-256", te.encode(normEmail(email)));
  return bytesToHex(new Uint8Array(d));
}

export function isAllowedHash(hash) {
  const h = String(hash || "").trim().toLowerCase();
  if (!h) return false;
  let match = false;
  for (const allowed of ALLOWED_EMAIL_HASHES) {
    if (safeEq(h, allowed)) match = true;
  }
  return match;
}

export async function isAllowedEmail(email) {
  return isAllowedHash(await emailSha256(email));
}

let _jwks = { keys: null, until: 0 };
async function googleKeys(force = false, fetchImpl = fetch) {
  if (!force && _jwks.keys && Date.now() < _jwks.until) return _jwks.keys;
  const r = await fetchImpl(JWKS_URL, { cf: { cacheTtl: 3600 } });
  if (!r.ok) throw new Error("google_jwks_" + r.status);
  const j = await r.json();
  const m = /max-age=(\d+)/.exec(r.headers.get("cache-control") || "");
  _jwks = { keys: j.keys || [], until: Date.now() + Math.min(6 * 3600, m ? +m[1] : 3600) * 1000 };
  return _jwks.keys;
}

export class GAuthError extends Error {
  constructor(code, msg) {
    super(msg || code);
    this.code = code;
  }
}

export async function verifyGoogleIdToken(token, opts = {}) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) throw new GAuthError("malformed");
  let header, payload;
  try {
    header = jsonPart(parts[0]);
    payload = jsonPart(parts[1]);
  } catch {
    throw new GAuthError("malformed");
  }
  if (header.alg !== "RS256" || !header.kid) throw new GAuthError("bad_alg");
  let keys = opts.jwks || (await googleKeys(false, opts.fetchImpl));
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk && !opts.jwks) {
    keys = await googleKeys(true, opts.fetchImpl);
    jwk = keys.find((k) => k.kid === header.kid);
  }
  if (!jwk) throw new GAuthError("unknown_key");
  const key = await crypto.subtle.importKey(
    "jwk",
    { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );
  const ok = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    key,
    b64uDec(parts[2]),
    te.encode(parts[0] + "." + parts[1])
  );
  if (!ok) throw new GAuthError("bad_signature");
  const now = Math.floor((opts.now || Date.now()) / 1000);
  if (!ISS.includes(payload.iss)) throw new GAuthError("bad_iss");
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes(GOOGLE_CLIENT_ID)) throw new GAuthError("bad_aud");
  if (!(payload.exp > now - 60)) throw new GAuthError("expired");
  if (payload.iat && payload.iat > now + 300) throw new GAuthError("bad_iat");
  if (!opts.nonce || payload.nonce !== opts.nonce) throw new GAuthError("bad_nonce");
  if (payload.email_verified !== true && payload.email_verified !== "true") {
    throw new GAuthError("email_not_verified");
  }
  const email = normEmail(payload.email);
  const emailHash = await emailSha256(email);
  if (!isAllowedHash(emailHash)) {
    throw new GAuthError("not_allowed", "هذا الحساب غير مسموح له بالدخول.");
  }
  return { email, emailHash, sub: payload.sub, name: payload.name || "" };
}

export function getCookie(req, name) {
  const h = req.headers.get("cookie") || "";
  for (const part of h.split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i) === name) return decodeURIComponent(part.slice(i + 1));
  }
  return null;
}

export function cookie(name, value, maxAge) {
  return `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

export function sameOrigin(req) {
  const u = new URL(req.url);
  const o = req.headers.get("origin");
  if (o) return o === u.origin;
  const sfs = req.headers.get("sec-fetch-site");
  return !sfs || sfs === "same-origin" || sfs === "none";
}

const safeNext = (n, dflt) =>
  typeof n === "string" && n.startsWith("/") && !n.startsWith("//") && !n.includes("\\") ? n : dflt;

export async function handleGoogleAuth(req, opts) {
  const url = new URL(req.url);
  const P = opts.prefix.replace(/\/$/, "");
  if (!url.pathname.startsWith(P + "/")) return null;
  const sub = url.pathname.slice(P.length);
  const dflt = opts.defaultNext || "/admin";

  if (sub === "/start" && req.method === "GET") {
    const nonce = b64uEnc(crypto.getRandomValues(new Uint8Array(18)));
    const next = safeNext(url.searchParams.get("next"), dflt);
    const ret = `${url.origin}${P}/return`;
    const hub = `${HUB_URL}?r=${encodeURIComponent(ret)}&n=${encodeURIComponent(nonce)}`;
    const h = new Headers({
      location: hub,
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
    });
    h.append("set-cookie", cookie(NONCE_COOKIE, `${nonce}|${next}`, 900));
    return new Response(null, { status: 302, headers: h });
  }

  if (sub === "/return" && req.method === "GET") {
    return new Response(RETURN_HTML(`${P}/verify`, `${P}/start`), {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "referrer-policy": "no-referrer",
        "x-frame-options": "DENY",
        "x-robots-tag": "noindex, nofollow",
      },
    });
  }

  if (sub === "/verify" && req.method === "POST") {
    const J = (o, s = 200, extra = []) => {
      const h = new Headers({
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        "x-robots-tag": "noindex, nofollow",
      });
      for (const c of extra) h.append("set-cookie", c);
      return new Response(JSON.stringify(o), { status: s, headers: h });
    };
    if (!sameOrigin(req)) return J({ ok: false, error: "bad_origin" }, 403);
    const nc = getCookie(req, NONCE_COOKIE) || "";
    const [nonce, nextC] = nc.split("|");
    const clear = cookie(NONCE_COOKIE, "", 0);
    let b = {};
    try {
      b = await req.json();
    } catch {}
    let who;
    try {
      who = await verifyGoogleIdToken(b.credential, { nonce });
    } catch (e) {
      const code = e.code || "error";
      const msg =
        code === "not_allowed"
          ? "هذا الحساب غير مسموح له بالدخول إلى لوحة الإدارة."
          : code === "bad_nonce"
          ? "انتهت صلاحية محاولة الدخول، جرّب مرة ثانية."
          : "تعذّر التحقق من حساب Google، جرّب مرة ثانية.";
      return J({ ok: false, error: code, message: msg }, code === "not_allowed" ? 403 : 401, [clear]);
    }
    const next = safeNext(nextC, dflt);
    const out = (await opts.issue(req, { email: who.email, emailHash: who.emailHash, next })) || {};
    return J(
      { ok: true, next: safeNext(out.next, next), store: out.store || null },
      200,
      [clear, ...(out.cookies || [])]
    );
  }

  return null;
}

export const RETURN_HTML = (verifyPath, startPath) => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow"><title>جاري الدخول…</title>
<style>body{font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;background:#0A0F1F;color:#F6F4EF;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0}.c{background:#0B1226;border:1px solid rgba(148,163,184,.18);padding:28px;border-radius:16px;max-width:360px;text-align:center}a{color:#14B8A6;display:inline-block;margin-top:12px}</style></head>
<body><div class="c"><p id="m">جاري التحقق من حساب Google…</p></div><script>
(function(){var h=new URLSearchParams(location.hash.slice(1));var cred=h.get("gcred");history.replaceState(null,"",location.pathname);var m=document.getElementById("m");
function fail(t){m.innerHTML="";m.textContent=t;var a=document.createElement("a");a.href=${JSON.stringify(startPath)};a.textContent="حاول مرة ثانية";m.appendChild(document.createElement("br"));m.appendChild(a);}
if(!cred){fail(h.get("gerr")||"لم يصل رد من Google.");return;}
fetch(${JSON.stringify(verifyPath)},{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({credential:cred})}).then(function(r){return r.json()}).then(function(j){
if(!j.ok){fail(j.message||"رفض الدخول");return;}
if(j.store){for(var k in j.store){try{localStorage.setItem(k,j.store[k])}catch(e){}}}
location.replace(j.next||"/admin");}).catch(function(){fail("تعذّر الاتصال، جرّب مرة ثانية.")});})();
</script></body></html>`;
