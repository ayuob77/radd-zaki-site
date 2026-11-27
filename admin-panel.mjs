// admin-panel.mjs — نقطة الدخول الموحدة للوحة تحكم «رد ذكي» (www.raddzaki.com/admin)
// serveHome و bumpStats من admin-core.mjs. handleAdmin يمر عبر admin-ui.mjs مع طبقة
// إصلاح تشغيلية: تصحيح أسطر السلاسل النصية المكسورة في سكربت صفحة اللوحة قبل إرسالها
// (كسر ترميز داخل القالب الحرفي في admin-ui.mjs يوقف سكربت الصفحة بالكامل).
export { serveHome, bumpStats } from "./admin-core.mjs";
import { handleAdmin as handleAdminInner } from "./admin-ui.mjs";

const NL = String.fromCharCode(10);           // سطر جديد فعلي داخل نص الصفحة
const BS_N = String.fromCharCode(92) + "n";   // تسلسل \n الصحيح لكود المتصفح

export async function handleAdmin(request, env, url) {
  const res = await handleAdminInner(request, env, url);
  const ct = (res.headers.get("content-type") || "");
  if (!ct.includes("text/html")) return res;
  let html = await res.text();
  html = html.split("join('" + NL + "')").join("join('" + BS_N + "')");
  html = html.split("split('" + NL + "')").join("split('" + BS_N + "')");
  return new Response(html, { status: res.status, headers: res.headers });
}
