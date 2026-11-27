// admin-panel.mjs — نقطة الدخول الموحدة للوحة تحكم «رد ذكي» (www.raddzaki.com/admin)
// الحالة: منشور Nov 27 2026. الكود الفعلي في admin-core.mjs (الجلسات والإحصائيات والمحتوى) و admin-ui.mjs (الصفحة والموجّه).
export { handleAdmin } from "./admin-ui.mjs";
export { serveHome, bumpStats } from "./admin-core.mjs";
