// admin-core.mjs — Radd Zaki (www.raddzaki.com) Admin Core, Auth, D1 Storage & Dynamic Home Renderer.
// ZERO hardcoded passwords, secrets, or personal emails.
// Uses dedicated raddzaki_site_* tables (+ existing rdz_demos & kv for live demos/stats).

import {
  LIFETIME_DAYS,
  LIFETIME_MAX_AGE,
  getCookie,
  isAllowedHash,
  sameOrigin,
} from "./gauth.mjs";

export { LIFETIME_DAYS, LIFETIME_MAX_AGE, getCookie, sameOrigin };

export const ADMIN_COOKIE = "rdz_admin_session";
const PBKDF2_ITERATIONS = 100000;
const RATE_MAX = 10;
const RATE_WINDOW_MS = 15 * 60 * 1000;
export const DEMO_SLUG = /^[a-z0-9-]{2,60}$/;

export const ASSET_DEMO_SLUGS = [
  "access-institute","al-awlaqi-cars","al-raebi-motors","alaelah-supermarket","alanidah-seafood-restaurant",
  "alaqeeq-events-hall","alemad-royal-broast","alkaf-aldhahabi-jewelry","alkhair-furniture-center",
  "alkhaleej-international-hospital","almumayaz-perfumes-incense","alnaqib-smartphones","alraqi-mobiles",
  "alrashad-private-schools","alrawdah-hospital","alsharif-furniture-taiz","alshumairi-restaurants",
  "altaawun-hospital","alwafi-pharmacy","alwakeel-gold-bank","alzaghrouri-herbs","alzamalah-specialist-hospital",
  "best-one-shoes","bin-mahyoub-furniture-market","bin-salman-gold-jewelry","dakka","dr-ezaldeen-alshaibani-hospital",
  "galaxy-cake-taiz","heart-kidney-center","hollywood-smile-dental-clinic","jamahir-electronics",
  "jawharat-taiz-hotel-suites","jawharat-taiz-mall","lady-rose","leader-juices","liwan-alarab",
  "mali-american-institute-taiz","marriott-hypermarket","mobile-solar-world","najm-sharjah-motors",
  "najm-taiz-real-estate","new-mart","noah-rassam-taiz-market","one-thousand-plus","qaat-taiz",
  "saba-private-school","sama-taiz-real-estate","taif-albaroti","taiz-international-motors",
  "taiz-model-hospital","taiz-shabab-clothing","taj-mall-taiz","ust-taiz-branch",
  "wafi-renewable-energy","yemen-academic-hospital"
];

export const BIZ_NAMES = {
  restaurant: "مطعم ومطبخ السعيدة",
  clinic: "مجمع الابتسامة لطب الأسنان",
  store: "محل أناقة للأزياء",
  home: "الصفحة الرئيسية",
};

