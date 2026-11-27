// admin-panel.mjs — نقطة الدخول الموحدة للوحة تحكم «رد ذكي» (www.raddzaki.com/admin)
// الكود الفعلي: admin-core.mjs (الجلسات والإحصائيات والمحتوى والصفحة الرئيسية) و admin-ui.mjs (صفحة اللوحة والموجّه).
export { handleAdmin } from "./admin-ui.mjs";
export { serveHome, bumpStats } from "./admin-core.mjs";