export const ICONS = {
  moon: "M233.54,142.23a8,8,0,0,0-8-2,88.08,88.08,0,0,1-109.8-109.8,8,8,0,0,0-10-10,104.84,104.84,0,0,0-52.91,37A104,104,0,0,0,136,224a103.09,103.09,0,0,0,62.52-20.88,104.84,104.84,0,0,0,37-52.91A8,8,0,0,0,233.54,142.23ZM188.9,190.34A88,88,0,0,1,65.66,67.11a89,89,0,0,1,31.4-26A106,106,0,0,0,96,56,104.11,104.11,0,0,0,200,160a106,106,0,0,0,14.92-1.06A89,89,0,0,1,188.9,190.34Z",
  clipboard: "M72,104a8,8,0,0,1,8-8h96a8,8,0,0,1,0,16H80A8,8,0,0,1,72,104Zm8,40h96a8,8,0,0,0,0-16H80a8,8,0,0,0,0,16ZM232,56V208a8,8,0,0,1-11.58,7.15L192,200.94l-28.42,14.21a8,8,0,0,1-7.16,0L128,200.94,99.58,215.15a8,8,0,0,1-7.16,0L64,200.94,35.58,215.15A8,8,0,0,1,24,208V56A16,16,0,0,1,40,40H216A16,16,0,0,1,232,56Zm-16,0H40V195.06l20.42-10.22a8,8,0,0,1,7.16,0L96,199.06l28.42-14.22a8,8,0,0,1,7.16,0L160,199.06l28.42-14.22a8,8,0,0,1,7.16,0L216,195.06Z",
  chat: "M184,89.57V84c0-25.08-37.83-44-88-44S8,58.92,8,84v40c0,20.89,26.25,37.49,64,42.46V172c0,25.08,37.83,44,88,44s88-18.92,88-44V132C248,111.3,222.58,94.68,184,89.57ZM232,132c0,13.22-30.79,28-72,28-3.73,0-7.43-.13-11.08-.37C170.49,151.77,184,139,184,124V105.74C213.87,110.19,232,122.27,232,132ZM72,150.25V126.46A183.74,183.74,0,0,0,96,128a183.74,183.74,0,0,0,24-1.54v23.79A163,163,0,0,1,96,152,163,163,0,0,1,72,150.25Zm96-40.32V124c0,8.39-12.41,17.4-32,22.87V123.5C148.91,120.37,159.84,115.71,168,109.93ZM96,56c41.21,0,72,14.78,72,28s-30.79,28-72,28S24,97.22,24,84,54.79,56,96,56ZM24,124V109.93c8.16,5.78,19.09,10.44,32,13.57v23.37C36.41,141.4,24,132.39,24,124Zm64,48v-4.17c2.63.1,5.29.17,8,.17,3.88,0,7.67-.13,11.39-.35A121.92,121.92,0,0,0,120,171.41v23.46C100.41,189.4,88,180.39,88,172Zm48,26.25V174.4a179.48,179.48,0,0,0,24,1.6,183.74,183.74,0,0,0,24-1.54v23.79a165.45,165.45,0,0,1-48,0Zm64-3.38V171.5c12.91-3.13,23.84-7.79,32-13.57V172C232,180.39,219.59,189.4,200,194.87Z",
  cart: "M230.14,58.87A8,8,0,0,0,224,56H62.68L56.6,22.57A8,8,0,0,0,48.73,16H24a8,8,0,0,0,0,16h18L67.56,172.29a24,24,0,0,0,5.33,11.27,28,28,0,1,0,44.4,8.44h45.42A27.75,27.75,0,0,0,160,204a28,28,0,1,0,28-28H91.17a8,8,0,0,1-7.87-6.57L80.13,152h116a24,24,0,0,0,23.61-19.71l12.16-66.86A8,8,0,0,0,230.14,58.87ZM104,204a12,12,0,1,1-12-12A12,12,0,0,1,104,204Zm96,0a12,12,0,1,1-12-12A12,12,0,0,1,200,204Zm4-74.57A8,8,0,0,1,196.1,136H77.22L65.59,72H214.41Z",
  calendar: "M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM72,48v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80H48V48ZM208,208H48V96H208V208Zm-38.34-85.66a8,8,0,0,1,0,11.32l-48,48a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L116,164.69l42.34-42.35A8,8,0,0,1,169.66,122.34Z",
  bell: "M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216ZM48,184c7.7-13.24,16-43.92,16-80a64,64,0,1,1,128,0c0,36.05,8.28,66.73,16,80Z",
  check: "M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z",
  sparkle: "M208,144a15.78,15.78,0,0,1-10.42,14.94L146,178l-19,51.62a15.92,15.92,0,0,1-29.88,0L78,178l-51.62-19a15.92,15.92,0,0,1,0-29.88L78,110l19-51.62a15.92,15.92,0,0,1,29.88,0L146,110l51.62,19A15.78,15.78,0,0,1,208,144ZM152,48h16V64a8,8,0,0,0,16,0V48h16a8,8,0,0,0,0-16H184V16a8,8,0,0,0-16,0V32H152a8,8,0,0,0,0,16Zm88,32h-8V72a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16h8v8a8,8,0,0,0,16,0V96h8a8,8,0,0,0,0-16Z",
  telegram: "M228.88,26.19a9,9,0,0,0-9.16-1.57L17.06,103.93a14.22,14.22,0,0,0,2.43,27.21L72,141.45V200a15.92,15.92,0,0,0,10,14.83,15.91,15.91,0,0,0,17.51-3.73l25.32-26.26L165,220a15.88,15.88,0,0,0,10.51,4,16.3,16.3,0,0,0,5-.79,15.85,15.85,0,0,0,10.67-11.63L231.77,35A9,9,0,0,0,228.88,26.19Zm-61.14,36L78.15,126.35l-49.6-9.73ZM88,200V152.52l24.79,21.74Zm87.53,8L92.85,135.5l119-85.29Z",
  whatsapp: "M187.58,144.84l-32-16a8,8,0,0,0-8,.5l-14.69,9.8a40.55,40.55,0,0,1-16-16l9.8-14.69a8,8,0,0,0,.5-8l-16-32A8,8,0,0,0,104,64a40,40,0,0,0-40,40,88.1,88.1,0,0,0,88,88,40,40,0,0,0,40-40A8,8,0,0,0,187.58,144.84ZM152,176a72.08,72.08,0,0,1-72-72A24,24,0,0,1,99.29,80.46l11.48,23L101,118a8,8,0,0,0-.73,7.51,56.47,56.47,0,0,0,30.15,30.15A8,8,0,0,0,138,155l14.61-9.74,23,11.48A24,24,0,0,1,152,176ZM128,24A104,104,0,0,0,36.18,176.88L24.83,210.93a16,16,0,0,0,20.24,20.24l34.05-11.35A104,104,0,1,0,128,24Zm0,192a87.87,87.87,0,0,1-44.06-11.81,8,8,0,0,0-6.54-.67L40,216,52.47,178.6a8,8,0,0,0-.66-6.54A88,88,0,1,1,128,216Z",
  megaphone: "M248,120a48.05,48.05,0,0,0-48-48H160.2c-2.91-.17-53.62-3.74-101.91-44.24A16,16,0,0,0,32,40V200a16,16,0,0,0,26.29,12.25c37.77-31.68,77-40.76,93.71-43.3v31.72A16,16,0,0,0,159.12,214l11,7.33A16,16,0,0,0,194.5,212l11.77-44.36A48.07,48.07,0,0,0,248,120ZM48,199.93V40h0c42.81,35.91,86.63,45,104,47.24v65.48C134.65,155,90.84,164.07,48,199.93Zm131,8,0,.11-11-7.33V168h21.6ZM200,152H168V88h32a32,32,0,1,1,0,64Z",
  mail: "M224,48H32a8,8,0,0,0-8,8V192a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A8,8,0,0,0,224,48ZM203.43,64,128,133.15,52.57,64ZM216,192H40V74.19l82.59,75.71a8,8,0,0,0,10.82,0L216,74.19V192Z",
  clock: "M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm64-88a8,8,0,0,1-8,8H128a8,8,0,0,1-8-8V72a8,8,0,0,1,16,0v48h48A8,8,0,0,1,192,128Z",
  chatdots: "M140,128a12,12,0,1,1-12-12A12,12,0,0,1,140,128ZM84,116a12,12,0,1,0,12,12A12,12,0,0,0,84,116Zm88,0a12,12,0,1,0,12,12A12,12,0,0,0,172,116Zm60,12A104,104,0,0,1,79.12,219.82L45.07,231.17a16,16,0,0,1-20.24-20.24l11.35-34.05A104,104,0,1,1,232,128Zm-16,0A88,88,0,1,0,51.81,172.06a8,8,0,0,1,.66,6.54L40,216,77.4,203.53a7.85,7.85,0,0,1,2.53-.42,8,8,0,0,1,4,1.08A88,88,0,0,0,216,128Z",
  arrowDown: "M205.66,149.66l-72,72a8,8,0,0,1-11.32,0l-72-72a8,8,0,0,1,11.32-11.32L120,196.69V40a8,8,0,0,1,16,0V196.69l58.34-58.35a8,8,0,0,1,11.32,11.32Z",
  gift: "M216,72H180.92c.39-.33.79-.65,1.17-1A29.53,29.53,0,0,0,192,49.57,32.62,32.62,0,0,0,158.44,16,29.53,29.53,0,0,0,137,25.91a54.94,54.94,0,0,0-9,14.48,54.94,54.94,0,0,0-9-14.48A29.53,29.53,0,0,0,97.56,16,32.62,32.62,0,0,0,64,49.57,29.53,29.53,0,0,0,73.91,71c.38.33.78.65,1.17,1H40A16,16,0,0,0,24,88v32a16,16,0,0,0,16,16v64a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V136a16,16,0,0,0,16-16V88A16,16,0,0,0,216,72ZM149,36.51a13.69,13.69,0,0,1,10-4.5h.49A16.62,16.62,0,0,1,176,49.08a13.69,13.69,0,0,1-4.5,10c-9.49,8.4-25.24,11.36-35,12.4C137.7,60.89,141,45.5,149,36.51Zm-64.09.36A16.63,16.63,0,0,1,96.59,32h.49a13.69,13.69,0,0,1,10,4.5c8.39,9.48,11.35,25.2,12.39,34.92-9.72-1-25.44-4-34.92-12.39a13.69,13.69,0,0,1-4.5-10A16.6,16.6,0,0,1,84.87,36.87ZM40,88h80v32H40Zm16,48h64v64H56Zm144,64H136V136h64Zm16-80H136V88h80v32Z",
  card: "M224,48H32A16,16,0,0,0,16,64V192a16,16,0,0,0,16,16H224a16,16,0,0,0,16-16V64A16,16,0,0,0,224,48Zm0,16V88H32V64Zm0,128H32V104H224v88Zm-16-24a8,8,0,0,1-8,8H168a8,8,0,0,1,0-16h32A8,8,0,0,1,208,168Zm-64,0a8,8,0,0,1-8,8H120a8,8,0,0,1,0-16h16A8,8,0,0,1,144,168Z",
};

export const DEFAULT_SITE = {
  announcement: {
    enabled: false,
    text: "",
    link_text: "",
    link_url: "",
  },
  hero: {
    badge: "ذكاء اصطناعي بالعربي للمحلات والمطاعم والعيادات",
    title_prefix: "مساعد ذكي يرد على زبائنك",
    title_accent: "24 ساعة",
    lead: "يجاوب على أسئلة الأسعار والمواعيد والتوصيل، ويستقبل الطلبات والحجوزات وأنت نايم — بلهجة قريبة من زبونك.",
    primary_cta_text: "جرّب العرض الحي",
    primary_cta_href: "#demo",
    secondary_cta_text: "الباقات والأسعار",
    secondary_cta_href: "#pricing",
    trust_items: [
      "يرد 24 ساعة",
      "بلهجة قريبة من زبونك",
      "طلبات وحجوزات",
    ],
  },
  benefits_head: {
    pill: "المميزات",
    title: "ليش تحتاجه؟",
  },
  benefits: [
    {
      icon: "moon",
      title: "ما تضيّع زبون",
      text: "يرد في نص الليل وأيام الإجازات وأوقات الزحمة، والزبون ما ينتظر ولا يروح للمنافس.",
    },
    {
      icon: "clipboard",
      title: "يستقبل الطلبات والحجوزات",
      text: "يجمع الأصناف والكمية والاسم والعنوان أو الموعد، ويحسب المجموع لما تحدد أسعارك، ويحفظ كل طلب برقم.",
    },
    {
      icon: "chat",
      title: "أرخص من موظف",
      text: "بأقل من تكلفة موظف بدوام جزئي، يرد على مئات الأسئلة المكررة ويريحك منها.",
    },
  ],
  ops: {
    pill: "جديد",
    title: "طلبات، حجوزات، ومتابعة",
    cards: [
      {
        icon: "cart",
        title: "الطلب يوصلك جاهز",
        text: "الزبون يطلب من الشات، والمساعد يأكد معه الملخص ويحفظه، ويوصلك إشعار فوري على تلجرام فيه كل التفاصيل.",
      },
      {
        icon: "calendar",
        title: "حجز مواعيد بدون تعارض",
        text: "أنت تحدد الأيام والأوقات وكم حجز بنفس الوقت، والمساعد يعرض للزبون الفاضي بس، فما يصير حجزين على نفس الموعد.",
      },
      {
        icon: "bell",
        title: "الزبون يتابع لحاله",
        text: "من لوحتك برمزك السري تغيّر الحالة (استلمنا، جاهز، تم التسليم، تأكيد أو إلغاء موعد)، والزبون يوصله التحديث على تلجرام أو صفحة تتبع، مع تذكير قبل موعده.",
      },
    ],
    note_prefix: "جرّبها في أي نموذج من نماذجنا، أو في بوت تلجرام:",
    note_suffix: "التحديثات على واتساب تتفعّل لاحقاً برقم نشاطكم.",
  },
  pricing: {
    pill: "الأسعار",
    title: "الباقات",
    lead: "تجهيز مرة واحدة + اشتراك شهري بسيط.",
    promo_badge: "أول أسبوع مجاناً",
    payment_note: "الدفع محلياً: إيداع كريمي أو كاش أو حوالة الشبكة الموحدة",
    disclaimer: "* الأسعار تقريبية وقابلة للتعديل حسب حجم النشاط.",
    plans: [
      {
        name: "الأساسية",
        setup: "24.99",
        monthly: "12.99",
        currency: "$",
        badge: "",
        featured: false,
        active: true,
        cta_text: "",
        cta_url: "",
        features: [
          "مساعد على رابط خاص بنشاطك",
          "تجهيز المنيو / الخدمات والأسعار",
          "الرد على الأسئلة 24 ساعة",
          "تعديل المعلومات مرة شهرياً",
        ],
      },
      {
        name: "المتقدمة",
        setup: "49.99",
        monthly: "24.99",
        currency: "$",
        badge: "الأكثر طلباً",
        featured: true,
        active: true,
        cta_text: "",
        cta_url: "",
        features: [
          "كل ما في الأساسية",
          "استقبال الطلبات والحجوزات بملخص كامل",
          "ربط مع واتساب نشاطك",
          "تعديلات غير محدودة على المعلومات",
        ],
      },
      {
        name: "الشاملة",
        setup: "79.99",
        monthly: "39.99",
        currency: "$",
        badge: "",
        featured: false,
        active: true,
        cta_text: "",
        cta_url: "",
        features: [
          "كل ما في المتقدمة",
          "أكثر من فرع أو نشاط",
          "تقرير شهري بأكثر الأسئلة والطلبات",
          "دعم مباشر وأولوية في التعديلات",
        ],
      },
    ],
  },
  sectors: {
    show_on_home: false,
    pill: "القطاعات والنماذج الحية",
    title: "نماذج جاهزة لعدة قطاعات",
    lead: "جرّب كيف يرد المساعد الذكي في المطاعم، العيادات، المتاجر، والعقارات.",
    items: [
      {
        name: "المطاعم والكافيهات",
        desc: "استقبال الطلبات، عرض المنيو والأسعار، حساب التوصيل، وإشعار فوري للمطبخ.",
        demo_url: "https://order.raddzaki.com/",
        badge: "نموذج حي",
        active: true,
      },
      {
        name: "المتاجر والأسواق",
        desc: "الرد على المقاسات والألوان والتوصيل، وتجهيز سلة الطلب للزبون فوراً.",
        demo_url: "https://souq.raddzaki.com/",
        badge: "نموذج حي",
        active: true,
      },
      {
        name: "العقارات والحجوزات",
        desc: "عرض العقارات والمواعيد المتاحة بدون تعارض، وجمع بيانات العميل تلقائياً.",
        demo_url: "https://aqar.raddzaki.com/",
        badge: "نموذج حي",
        active: true,
      },
    ],
  },
  faq: {
    enabled: false,
    pill: "الأسئلة الشائعة",
    title: "إجابات سريعة قبل أن تبدأ",
    items: [
      {
        q: "كم يستغرق تجهيز المساعد لنشاطي؟",
        a: "عادةً خلال 24 ساعة فقط بعد استلام المنيو أو قائمة الخدمات والأسعار ومواعيد الدوام.",
      },
      {
        q: "هل يرد المساعد بمعلومات دقيقة بدون تأليف؟",
        a: "نعم، المساعد مقيد بمعلومات نشاطك فقط، وأي سؤال خارج بياناتك يحوّله إليك مباشرة.",
      },
      {
        q: "هل أقدر أعدّل الأسعار أو العروض لاحقاً؟",
        a: "أكيد، يمكنك التعديل في أي وقت بسهولة، وفي الباقة المتقدمة والشاملة التعديلات غير محدودة.",
      },
    ],
  },
  cta: {
    title: "تبغى مساعد مثل هذا لنشاطك؟",
    lead: "راسلنا ونجهز لك نسخة تجريبية مجانية بمعلومات نشاطك.",
  },
  contact: {
    telegram_url: "https://t.me/raddzaki_bot",
    telegram_label: "تواصل معنا على تلجرام",
    whatsapp_url: "",
    whatsapp_label: "تواصل معنا على واتساب",
    whatsapp_channel_url: "https://whatsapp.com/channel/0029VbDXdo3E50UiIUBlfK40/100",
    whatsapp_channel_label: "تابع قناتنا على واتساب",
    email: "contact@raddzaki.com",
    social: {
      twitter: "",
      instagram: "",
      tiktok: "",
      youtube: "",
    },
  },
  footer: {
    about: "مساعد ذكي يرد على زبائنك 24 ساعة بالعربي، ويستقبل الطلبات والحجوزات.",
  },
};

// ── Crypto & Security Helpers ──────────────────────────────────────────────────
const te = new TextEncoder();

function toHex(buf) {
  const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < u.length; i++) s += u[i].toString(16).padStart(2, "0");
  return s;
}

function hexToBytes(hex) {
  const s = String(hex || "");
  if (s.length % 2 !== 0) return new Uint8Array(0);
  const out = new Uint8Array(s.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(s.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function randomHex(bytes) {
  const u = new Uint8Array(bytes);
  crypto.getRandomValues(u);
  return toHex(u);
}

export async function sha256Hex(str) {
  return toHex(await crypto.subtle.digest("SHA-256", te.encode(String(str))));
}

function constTimeEq(a, b) {
  const sa = String(a || "");
  const sb = String(b || "");
  if (sa.length !== sb.length || sa.length === 0) return false;
  let d = 0;
  for (let i = 0; i < sa.length; i++) d |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  return d === 0;
}

async function pbkdf2HashHex(password, saltHex) {
  const keyMat = await crypto.subtle.importKey(
    "raw",
    te.encode(String(password)),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: hexToBytes(saltHex),
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMat,
    256
  );
  return toHex(new Uint8Array(bits));
}

async function hmacHex(secretHex, data) {
  const key = await crypto.subtle.importKey(
    "raw",
    te.encode(String(secretHex)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, te.encode(String(data)));
  return toHex(new Uint8Array(sig));
}

export function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function safeUrl(u, fallback = "#") {
  const s = String(u ?? "").trim();
  if (!s) return fallback;
  if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(s)) return s;
  return fallback;
}

export function jsonR(obj, status = 200, extra = {}, cookies = []) {
  const h = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store, no-cache, must-revalidate",
    "x-robots-tag": "noindex, nofollow",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    ...extra,
  });
  for (const c of cookies) h.append("set-cookie", c);
  return new Response(JSON.stringify(obj), { status, headers: h });
}

export function sessionCookieHeader(value, maxAge = LIFETIME_MAX_AGE) {
  return `${ADMIN_COOKIE}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

function clientIp(request) {
  const cf = request.headers.get("cf-connecting-ip");
  if (cf) return cf.trim().slice(0, 64);
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim().slice(0, 64);
  return "unknown";
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

export function safeJson(s, fallback) {
  try {
    return JSON.parse(s);
  } catch {
    return fallback;
  }
}

// ── D1 Schema (dedicated raddzaki_site_* tables + existing rdz_demos) ─────────
let tablesReady = null;
export function ensureTables(db) {
  if (!tablesReady) {
    tablesReady = (async () => {
      await db.prepare(
        "CREATE TABLE IF NOT EXISTS raddzaki_site_content (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)"
      ).run();
      await db.prepare(
        "CREATE TABLE IF NOT EXISTS raddzaki_site_admin_auth (id INTEGER PRIMARY KEY CHECK (id = 1), salt TEXT NOT NULL, hash TEXT NOT NULL, session_secret TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)"
      ).run();
      await db.prepare(
        "CREATE TABLE IF NOT EXISTS raddzaki_site_sessions (token_hash TEXT PRIMARY KEY, auth_method TEXT NOT NULL DEFAULT 'password', email_hash TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, last_seen TEXT NOT NULL, expires_at TEXT NOT NULL, ip TEXT NOT NULL DEFAULT '', ua TEXT NOT NULL DEFAULT '')"
      ).run();
      await db.prepare(
        "CREATE TABLE IF NOT EXISTS raddzaki_site_login_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, ip TEXT NOT NULL, attempted_at INTEGER NOT NULL)"
      ).run();
      await db.prepare(
        "CREATE TABLE IF NOT EXISTS rdz_demos (slug TEXT PRIMARY KEY, name TEXT NOT NULL, bot TEXT NOT NULL DEFAULT '', short TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT '', icon TEXT NOT NULL DEFAULT '', hello TEXT NOT NULL DEFAULT '', chips TEXT NOT NULL DEFAULT '[]', facts TEXT NOT NULL DEFAULT '[]', source TEXT NOT NULL DEFAULT '', info TEXT NOT NULL DEFAULT '', sort INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL)"
      ).run();
      const nowIso = new Date().toISOString();
      await db
        .prepare("INSERT INTO raddzaki_site_content (key, value, updated_at) VALUES ('site', ?, ?) ON CONFLICT(key) DO NOTHING")
        .bind(JSON.stringify(DEFAULT_SITE), nowIso)
        .run();
    })().catch((e) => {
      tablesReady = null;
      throw e;
    });
  }
  return tablesReady;
}

// ── Auth & Lifetime Sliding Sessions ──────────────────────────────────────────
export async function getAdminAuthRow(db) {
  return await db
    .prepare("SELECT id, salt, hash, session_secret, created_at, updated_at FROM raddzaki_site_admin_auth WHERE id = 1")
    .first();
}

async function getSessionSecret(db, createIfMissing = false) {
  const auth = await getAdminAuthRow(db);
  if (auth && auth.session_secret) return auth.session_secret;
  const row = await db
    .prepare("SELECT value FROM raddzaki_site_content WHERE key = '_internal_session_secret'")
    .first();
  if (row && row.value) return row.value;
  if (!createIfMissing) return null;
  const secret = randomHex(32);
  const now = new Date().toISOString();
  await db
    .prepare("INSERT INTO raddzaki_site_content (key, value, updated_at) VALUES ('_internal_session_secret', ?, ?) ON CONFLICT(key) DO NOTHING")
    .bind(secret, now)
    .run();
  const recheck = await db
    .prepare("SELECT value FROM raddzaki_site_content WHERE key = '_internal_session_secret'")
    .first();
  return (recheck && recheck.value) || secret;
}

export async function createLifetimeSession(db, request, authMethod = "password", emailHash = "") {
  const secret = await getSessionSecret(db, true);
  const sid = randomHex(32);
  const tokenHash = await sha256Hex(sid);
  const nowMs = Date.now();
  const expSec = Math.floor(nowMs / 1000) + LIFETIME_DAYS * 86400;
  const nowIso = new Date(nowMs).toISOString();
  const expiresAt = new Date(expSec * 1000).toISOString();
  const ip = clientIp(request);
  const ua = (request.headers.get("user-agent") || "").slice(0, 240);

  await db
    .prepare(
      "INSERT INTO raddzaki_site_sessions (token_hash, auth_method, email_hash, created_at, last_seen, expires_at, ip, ua) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    )
    .bind(tokenHash, authMethod, emailHash, nowIso, nowIso, expiresAt, ip, ua)
    .run();

  const payload = `s1.${sid}.${expSec}`;
  const sig = await hmacHex(secret, payload);
  const cookieVal = `${payload}.${sig}`;
  return {
    tokenHash,
    cookieVal,
    setCookie: sessionCookieHeader(cookieVal, LIFETIME_MAX_AGE),
  };
}

export async function verifySession(db, request) {
  const raw = getCookie(request, ADMIN_COOKIE);
  if (!raw) return null;
  const parts = String(raw).split(".");
  if (parts.length !== 4 || parts[0] !== "s1") return null;
  const [, sid, expStr, sig] = parts;
  const expSec = Number(expStr);
  if (!sid || !Number.isFinite(expSec) || expSec <= Math.floor(Date.now() / 1000)) return null;

  const secret = await getSessionSecret(db, false);
  if (!secret) return null;
  const expectedSig = await hmacHex(secret, `s1.${sid}.${expStr}`);
  if (!constTimeEq(expectedSig, sig)) return null;

  const tokenHash = await sha256Hex(sid);
  const row = await db
    .prepare("SELECT token_hash, auth_method, email_hash, expires_at FROM raddzaki_site_sessions WHERE token_hash = ?")
    .bind(tokenHash)
    .first();
  if (!row) return null;
  if (Date.parse(row.expires_at) <= Date.now()) {
    await db.prepare("DELETE FROM raddzaki_site_sessions WHERE token_hash = ?").bind(tokenHash).run();
    return null;
  }
  if (row.auth_method === "google" && !isAllowedHash(row.email_hash)) {
    await db.prepare("DELETE FROM raddzaki_site_sessions WHERE token_hash = ?").bind(tokenHash).run();
    return null;
  }
  // Sliding renewal
  const nowIso = new Date().toISOString();
  const newExpiresAt = new Date(Date.now() + LIFETIME_DAYS * 86400 * 1000).toISOString();
  try {
    await db
      .prepare("UPDATE raddzaki_site_sessions SET last_seen = ?, expires_at = ? WHERE token_hash = ?")
      .bind(nowIso, newExpiresAt, tokenHash)
      .run();
  } catch {}
  return {
    tokenHash,
    authMethod: row.auth_method || "password",
    renewCookie: sessionCookieHeader(raw, LIFETIME_MAX_AGE),
  };
}

export async function setupPassword(request, env) {
  const db = env.DB;
  if (!db) return jsonR({ error: "قاعدة البيانات غير مربوطة لهذا المشروع." }, 503);
  if (!sameOrigin(request)) return jsonR({ error: "طلب غير مصرح به (CSRF)." }, 403);
  await ensureTables(db);

  const existing = await getAdminAuthRow(db);
  if (existing) {
    return jsonR({ error: "تم إعداد كلمة المرور مسبقاً. استخدم تسجيل الدخول." }, 403);
  }
  const body = await readJson(request);
  const pw = String(body.password || "");
  const confirm = body.confirm !== undefined ? String(body.confirm || "") : pw;
  if (pw.length < 8) return jsonR({ error: "كلمة المرور يجب أن تكون 8 أحرف على الأقل." }, 400);
  if (pw.length > 200) return jsonR({ error: "كلمة المرور طويلة جداً." }, 400);
  if (pw !== confirm) return jsonR({ error: "كلمتا المرور غير متطابقتين." }, 400);

  const salt = randomHex(16);
  const hash = await pbkdf2HashHex(pw, salt);
  // Preserve existing session secret if a Google session was already issued, else generate a fresh 32-byte secret
  const existingSecretRow = await db
    .prepare("SELECT value FROM raddzaki_site_content WHERE key = '_internal_session_secret'")
    .first();
  const sessionSecret = (existingSecretRow && existingSecretRow.value) || randomHex(32);
  const nowIso = new Date().toISOString();

  try {
    await db
      .prepare(
        "INSERT INTO raddzaki_site_admin_auth (id, salt, hash, session_secret, created_at, updated_at) VALUES (1, ?, ?, ?, ?, ?)"
      )
      .bind(salt, hash, sessionSecret, nowIso, nowIso)
      .run();
  } catch {
    return jsonR({ error: "تم إعداد كلمة المرور مسبقاً." }, 403);
  }
  const sess = await createLifetimeSession(db, request, "password", "");
  return jsonR({ ok: true, needs_setup: false }, 200, {}, [sess.setCookie]);
}

export async function loginPassword(request, env) {
  const db = env.DB;
  if (!db) return jsonR({ error: "قاعدة البيانات غير مربوطة لهذا المشروع." }, 503);
  if (!sameOrigin(request)) return jsonR({ error: "طلب غير مصرح به (CSRF)." }, 403);
  await ensureTables(db);

  const auth = await getAdminAuthRow(db);
  if (!auth) {
    return jsonR({ error: "لم يتم إعداد كلمة المرور بعد. أكمل الإعداد الأولي أو ادخل بحساب Google.", needs_setup: true }, 400);
  }

  const ip = clientIp(request);
  const cutoff = Date.now() - RATE_WINDOW_MS;
  const cnt = await db
    .prepare("SELECT COUNT(*) c FROM raddzaki_site_login_attempts WHERE ip = ? AND attempted_at >= ?")
    .bind(ip, cutoff)
    .first();
  if ((cnt?.c || 0) >= RATE_MAX) {
    return jsonR({ error: "محاولات دخول فاشلة كثيرة (10 محاولات). حاول بعد 15 دقيقة أو استخدم الدخول بحساب Google." }, 429);
  }

  const body = await readJson(request);
  const pw = String(body.password || "");
  if (!pw) return jsonR({ error: "أدخل كلمة المرور." }, 400);

  const candidate = await pbkdf2HashHex(pw, auth.salt);
  if (!constTimeEq(candidate, auth.hash)) {
    await db
      .prepare("INSERT INTO raddzaki_site_login_attempts (ip, attempted_at) VALUES (?, ?)")
      .bind(ip, Date.now())
      .run();
    await db
      .prepare("DELETE FROM raddzaki_site_login_attempts WHERE attempted_at < ?")
      .bind(Date.now() - 3600 * 1000)
      .run();
    return jsonR({ error: "كلمة المرور غير صحيحة." }, 401);
  }

  await db.prepare("DELETE FROM raddzaki_site_login_attempts WHERE ip = ?").bind(ip).run();
  const sess = await createLifetimeSession(db, request, "password", "");
  return jsonR({ ok: true }, 200, {}, [sess.setCookie]);
}

export async function changePassword(request, env, session) {
  const db = env.DB;
  if (!sameOrigin(request)) return jsonR({ error: "طلب غير مصرح به (CSRF)." }, 403);
  const body = await readJson(request);
  const currentPw = String(body.current_password || "");
  const newPw = String(body.new_password || "");
  const confirm = body.confirm !== undefined ? String(body.confirm || "") : newPw;

  if (newPw.length < 8) return jsonR({ error: "كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل." }, 400);
  if (newPw.length > 200) return jsonR({ error: "كلمة المرور طويلة جداً." }, 400);
  if (newPw !== confirm) return jsonR({ error: "كلمتا المرور غير متطابقتين." }, 400);

  const auth = await getAdminAuthRow(db);
  const nowIso = new Date().toISOString();
  const newSalt = randomHex(16);
  const newHash = await pbkdf2HashHex(newPw, newSalt);

  if (!auth) {
    // User logged in via Google and is setting their first password inside Settings
    const secret = await getSessionSecret(db, true);
    await db
      .prepare(
        "INSERT INTO raddzaki_site_admin_auth (id, salt, hash, session_secret, created_at, updated_at) VALUES (1, ?, ?, ?, ?, ?)"
      )
      .bind(newSalt, newHash, secret, nowIso, nowIso)
      .run();
    return jsonR({ ok: true, message: "تم تعيين كلمة المرور بنجاح." }, 200, {}, [session.renewCookie]);
  }

  if (session.authMethod !== "google") {
    const check = await pbkdf2HashHex(currentPw, auth.salt);
    if (!constTimeEq(check, auth.hash)) {
      return jsonR({ error: "كلمة المرور الحالية غير صحيحة." }, 401);
    }
  }

  await db
    .prepare("UPDATE raddzaki_site_admin_auth SET salt = ?, hash = ?, updated_at = ? WHERE id = 1")
    .bind(newSalt, newHash, nowIso)
    .run();

  // Revoke all other sessions on password change
  await db
    .prepare("DELETE FROM raddzaki_site_sessions WHERE token_hash != ?")
    .bind(session.tokenHash)
    .run();

  return jsonR({ ok: true, message: "تم تحديث كلمة المرور وإنهاء الجلسات الأخرى." }, 200, {}, [session.renewCookie]);
}

export async function logoutSession(request, env) {
  if (!sameOrigin(request)) return jsonR({ error: "طلب غير مصرح به (CSRF)." }, 403);
  const raw = getCookie(request, ADMIN_COOKIE);
  if (raw && env.DB) {
    const parts = String(raw).split(".");
    if (parts.length === 4 && parts[0] === "s1" && parts[1]) {
      try {
        await ensureTables(env.DB);
        const tokenHash = await sha256Hex(parts[1]);
        await env.DB.prepare("DELETE FROM raddzaki_site_sessions WHERE token_hash = ?").bind(tokenHash).run();
      } catch {}
    }
  }
  return jsonR({ ok: true }, 200, {}, [sessionCookieHeader("", 0)]);
}

// ── Site Data Storage & Validation ────────────────────────────────────────────
function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function mergeSiteDefaults(raw) {
  const d = deepClone(DEFAULT_SITE);
  if (!raw || typeof raw !== "object") return d;
  const s = raw;
  if (s.announcement && typeof s.announcement === "object") {
    d.announcement = { ...d.announcement, ...s.announcement, enabled: !!s.announcement.enabled };
  }
  if (s.hero && typeof s.hero === "object") {
    d.hero = {
      ...d.hero,
      ...s.hero,
      trust_items: Array.isArray(s.hero.trust_items)
        ? s.hero.trust_items.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 6)
        : d.hero.trust_items,
    };
  }
  if (s.benefits_head && typeof s.benefits_head === "object") {
    d.benefits_head = { ...d.benefits_head, ...s.benefits_head };
  }
  if (Array.isArray(s.benefits) && s.benefits.length) {
    d.benefits = s.benefits.slice(0, 8).map((c) => ({
      icon: ICONS[String(c?.icon || "")] ? String(c.icon) : "moon",
      title: String(c?.title || "").trim().slice(0, 120),
      text: String(c?.text || "").trim().slice(0, 500),
    })).filter((c) => c.title);
  }
  if (s.ops && typeof s.ops === "object") {
    d.ops = {
      ...d.ops,
      ...s.ops,
      cards: Array.isArray(s.ops.cards) && s.ops.cards.length
        ? s.ops.cards.slice(0, 6).map((c) => ({
            icon: ICONS[String(c?.icon || "")] ? String(c.icon) : "cart",
            title: String(c?.title || "").trim().slice(0, 120),
            text: String(c?.text || "").trim().slice(0, 500),
          })).filter((c) => c.title)
        : d.ops.cards,
    };
  }
  if (s.pricing && typeof s.pricing === "object") {
    d.pricing = {
      ...d.pricing,
      ...s.pricing,
      plans: Array.isArray(s.pricing.plans) && s.pricing.plans.length
        ? s.pricing.plans.slice(0, 8).map((p) => ({
            name: String(p?.name || "").trim().slice(0, 80),
            setup: String(p?.setup ?? "").trim().slice(0, 30),
            monthly: String(p?.monthly ?? "").trim().slice(0, 30),
            currency: String(p?.currency || "$").trim().slice(0, 16),
            badge: String(p?.badge ?? "").trim().slice(0, 40),
            featured: !!p?.featured,
            active: p?.active === undefined ? true : !!p.active,
            cta_text: String(p?.cta_text ?? "").trim().slice(0, 60),
            cta_url: String(p?.cta_url ?? "").trim().slice(0, 300),
            features: (Array.isArray(p?.features) ? p.features : String(p?.features || "").split("\n"))
              .map((x) => String(x).trim())
              .filter(Boolean)
              .slice(0, 16),
          })).filter((p) => p.name)
        : d.pricing.plans,
    };
  }
  if (s.sectors && typeof s.sectors === "object") {
    d.sectors = {
      ...d.sectors,
      ...s.sectors,
      show_on_home: !!s.sectors.show_on_home,
      items: Array.isArray(s.sectors.items)
        ? s.sectors.items.slice(0, 20).map((it) => ({
            name: String(it?.name || "").trim().slice(0, 100),
            desc: String(it?.desc || "").trim().slice(0, 400),
            demo_url: String(it?.demo_url || "").trim().slice(0, 300),
            badge: String(it?.badge || "").trim().slice(0, 40),
            active: it?.active === undefined ? true : !!it.active,
          })).filter((it) => it.name)
        : d.sectors.items,
    };
  }
  if (s.faq && typeof s.faq === "object") {
    d.faq = {
      ...d.faq,
      ...s.faq,
      enabled: !!s.faq.enabled,
      items: Array.isArray(s.faq.items)
        ? s.faq.items.slice(0, 20).map((it) => ({
            q: String(it?.q || "").trim().slice(0, 240),
            a: String(it?.a || "").trim().slice(0, 1000),
          })).filter((it) => it.q && it.a)
        : d.faq.items,
    };
  }
  if (s.cta && typeof s.cta === "object") {
    d.cta = { ...d.cta, ...s.cta };
  }
  if (s.contact && typeof s.contact === "object") {
    d.contact = {
      ...d.contact,
      ...s.contact,
      social: { ...d.contact.social, ...(s.contact.social || {}) },
    };
  }
  if (s.footer && typeof s.footer === "object") {
    d.footer = { ...d.footer, ...s.footer };
  }
  return d;
}

export function validateSitePayload(input) {
  if (!input || typeof input !== "object") return { error: "بيانات الموقع غير صالحة." };
  const merged = mergeSiteDefaults(input);
  if (!merged.hero.title_prefix && !merged.hero.title_accent) {
    return { error: "عنوان الصفحة الرئيسية مطلوب." };
  }
  if (!merged.pricing.plans.length) {
    return { error: "يجب وجود باقة واحدة على الأقل." };
  }
  return { site: merged };
}

export async function loadSiteData(db) {
  let site = deepClone(DEFAULT_SITE);
  let updatedAt = null;
  if (!db) return { site, updatedAt };
  try {
    await ensureTables(db);
    const row = await db
      .prepare("SELECT value, updated_at FROM raddzaki_site_content WHERE key = 'site'")
      .first();
    if (row && row.value) {
      site = mergeSiteDefaults(safeJson(row.value, null));
      updatedAt = row.updated_at || null;
    }
  } catch {}
  return { site, updatedAt };
}

export async function saveSiteData(db, siteObj) {
  await ensureTables(db);
  const nowIso = new Date().toISOString();
  await db
    .prepare(
      "INSERT INTO raddzaki_site_content (key, value, updated_at) VALUES ('site', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at"
    )
    .bind(JSON.stringify(siteObj), nowIso)
    .run();
  return nowIso;
}

export async function serveSiteData(request, env) {
  const { site, updatedAt } = await loadSiteData(env.DB);
  return new Response(JSON.stringify({ ok: true, site, updated_at: updatedAt }), {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=30",
      "x-content-type-options": "nosniff",
    },
  });
}

export async function getWhatsAppRedirect(env, fallbackUrl) {
  if (env.DB) {
    try {
      const { site } = await loadSiteData(env.DB);
      const wa = String(site?.contact?.whatsapp_url || "").trim();
      if (wa && /^https?:\/\//i.test(wa)) return wa;
    } catch {}
  }
  return env.WA_LINK || fallbackUrl;
}

// ── Per-Business Demos Validation (rdz_demos) ─────────────────────────────────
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
  const lines = (v) =>
    (Array.isArray(v) ? v : String(v || "").split("\n"))
      .map((x) => String(x).trim())
      .filter(Boolean)
      .slice(0, 12);
  return {
    slug, name,
    bot: String(b.bot || "").trim().slice(0, 120) || "مساعد " + name,
    short: String(b.short || "").trim().slice(0, 120),
    city: String(b.city || "").trim().slice(0, 60),
    icon: String(b.icon || "").trim().slice(0, 8),
    hello: String(b.hello || "").trim().slice(0, 400),
    chips: lines(b.chips),
    facts: lines(b.facts),
    source: String(b.source || "").trim().slice(0, 400),
    info,
    sort: Number.isFinite(+b.sort) ? Math.max(0, Math.min(999, Math.round(+b.sort))) : 0,
  };
}

// ── Live Usage Stats (kv) ─────────────────────────────────────────────────────
export async function getStats(db) {
  const day = new Date().toISOString().slice(0, 10);
  const days = [];
  for (let i = 0; i < 7; i++) {
    days.push(new Date(Date.now() - i * 86400000).toISOString().slice(0, 10));
  }
  const byDate = {};
  const perBiz = {};
  try {
    const rows = await db.prepare("SELECT k, v FROM kv WHERE k LIKE 'st:d:%' OR k LIKE 'st:b:%'").all();
    for (const r of rows.results || []) {
      const n = parseInt(r.v, 10) || 0;
      if (r.k.startsWith("st:d:")) {
        const d = r.k.slice(5);
        byDate[d] = (byDate[d] || 0) + n;
      } else {
        const rest = r.k.slice(5);
        const i = rest.lastIndexOf(":");
        if (i > 0) {
          const key = rest.slice(0, i);
          const d = rest.slice(i + 1);
          if (!perBiz[key]) perBiz[key] = {};
          perBiz[key][d] = (perBiz[key][d] || 0) + n;
        }
      }
    }
  } catch {}
  let week = 0;
  for (const d of days) week += byDate[d] || 0;
  const demoNames = {};
  try {
    const dr = await db.prepare("SELECT slug, name FROM rdz_demos").all();
    for (const r of dr.results || []) demoNames["d:" + r.slug] = r.name;
  } catch {}
  const label = (k) => BIZ_NAMES[k] || demoNames[k] || (k.startsWith("d:") ? k.slice(2) : k);
  const perDemo = Object.keys(perBiz)
    .map((k) => {
      let wk = 0;
      for (const d of days) wk += perBiz[k][d] || 0;
      return { key: k, label: label(k), today: perBiz[k][day] || 0, week: wk };
    })
    .sort((a, b) => b.week - a.week)
    .slice(0, 12);
  return {
    today: byDate[day] || 0,
    yesterday: byDate[days[1]] || 0,
    week,
    perDemo,
    days: days.map((d) => ({ date: d, count: byDate[d] || 0 })),
  };
}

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

// ── Dynamic Public Homepage Rendering (HTMLRewriter) ──────────────────────────
export function svgIcon(name, cls = "ic") {
  const path = ICONS[name] || ICONS.sparkle;
  return `<svg class="${esc(cls)}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`;
}

function renderAnnouncementHtml(ann) {
  if (!ann || !ann.enabled || !ann.text) return "";
  const link =
    ann.link_url && ann.link_text
      ? ` <a href="${esc(safeUrl(ann.link_url))}" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline;font-weight:700;margin-inline-start:8px">${esc(ann.link_text)}</a>`
      : "";
  return `<div class="rdz-announcement" style="background:linear-gradient(135deg,#0E8F79,#14B8A6);color:#06251f;text-align:center;padding:10px 16px;font-size:14px;font-weight:600">${esc(ann.text)}${link}</div>`;
}

function renderBenefitCardsHtml(cards) {
  return (cards || [])
    .map(
      (c) =>
        `<article class="card"><div class="tile">${svgIcon(c.icon || "moon")}</div><h3 class="h3">${esc(c.title)}</h3><p>${esc(c.text)}</p></article>`
    )
    .join("");
}

function renderPlansHtml(plans) {
  const activePlans = (plans || []).filter((p) => p && p.active !== false && p.name);
  return activePlans
    .map((p) => {
      const rawCur = String(p.currency || "$").trim();
      const fmtPrice = (val) => {
        const v = String(val ?? "").trim();
        if (rawCur === "$") return `<bdi dir="ltr">$${esc(v)}</bdi>`;
        return `${esc(v)} ${esc(rawCur)}`;
      };
      const badgeText = p.badge || (p.featured ? "الأكثر طلباً" : "");
      let h = `<article class="plan${p.featured ? " featured" : ""}">`;
      if (badgeText) h += `<span class="badge pill">${svgIcon("sparkle", "ic-sm")}${esc(badgeText)}</span>`;
      h += `<h3 class="h3">${esc(p.name)}</h3>`;
      h += `<p class="price"><b>${fmtPrice(p.setup)}</b><span>تجهيز</span></p>`;
      h += `<p class="monthly">+ ${fmtPrice(p.monthly)} شهرياً</p><hr>`;
      h +=
        '<ul class="checklist">' +
        (p.features || [])
          .map((f) => `<li><span class="ck">${svgIcon("check")}</span><span>${esc(f)}</span></li>`)
          .join("") +
        "</ul>";
      if (p.cta_text && p.cta_url) {
        const u = safeUrl(p.cta_url);
        const ext = /^https?:\/\//i.test(u) ? ' target="_blank" rel="noopener"' : "";
        h += `<div style="margin-top:16px"><a class="btn ${p.featured ? "btn-primary" : "btn-secondary"} btn-block" href="${esc(u)}"${ext}>${esc(p.cta_text)}</a></div>`;
      }
      h += "</article>";
      return h;
    })
    .join("");
}

function renderSectorsSectionHtml(sectors) {
  if (!sectors || !sectors.show_on_home) return "";
  const items = (sectors.items || []).filter((it) => it && it.active !== false && it.name);
  if (!items.length) return "";
  const cards = items
    .map((it) => {
      const url = it.demo_url ? safeUrl(it.demo_url) : "";
      const ext = /^https?:\/\//i.test(url) ? ' target="_blank" rel="noopener"' : "";
      return `<article class="card">
        ${it.badge ? `<span class="pill" style="margin-bottom:10px">${esc(it.badge)}</span>` : ""}
        <h3 class="h3">${esc(it.name)}</h3>
        <p>${esc(it.desc)}</p>
        ${url ? `<div style="margin-top:14px"><a class="btn btn-secondary btn-sm" href="${esc(url)}"${ext}>جرّب النموذج الحي ↗</a></div>` : ""}
      </article>`;
    })
    .join("");
  return `<section id="sectors" class="section" aria-labelledby="sectors-title">
    <div class="container">
      <div class="section-head">
        <span class="pill">${esc(sectors.pill || "القطاعات")}</span>
        <h2 id="sectors-title" class="h2">${esc(sectors.title || "نماذج حية")}</h2>
        ${sectors.lead ? `<p class="lead">${esc(sectors.lead)}</p>` : ""}
      </div>
      <div class="grid-3">${cards}</div>
    </div>
  </section>`;
}

function renderFaqSectionHtml(faq) {
  if (!faq || !faq.enabled) return "";
  const items = (faq.items || []).filter((it) => it && it.q && it.a);
  if (!items.length) return "";
  const list = items
    .map(
      (it) => `<details class="card" style="margin-bottom:12px;cursor:pointer">
        <summary style="font-weight:700;font-size:1.05rem;list-style:none;display:flex;justify-content:space-between;align-items:center">${esc(it.q)}<span aria-hidden="true" style="opacity:.6;margin-inline-start:8px">+</span></summary>
        <p style="margin:10px 0 0;opacity:.88;line-height:1.8">${esc(it.a)}</p>
      </details>`
    )
    .join("");
  return `<section id="faq" class="section" aria-labelledby="faq-title">
    <div class="container" style="max-width:820px">
      <div class="section-head">
        <span class="pill">${esc(faq.pill || "أسئلة شائعة")}</span>
        <h2 id="faq-title" class="h2">${esc(faq.title || "الأسئلة الشائعة")}</h2>
      </div>
      <div>${list}</div>
    </div>
  </section>`;
}

function renderWhatsappActionHtml(contact, extraClass = "") {
  const url = String(contact?.whatsapp_url || "").trim();
  const label = contact?.whatsapp_label || "تواصل معنا على واتساب";
  if (url && /^https?:\/\//i.test(url)) {
    return `<a class="btn btn-secondary btn-lg ${extraClass}" href="${esc(url)}" target="_blank" rel="noopener">${svgIcon("whatsapp")}<span>${esc(label)}</span></a>`;
  }
  return `<button type="button" class="btn btn-secondary btn-lg ${extraClass} is-inactive" disabled aria-disabled="true" title="قريباً">${svgIcon("whatsapp")}<span>واتساب (قريباً)</span></button>`;
}

export async function serveHome(request, env) {
  const page = await env.ASSETS.fetch(new Request(new URL("/index.html", request.url).toString()));
  if (!env.DB) return page;
  const { site } = await loadSiteData(env.DB);
  const c = site.contact || DEFAULT_SITE.contact;
  const tgUrl = safeUrl(c.telegram_url || "https://t.me/raddzaki_bot");
  const tgLabel = c.telegram_label || "تواصل معنا على تلجرام";
  const waChanUrl = safeUrl(c.whatsapp_channel_url || "");
  const waChanLabel = c.whatsapp_channel_label || "تابع قناتنا على واتساب";
  const email = String(c.email || "contact@raddzaki.com").trim();
  const hero = site.hero || DEFAULT_SITE.hero;
  const trustIcons = ["clock", "chatdots", "calendar", "sparkle", "check", "bell"];

  const annHtml = renderAnnouncementHtml(site.announcement);
  const sectorsHtml = renderSectorsSectionHtml(site.sectors);
  const faqHtml = renderFaqSectionHtml(site.faq);
  let footerUlIdx = 0;

  const rewriter = new HTMLRewriter()
    .on("header.site-header .header-actions a.btn-primary", {
      element(e) {
        e.setAttribute("href", tgUrl);
        e.setAttribute("aria-label", tgLabel);
        e.setInnerContent(`${svgIcon("telegram")}<span class="ltr" dir="ltr">${esc(tgUrl)}</span>`, { html: true });
      },
    })
    .on("#mobile-menu .actions", {
      element(e) {
        e.setInnerContent(
          `<a class="btn btn-primary btn-lg btn-stack btn-block" href="${esc(tgUrl)}" target="_blank" rel="noopener">${svgIcon("telegram")}<span class="stack"><span>${esc(tgLabel)}</span><span class="url">${esc(tgUrl)}</span></span></a>` +
            renderWhatsappActionHtml(c, "btn-block"),
          { html: true }
        );
      },
    })
    .on("main#main", {
      element(e) {
        if (annHtml) e.prepend(annHtml, { html: true });
      },
    })
    .on(".hero .pill-neutral", {
      element(e) {
        e.setInnerContent(`<span class="dot" aria-hidden="true"></span>${esc(hero.badge)}`, { html: true });
      },
    })
    .on("#hero-title", {
      element(e) {
        const accent = hero.title_accent ? ` <span class="accent">${esc(hero.title_accent)}</span>` : "";
        e.setInnerContent(`${esc(hero.title_prefix)}${accent}`, { html: true });
      },
    })
    .on(".hero .lead", {
      element(e) {
        e.setInnerContent(esc(hero.lead), { html: true });
      },
    })
    .on(".hero .hero-cta", {
      element(e) {
        const pHref = safeUrl(hero.primary_cta_href || "#demo");
        const sHref = safeUrl(hero.secondary_cta_href || "#pricing");
        e.setInnerContent(
          `<a class="btn btn-primary btn-lg" href="${esc(pHref)}"><span>${esc(hero.primary_cta_text)}</span>${svgIcon("arrowDown")}</a>` +
            `<a class="btn btn-secondary btn-lg" href="${esc(sHref)}">${esc(hero.secondary_cta_text)}</a>`,
          { html: true }
        );
      },
    })
    .on(".hero .hero-secondary", {
      element(e) {
        let html = `<a class="btn btn-secondary btn-lg btn-stack" href="${esc(tgUrl)}" target="_blank" rel="noopener">${svgIcon("telegram")}<span class="stack"><span>${esc(tgLabel)}</span><span class="url">${esc(tgUrl)}</span></span></a>`;
        if (waChanUrl && waChanUrl !== "#") {
          html += `<a class="btn btn-ghost btn-lg" href="${esc(waChanUrl)}" target="_blank" rel="noopener" aria-label="${esc(waChanLabel)}">${svgIcon("whatsapp")}<span>${esc(waChanLabel)}</span>${svgIcon("megaphone", "ic-sm")}</a>`;
        }
        e.setInnerContent(html, { html: true });
      },
    })
    .on(".hero ul.trust", {
      element(e) {
        const items = hero.trust_items || [];
        e.setInnerContent(
          items.map((txt, idx) => `<li>${svgIcon(trustIcons[idx % trustIcons.length])}${esc(txt)}</li>`).join(""),
          { html: true }
        );
      },
    })
    .on("#benefits .section-head .pill", {
      element(e) { e.setInnerContent(esc(site.benefits_head?.pill || "المميزات"), { html: true }); },
    })
    .on("#benefits-title", {
      element(e) { e.setInnerContent(esc(site.benefits_head?.title || "ليش تحتاجه؟"), { html: true }); },
    })
    .on("#benefits .grid-3", {
      element(e) { e.setInnerContent(renderBenefitCardsHtml(site.benefits), { html: true }); },
    })
    .on("#ops .section-head .pill", {
      element(e) {
        e.setInnerContent(`${svgIcon("sparkle", "ic-sm")}${esc(site.ops?.pill || "جديد")}`, { html: true });
      },
    })
    .on("#ops-title", {
      element(e) { e.setInnerContent(esc(site.ops?.title || "طلبات، حجوزات، ومتابعة"), { html: true }); },
    })
    .on("#ops .grid-3", {
      element(e) { e.setInnerContent(renderBenefitCardsHtml(site.ops?.cards), { html: true }); },
    })
    .on("#ops .section-note", {
      element(e) {
        const pre = esc(site.ops?.note_prefix || "جرّبها في أي نموذج من نماذجنا، أو في بوت تلجرام:");
        const suf = esc(site.ops?.note_suffix || "");
        e.setInnerContent(
          `${pre} <a href="${esc(tgUrl)}" target="_blank" rel="noopener"><bdi dir="ltr">${esc(tgUrl)}</bdi></a>.${suf ? " " + suf : ""}`,
          { html: true }
        );
      },
    })
    .on("#pricing", {
      element(e) {
        if (sectorsHtml) e.before(sectorsHtml, { html: true });
        if (faqHtml) e.after(faqHtml, { html: true });
      },
    })
    .on("#pricing .section-head > .pill", {
      element(e) { e.setInnerContent(esc(site.pricing?.pill || "الأسعار"), { html: true }); },
    })
    .on("#pricing-title", {
      element(e) { e.setInnerContent(esc(site.pricing?.title || "الباقات"), { html: true }); },
    })
    .on("#pricing .section-head .lead", {
      element(e) { e.setInnerContent(esc(site.pricing?.lead || ""), { html: true }); },
    })
    .on("#pricing .free-week", {
      element(e) {
        const promo = String(site.pricing?.promo_badge || "").trim();
        if (!promo) { e.remove(); return; }
        e.setInnerContent(`<span class="pill">${svgIcon("gift", "ic-sm")}${esc(promo)}</span>`, { html: true });
      },
    })
    .on("#pricing .plans", {
      element(e) { e.setInnerContent(renderPlansHtml(site.pricing?.plans), { html: true }); },
    })
    .on("#pricing .pricing-meta .pay", {
      element(e) {
        e.setInnerContent(`${svgIcon("card")}${esc(site.pricing?.payment_note || "")}`, { html: true });
      },
    })
    .on("#pricing .pricing-meta .muted", {
      element(e) { e.setInnerContent(esc(site.pricing?.disclaimer || ""), { html: true }); },
    })
    .on("#cta-title", {
      element(e) { e.setInnerContent(esc(site.cta?.title || ""), { html: true }); },
    })
    .on('section[aria-labelledby="cta-title"] .cta-panel > .lead', {
      element(e) { e.setInnerContent(esc(site.cta?.lead || ""), { html: true }); },
    })
    .on('section[aria-labelledby="cta-title"] .cta-actions', {
      element(e) {
        let html = `<a class="btn btn-primary btn-lg btn-stack" href="${esc(tgUrl)}" target="_blank" rel="noopener">${svgIcon("telegram")}<span class="stack"><span>${esc(tgLabel)}</span><span class="url">${esc(tgUrl)}</span></span></a>`;
        html += renderWhatsappActionHtml(c, "");
        if (waChanUrl && waChanUrl !== "#") {
          html += `<a class="btn btn-secondary btn-lg" href="${esc(waChanUrl)}" target="_blank" rel="noopener" aria-label="${esc(waChanLabel)}">${svgIcon("whatsapp")}<span>${esc(waChanLabel)}</span>${svgIcon("megaphone", "ic-sm")}</a>`;
        }
        e.setInnerContent(html, { html: true });
      },
    })
    .on('section[aria-labelledby="cta-title"] .mail-line', {
      element(e) {
        e.setInnerContent(
          `${svgIcon("mail")}<span>للتواصل والاستفسار: <a class="text-link" href="mailto:${esc(email)}"><bdi dir="ltr">${esc(email)}</bdi></a></span>`,
          { html: true }
        );
      },
    })
    .on("footer.site-footer .about", {
      element(e) { e.setInnerContent(esc(site.footer?.about || ""), { html: true }); },
    })
    .on("footer.site-footer .footer-col ul", {
      element(e) {
        if (++footerUlIdx !== 2) return;
        let items = `<li><a href="mailto:${esc(email)}">${svgIcon("mail")}<bdi dir="ltr">${esc(email)}</bdi></a></li>`;
        items += `<li><span class="muted">أو على تلجرام:</span></li>`;
        items += `<li><a href="${esc(tgUrl)}" target="_blank" rel="noopener">${svgIcon("telegram")}<bdi dir="ltr">${esc(tgUrl)}</bdi></a></li>`;
        if (c.whatsapp_url && /^https?:\/\//i.test(c.whatsapp_url)) {
          items += `<li><a href="${esc(c.whatsapp_url)}" target="_blank" rel="noopener">${svgIcon("whatsapp")}<span>${esc(c.whatsapp_label || "واتساب")}</span></a></li>`;
        }
        if (waChanUrl && waChanUrl !== "#") {
          items += `<li><a href="${esc(waChanUrl)}" target="_blank" rel="noopener">${svgIcon("whatsapp")}<span>${esc(waChanLabel)}</span></a></li>`;
        }
        const soc = c.social || {};
        const socLabels = { twitter: "X / تويتر", instagram: "إنستغرام", tiktok: "تيك توك", youtube: "يوتيوب" };
        for (const [k, lbl] of Object.entries(socLabels)) {
          const u = String(soc[k] || "").trim();
          if (u && /^https?:\/\//i.test(u)) {
            items += `<li><a href="${esc(u)}" target="_blank" rel="noopener"><span>${lbl}</span></a></li>`;
          }
        }
        e.setInnerContent(items, { html: true });
      },
    });

  const res = rewriter.transform(page);
  const h = new Headers(res.headers);
  h.set("content-type", "text/html; charset=utf-8");
  h.set("cache-control", "public, max-age=0, must-revalidate");
  return new Response(res.body, { status: 200, headers: h });
}
