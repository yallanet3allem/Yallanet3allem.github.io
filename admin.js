// نسخة الموقع 20270102-teacher3dicons1
// لوحة إدارة أكاديمية يلا نتعلم — وحدة مستقلة لا تعدّل app.js
// الاستخدام: import { renderAdmin } from './admin.js';
// renderAdmin({ app, header, footer, user, profile, db, WORKER, esc, api })
// api (اختياري): دالة api(path,{method,body}) أو كائن فيه get/post/put/patch/delete/request
// وتتولى هي إرفاق توكن تسجيل دخول الإدارة عند مناداة نقاط /admin/* على الـ Worker.
import {
  collection, getDocs, doc, getDoc,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const ROLE_LABELS = { student: 'طالب', teacher: 'معلم', parent: 'ولي أمر', agent: 'وكيل تعليمي', admin: 'إدارة' };
const STATUS_LABELS = { active: 'نشط', pending: 'بانتظار الاعتماد', approved: 'معتمد', rejected: 'مرفوض', suspended: 'موقوف', disabled: 'معطّل' };
const CONTENT_TYPES = {
  freeLesson: 'درس مجاني', game: 'لعبة تعليمية', store: 'متجر الملازم', library: 'المكتبة', testimonial: 'رأي ولي أمر',
};
const CURRENCIES = ['SAR', 'QAR', 'AED', 'KWD', 'OMR', 'BHD', 'EGP', 'USD'];

let lastMessage = ''; // رسالة نجاح/تنبيه تبقى بعد إعادة الرسم

export async function renderAdmin(ctx = {}) {
  const { app, header, footer, user, profile, db, WORKER, api } = ctx;
  const esc = typeof ctx.esc === 'function'
    ? ctx.esc
    : (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const head = typeof header === 'function' ? header() : (header || '');
  const foot = typeof footer === 'function' ? footer() : (footer || '');
  if (!app) return;

  const isAdmin = profile?.role === 'admin' || profile?.isAdmin === true;
  if (!user || !isAdmin) {
    app.innerHTML = head + `<main class="wrap" style="max-width:760px">
      <div class="card" style="text-align:center;padding:36px 20px">
        <div style="font-size:52px">🔒</div>
        <h1>لوحة الإدارة</h1>
        <p class="muted">${user
          ? 'هذه الصفحة للإدارة فقط، وحسابك الحالي ليس له صلاحية إدارة.'
          : 'سجّل دخولك بحساب الإدارة أولاً لفتح لوحة الإدارة.'}</p>
        <a class="btn" href="#/login">تسجيل الدخول</a>
        <a class="btn ghost" href="#/">العودة للرئيسية</a>
      </div></main>` + foot;
    return;
  }

  app.innerHTML = head + `<main class="wrap"><div class="card">جارٍ تحميل لوحة الإدارة…</div></main>` + foot;

  // ---------- أدوات مساعدة ----------
  const num = (n) => Number(n || 0).toLocaleString('ar-EG-u-nu-latn');
  const safeUrl = (u) => {
    const s = String(u || '').trim();
    return /^(https?:\/\/|\/|\.\/|assets\/|#)/i.test(s) ? s : '';
  };
  const when = (v) => {
    try {
      const d = v?.toDate ? v.toDate() : (v ? new Date(v) : null);
      return d && !isNaN(d) ? d.toLocaleString('ar-EG-u-nu-latn') : '';
    } catch { return ''; }
  };
  const roleOptions = (sel) => Object.entries(ROLE_LABELS)
    .map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${v}</option>`).join('');
  const statusOptions = (sel) => ['active', 'pending', 'suspended', 'rejected']
    .map((k) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${STATUS_LABELS[k]}</option>`).join('');

  async function apiCall(path, method = 'GET', body) {
    if (!api) throw new Error('لا توجد دالة api مربوطة بالخادم');
    let res;
    if (typeof api === 'function') res = await api(path, { method, body });
    else if (typeof api.request === 'function') res = await api.request(path, { method, body });
    else if (typeof api.fetch === 'function') res = await api.fetch(path, { method, body });
    else if (typeof api[method.toLowerCase()] === 'function') {
      res = method === 'GET' || method === 'DELETE'
        ? await api[method.toLowerCase()](path)
        : await api[method.toLowerCase()](path, body);
    } else throw new Error('صيغة api غير مدعومة');
    if (res && typeof res === 'object' && typeof res.json === 'function' && 'ok' in res) {
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || data?.message || `خطأ خادم ${res.status}`);
      return data;
    }
    if (res && res.ok === false) throw new Error(res.error || res.message || 'رفض الخادم الطلب');
    if (res && res.error) throw new Error(typeof res.error === 'string' ? res.error : 'رفض الخادم الطلب');
    return res ?? {};
  }

  async function workerGet(path) {
    if (!WORKER) throw new Error('رابط الخادم WORKER غير متوفر');
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 6000);
    try {
      const r = await fetch(String(WORKER).replace(/\/$/, '') + path, { signal: ctrl.signal });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data?.error || `خطأ خادم ${r.status}`);
      return data;
    } finally { clearTimeout(t); }
  }

  async function loadCollection(name) {
    if (!db) throw new Error('قاعدة البيانات db غير متوفرة');
    const snap = await getDocs(collection(db, name));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  // ---------- تحميل البيانات (كل مجموعة مستقلة حتى لا يسقط قسم بسبب قسم) ----------
  const errors = [];
  const grab = async (label, fn, fallback = []) => {
    try { return await fn(); } catch (e) { errors.push(`${label}: ${e.message || e}`); return fallback; }
  };

  const queuesP=apiCall('/admin/queues','POST',{}).then(q=>({trials:q.trials||[],deletions:q.deletions||[],parentLinks:q.parentLinks||[]})).catch(e=>{errors.push('طلبات الحصص التجريبية وحذف الحساب وربط الأبناء: '+(e.message||e));return{trials:[],deletions:[],parentLinks:[]}});
  const clientErrorsP=apiCall('/admin/client-errors','POST',{action:'list'}).then(ce=>ce.errors||[]).catch(e=>{errors.push('سجل أخطاء الموقع: '+(e.message||e));return[]});
  const collectionsP=Promise.all([
    grab('المستخدمون', () => loadCollection('users')),
    grab('منشورات المجتمع', () => loadCollection('announcements')),
    grab('منشورات إضافية', () => loadCollection('communityPosts')),
    grab('باقات Firestore', () => loadCollection('packages')),
    grab('الكوبونات', () => loadCollection('coupons')),
    grab('المحتوى', () => loadCollection('round3Items')),
    grab('إعدادات الموقع', async () => { const d = await getDoc(doc(db, 'siteSettings', 'main')); return d.exists() ? d.data() : {}; }, {}),
  ]);
  const adminPackagesP=apiCall('/admin/packages','POST',{}).then(data=>({ok:true,data})).catch(e=>({ok:false,error:e}));
  const healthP=workerGet('/health').then(data=>({ok:true,data})).catch(()=>({ok:false,data:null}));
  const [{trials,deletions,parentLinks},clientErrors,[users,announcements,communityPosts,fsPackages,coupons,content,siteSettings],adminPackagesResult,healthResult]=await Promise.all([queuesP,clientErrorsP,collectionsP,adminPackagesP,healthP]);
  let packages = [], workerReachable = false, workerPackagesError = '', packagesComplete = false;
  if(adminPackagesResult.ok){
    packages=(adminPackagesResult.data.packages||[]).map(p=>({...p,_source:'admin'}));
    packagesComplete=true;workerReachable=true;
  }else{
    const e=adminPackagesResult.error;workerPackagesError=e.message||String(e);
    let workerPackages=[];
    try{const data=await workerGet('/public/packages');workerPackages=Array.isArray(data)?data:(data.packages||data.items||data.data||[]);workerReachable=true}catch{}
    const packageMap=new Map();
    for(const p of workerPackages)if(p&&(p.id||p.title))packageMap.set(String(p.id||p.title),{...p,_source:'public'});
    for(const p of fsPackages)packageMap.set(String(p.id),{...(packageMap.get(String(p.id))||{}),...p,_source:packageMap.has(String(p.id))?'public+firestore':'firestore'});
    packages=[...packageMap.values()];
  }
  const posts = [
    ...announcements.map((p) => ({ ...p, _collection: 'announcements' })),
    ...communityPosts.map((p) => ({ ...p, _collection: 'communityPosts' })),
  ];
  const pendingPosts = posts.filter((p) => (p.status || 'pending') === 'pending');
  const pendingPeople = users.filter((u) => ['teacher', 'agent'].includes(u.role) && u.status === 'pending');
  const pendingPhotoUrl = (u) => u.pendingPhotoUrl || u.pendingPhotoURL || u.photoPendingUrl || u.pendingAvatarUrl || '';
  const pendingPhotos = users.filter((u) =>
    u.pendingPhotoFileId ||
    (['pending'].includes(u.photoStatus || u.photoApprovalStatus || u.avatarStatus || '') && pendingPhotoUrl(u)));
  const pendingBios = users.filter((u) => u.pendingBio && u.bioStatus === 'pending');
  const pendingParentLinks = (parentLinks || []).filter((r) => (r.status || 'pending') === 'pending');
  const byRole = Object.keys(ROLE_LABELS).map((r) => [r, users.filter((u) => u.role === r).length]);
  const unknownRoles = users.filter((u) => !ROLE_LABELS[u.role]).length;

  // حالة الذكاء الاصطناعي وواتساب: لا ندّعي تفعيلاً إلا إذا أكّده الخادم
  let serverStatus=healthResult.ok?healthResult.data:null;if(healthResult.ok)workerReachable=true;
  const flag = (...keys) => {
    if (!serverStatus || typeof serverStatus !== 'object') return null;
    for (const k of keys) {
      const v = k.split('.').reduce((o, part) => (o && typeof o === 'object' ? o[part] : undefined), serverStatus);
      if (v === true || v === 'enabled' || v === 'active' || v === 'on') return true;
      if (v === false || v === 'disabled' || v === 'inactive' || v === 'off') return false;
    }
    return null;
  };
  const aiOn = flag('ai', 'aiEnabled', 'ai.enabled', 'features.ai', 'assistant', 'assistantEnabled');
  const waOn = flag('whatsapp', 'whatsappEnabled', 'whatsapp.enabled', 'features.whatsapp', 'whatsappAuto');
  const webPushOn = flag('features.webPushConfigured', 'features.webPush', 'webPushConfigured');
  const parentReportsOn = flag('features.parentAutoReports');

  // جاهزية الانطلاق من البيانات الحقيقية فقط، دون أي أرقام مخترعة
  let googleDomainOk = null, googleDomains = [];
  try {
    const apiKey = ctx.auth?.app?.options?.apiKey;
    if (apiKey) {
      const r = await fetch('https://identitytoolkit.googleapis.com/v1/projects?key=' + encodeURIComponent(apiKey));
      const d = await r.json().catch(() => ({}));
      googleDomains = Array.isArray(d.authorizedDomains) ? d.authorizedDomains : [];
      googleDomainOk = googleDomains.includes(location.hostname);
    }
  } catch { googleDomainOk = null; }
  const activePackages = packages.filter((p) => p.active !== false);
  const paidPackages = activePackages.filter((p) => p.easykashUrl);
  const approvedTeachers = users.filter((u) => u.role === 'teacher' && u.status === 'active');
  const contentCount = (type) => content.filter((c) => (c.type || c.category || c.kind) === type && c.active !== false).length;
  const launchItems = [
    [activePackages.length > 0, 'باقات منشورة بأسعارك', activePackages.length ? `${num(activePackages.length)} باقة مفعّلة` : 'لا باقات مفعّلة بعد — أنشئها من قسم الباقات', 'adm-packages'],
    [paidPackages.length > 0, 'رابط EasyKash للدفع', paidPackages.length ? `مضاف في ${num(paidPackages.length)} باقة مفعّلة` : 'فارغ — أضفه بنفسك داخل كل باقة وقت تجهيزه', 'adm-packages'],
    [approvedTeachers.length > 0, 'معلمون معتمدون منشورون', approvedTeachers.length ? `${num(approvedTeachers.length)} معلم معتمد` : 'لا معلمين معتمدين بعد — اعتمد من قسم الاعتمادات', 'adm-approvals'],
    [contentCount('freeLesson') > 0, 'دروس مجانية منشورة', contentCount('freeLesson') ? `${num(contentCount('freeLesson'))} درس مجاني` : 'أضف درساً مجانياً حقيقياً من قسم المحتوى', 'adm-content'],
    [contentCount('testimonial') > 0, 'آراء أولياء أمور حقيقية', contentCount('testimonial') ? `${num(contentCount('testimonial'))} رأي منشور` : 'أضف رأياً حقيقياً فقط من قسم المحتوى', 'adm-content'],
    [googleDomainOk === true, 'المتابعة بحساب جوجل', googleDomainOk === true ? 'نطاق الموقع معتمد في Firebase' : googleDomainOk === false ? `نطاق ${location.hostname} غير مضاف في Firebase Authentication ← Settings ← Authorized domains` : 'تعذّر التحقق من نطاقات Firebase الآن', 'adm-launch'],
    [Boolean(siteSettings.ga4Id), 'قياس Google Analytics 4', siteSettings.ga4Id ? 'معرّف GA4 مضاف' : 'فارغ — أضف معرّفك من إعدادات الموقع', 'adm-settings'],
    [Boolean(siteSettings.metaPixelId), 'قياس Meta Pixel', siteSettings.metaPixelId ? 'معرّف Pixel مضاف' : 'فارغ — أضفه قبل حملة فيسبوك من إعدادات الموقع', 'adm-settings'],
    [aiOn === true, 'المساعد الذكي', aiOn === true ? 'مفعّل على الخادم' : 'يحتاج مفتاح مزوّد على الخادم فقط', 'adm-services'],
    [waOn === true, 'واتساب التلقائي', waOn === true ? 'مفعّل على الخادم' : 'اليدوي متاح؛ التلقائي يحتاج مزوّد رسائل على الخادم', 'adm-services'],
    [webPushOn === true, 'إشعارات دفع المتصفح', webPushOn === true ? 'مفعّلة على الخادم بمفاتيح VAPID متطابقة' : 'غير مؤكدة على الخادم — لا يكفي وجود مفتاح عام وحده', 'adm-launch'],
    [parentReportsOn === true, 'تقارير ولي الأمر التلقائية', parentReportsOn === true ? 'أسبوعية وبعد الحصة وعند انخفاض المستوى' : 'غير مؤكدة على الخادم', 'adm-approvals'],
    [clientErrors.length === 0, 'أخطاء الموقع المسجلة', clientErrors.length ? `${num(clientErrors.length)} خطأ يحتاج مراجعة` : 'لا أخطاء مسجلة', 'adm-client-errors'],
  ];
  const launchDone = launchItems.filter((x) => x[0]).length;

  // ---------- أقسام الواجهة ----------
  const stat = (icon, value, label, sub = '') => `<div class="card" style="text-align:center">
    <div style="font-size:34px">${icon}</div><b style="font-size:30px;display:block">${esc(value)}</b>
    <div>${esc(label)}</div>${sub ? `<div class="muted" style="font-size:13px">${esc(sub)}</div>` : ''}</div>`;

  const userCard = (u) => `<div class="card adm-user" data-search="${esc(`${u.name || ''} ${u.email || ''} ${u.phone || ''} ${ROLE_LABELS[u.role] || u.role || ''}`.toLowerCase())}">
    <div class="row">
      ${safeUrl(u.photoURL || u.avatarUrl || u.photoUrl) ? `<img class="avatar" src="${esc(safeUrl(u.photoURL || u.avatarUrl || u.photoUrl))}" alt="صورة في أكاديمية يلا نتعلم" loading="lazy" decoding="async">` : '<span style="font-size:34px">👤</span>'}
      <div style="flex:1;min-width:180px"><b>${esc(u.name || 'بدون اسم')}</b>
        <span class="badge">${esc(ROLE_LABELS[u.role] || u.role || 'غير محدد')}</span>
        <span class="badge">${esc(STATUS_LABELS[u.status] || u.status || 'غير محددة')}</span>
        <div class="muted" style="font-size:13px">${esc(u.email || '')} ${u.phone ? '• ' + esc(u.phone) : ''} ${u.country ? '• ' + esc(u.country) : ''} ${u.subject ? '• ' + esc(u.subject) : ''}</div>
        <div class="muted" style="font-size:12px">المعرّف: ${esc(u.id)}${u.createdAt ? ' • سجّل: ' + esc(when(u.createdAt)) : ''}</div>
      </div>
    </div>
    <div class="row mt">
      <label style="flex:1;min-width:140px">الدور<select id="role-${esc(u.id)}">${roleOptions(u.role)}</select></label>
      <label style="flex:1;min-width:140px">الحالة<select id="status-${esc(u.id)}">${statusOptions(u.status || 'active')}</select></label>
      <button class="btn sm" data-action="save-user" data-id="${esc(u.id)}">حفظ الدور والحالة</button>
      <button class="btn sm red" data-action="delete-user" data-id="${esc(u.id)}">🗑️ حذف المستخدم</button>
    </div></div>`;

  const personApproval = (u) => `<div class="card">
    <b>${esc(u.name || 'بدون اسم')}</b> <span class="badge">${esc(ROLE_LABELS[u.role])}</span>
    <div class="muted">${esc(u.email || '')} ${u.phone ? '• ' + esc(u.phone) : ''} ${u.country ? '• ' + esc(u.country) : ''} ${u.subject ? '• المادة: ' + esc(u.subject) : ''}</div>
    ${u.bio ? `<p>${esc(u.bio)}</p>` : ''}
    <div class="row mt">
      <button class="btn sm emerald" data-action="approve-person" data-id="${esc(u.id)}">✅ اعتماد وتفعيل</button>
      <button class="btn sm red" data-action="reject-person" data-id="${esc(u.id)}">رفض</button>
    </div></div>`;

  const postApproval = (p) => `<div class="card">
    <b>${esc(p.title || p.authorName || 'منشور')}</b>
    <span class="badge">${esc(p.authorName || p.authorId || '')}</span>
    <p>${esc(p.body || p.text || '')}</p>
    ${safeUrl(p.imageUrl || p.imageURL) ? `<img src="${esc(safeUrl(p.imageUrl || p.imageURL))}" style="max-width:260px;border-radius:16px" alt="صورة في أكاديمية يلا نتعلم" loading="lazy" decoding="async">` : ''}
    <div class="muted" style="font-size:12px">${esc(when(p.createdAt))}</div>
    <div class="row mt">
      <button class="btn sm emerald" data-action="approve-post" data-id="${esc(p.id)}" data-col="${esc(p._collection)}">✅ نشر</button>
      <button class="btn sm red" data-action="reject-post" data-id="${esc(p.id)}" data-col="${esc(p._collection)}">رفض</button>
      <button class="btn sm ghost" data-action="delete-post" data-id="${esc(p.id)}" data-col="${esc(p._collection)}">حذف</button>
    </div></div>`;

  const photoApproval = (u) => {
    const img = safeUrl(pendingPhotoUrl(u) || u.photoURL || u.avatarUrl || u.photoUrl);
    return `<div class="card" style="text-align:center">
      ${img || u.pendingPhotoFileId ? `<img ${img ? `src="${esc(img)}"` : ''} data-pending-photo="${esc(u.pendingPhotoFileId || '')}" style="width:130px;height:130px;object-fit:cover;border-radius:20px" alt="الصورة بانتظار الاعتماد" loading="lazy" decoding="async">` : '<div style="font-size:44px">🖼️</div>'}
      <div><b>${esc(u.name || 'بدون اسم')}</b> <span class="badge">${esc(ROLE_LABELS[u.role] || u.role || '')}</span></div>
      <p class="muted" style="font-size:13px">الصورة لا تظهر للطلاب قبل الاعتماد. بطاقة الهوية للإدارة فقط ولا تُعرض أو تُنشر هنا.</p>
      <div class="row" style="justify-content:center">
        <button class="btn sm emerald" data-action="approve-photo" data-id="${esc(u.id)}">✅ اعتماد الصورة</button>
        <button class="btn sm red" data-action="reject-photo" data-id="${esc(u.id)}">رفض الصورة</button>
      </div></div>`;
  };

  const bioApproval = (u) => `<div class="card">
    <b>${esc(u.name || 'بدون اسم')}</b> <span class="badge">${esc(ROLE_LABELS[u.role] || u.role || '')}</span>
    <p>${esc(u.pendingBio)}</p>
    <div class="row mt">
      <button class="btn sm emerald" data-action="approve-bio" data-id="${esc(u.id)}">✅ اعتماد النبذة</button>
      <button class="btn sm red" data-action="reject-bio" data-id="${esc(u.id)}">رفض النبذة</button>
    </div></div>`;

  const packageCard = (p) => `<div class="card">
    ${(safeUrl(p.imageUrl) || p.imageFileId) ? `<img src="${esc(safeUrl(p.imageUrl) || (String(WORKER || '').replace(/\/$/, '') + '/public/package-image/' + p.imageFileId))}" style="width:100%;max-height:180px;object-fit:cover;border-radius:16px" alt="صورة ${esc(p.title || 'باقة')} في أكاديمية يلا نتعلم" loading="lazy" decoding="async">` : ''}
    <h3 style="margin:8px 0">${esc(p.title || 'باقة بدون عنوان')} ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ''}</h3>
    <p><b style="font-size:22px">${esc(p.price ?? '—')} ${esc(p.currency || '')}</b>
    ${(p.compareAt ?? p.compareAtPrice) ? `<s class="muted">${esc(p.compareAt ?? p.compareAtPrice)}</s>` : ''}</p>
    <p class="muted">${(p.sessions || p.sessionsCount) ? esc(p.sessions || p.sessionsCount) + ' حصة • ' : ''}${p.durationDays ? esc(p.durationDays) + ' يوم • ' : ''}${p.active === false ? '⛔ غير مفعّلة' : '✅ مفعّلة'}</p>
    <p class="muted" style="font-size:13px">${p.easykashUrl ? '✅ رابط EasyKash مضاف — زر الدفع يظهر للمسجلين' : '⚠️ رابط EasyKash فارغ — الدفع غير مفعّل لهذه الباقة بعد'}</p>
    <div class="row">
      <button class="btn sm" data-action="edit-package" data-id="${esc(p.id || '')}">✏️ تعديل</button>
      <button class="btn sm ghost" data-action="toggle-package" data-id="${esc(p.id || '')}">${p.active === false ? 'تفعيل' : 'إيقاف'}</button>
      <button class="btn sm red" data-action="delete-package" data-id="${esc(p.id || '')}">حذف</button>
      ${p.easykashUrl ? `<a class="btn sm ghost" href="${esc(p.easykashUrl)}" target="_blank" rel="noopener">اختبار رابط EasyKash</a>` : ''}
    </div></div>`;

  const couponCard = (c) => `<div class="card">
    <b style="font-size:20px" dir="ltr">${esc(c.code || '')}</b>
    <span class="badge">${c.active === false ? '⛔ موقوف' : '✅ مفعّل'}</span>
    <p>${(c.discountType || c.type) === 'fixed' ? 'خصم ثابت' : 'خصم نسبة'}:
       <b>${esc(c.discountValue ?? c.value ?? c.amount ?? '—')}${(c.discountType || c.type) === 'fixed' ? '' : '%'}</b></p>
    <p class="muted" style="font-size:13px">${c.expiresAt ? 'ينتهي: ' + esc(String(c.expiresAt).slice(0, 10)) + ' • ' : ''}
       الاستخدام: ${esc(c.usedCount ?? 0)}${(c.maxUses ?? c.usageLimit) ? ' / ' + esc(c.maxUses ?? c.usageLimit) : ''}</p>
    ${c.description ? `<p class="muted">${esc(c.description)}</p>` : ''}
    <div class="row">
      <button class="btn sm" data-action="edit-coupon" data-id="${esc(c.id)}">✏️ تعديل</button>
      <button class="btn sm red" data-action="delete-coupon" data-id="${esc(c.id)}">حذف</button>
    </div></div>`;

  const contentCard = (it) => `<div class="card adm-content" data-type="${esc(it.type || it.category || '')}">
    ${safeUrl(it.imageUrl) ? `<img src="${esc(safeUrl(it.imageUrl))}" style="width:100%;max-height:160px;object-fit:cover;border-radius:16px" alt="صورة في أكاديمية يلا نتعلم" loading="lazy" decoding="async">` : ''}
    <h3 style="margin:8px 0">${esc(it.title || 'بدون عنوان')}</h3>
    <span class="badge">${esc(CONTENT_TYPES[it.type] || CONTENT_TYPES[it.category] || it.type || 'محتوى')}</span>
    <span class="badge">${it.active === false ? '⛔ مخفي' : '✅ ظاهر'}</span>
    ${it.description ? `<p class="muted">${esc(it.description)}</p>` : ''}
    <p class="muted" style="font-size:13px">${it.subject ? esc(it.subject) + ' • ' : ''}${it.grade ? esc(it.grade) + ' • ' : ''}${it.teacherName ? esc(it.teacherName) + ' • ' : ''}${it.price ? esc(it.price) + ' ' + esc(it.currency || '') : ''}</p>
    ${it.scheduleText || it.startsAt ? `<p class="muted" style="font-size:13px">🕐 ${esc(it.scheduleText || '')} ${it.startsAt ? esc(String(it.startsAt).slice(0, 16).replace('T', ' ')) : ''} ${esc(it.timezone || '')}</p>` : ''}
    <div class="row">
      ${safeUrl(it.url || it.link) ? `<a class="btn sm ghost" href="${esc(safeUrl(it.url || it.link))}" target="_blank" rel="noopener">فتح الرابط</a>` : ''}
      <button class="btn sm" data-action="edit-content" data-id="${esc(it.id)}">✏️ تعديل</button>
      <button class="btn sm red" data-action="delete-content" data-id="${esc(it.id)}">حذف</button>
    </div></div>`;

  const empty = (text) => `<div class="card" style="text-align:center"><p class="muted">${esc(text)}</p></div>`;

  app.innerHTML = head + `
  <style>
    .adm-nav{display:flex;gap:8px;overflow-x:auto;padding:10px 0}
    .adm-nav a{white-space:nowrap}
    .adm-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:0 14px}
    .adm-form .full{grid-column:1/-1}
    .adm-sec{margin:26px 0}
    .adm-check{display:flex;gap:8px;align-items:center;padding:12px 0}
    .adm-check input{width:auto;margin:0}
  </style>
  <main class="wrap" id="adminRoot">
    <section class="uni-adminhero"><img src="assets/adm-hero.jpg" alt="لوحة تحكم أكاديمية يلا نتعلم" loading="lazy" decoding="async"><div><h1>لوحة التحكم</h1><p>أهلاً بعودتك 👋 إليك ملخص نشاط الأكاديمية اليوم</p></div></section>
    <p class="muted">أهلاً ${esc(profile?.name || '')} — صلاحيات كاملة: المستخدمون والاعتمادات والباقات والكوبونات والمحتوى والنسخة الاحتياطية.</p>
    ${lastMessage ? `<div class="card" role="status" style="background:#ecfdf5;border-color:#a7f3d0;margin-bottom:12px"><b>${esc(lastMessage)}</b></div>` : ''}
    ${errors.length ? `<div class="card" style="background:#fef2f2;border-color:#fecaca;margin-bottom:12px">
      <b>تنبيه: تعذّر تحميل بعض البيانات</b>
      ${errors.map((e) => `<div class="muted" style="font-size:13px">${esc(e)}</div>`).join('')}
      <div class="muted" style="font-size:13px">غالباً بسبب قواعد أمان Firestore أو عدم تفعيل حساب الإدارة بعد — الأقسام الأخرى تعمل كما هي.</div></div>` : ''}

    <nav class="adm-nav">
      ${[['📊 الأرقام', 'adm-numbers'], ['👥 المستخدمون', 'adm-users'], ['✅ الاعتمادات', 'adm-approvals'],
         ['🎁 الباقات', 'adm-packages'], ['🏷️ الكوبونات', 'adm-coupons'], ['📚 المحتوى', 'adm-content'],
         ['🎓 الحصص التجريبية', 'adm-trials'], ['🗑️ حذف الحساب', 'adm-deletions'],
         ['📣 نشر منشور', 'adm-publish'], ['⚙️ إعدادات الموقع والأيقونات', 'adm-settings'], ['💾 النسخة الاحتياطية', 'adm-backup'], ['🤖 الخدمات', 'adm-services'], ['🧯 أخطاء الموقع', 'adm-client-errors'], ['🚀 تجهيز الانطلاق', 'adm-launch']]
        .map(([t, id]) => `<a class="chip" href="javascript:void(0)" data-action="scroll" data-target="${id}">${t}</a>`).join('')}
      <button class="btn sm ghost" data-action="refresh">🔄 تحديث البيانات</button>
    </nav>

    
    <section class="adm-sec" id="adm-identity"><div class="card" style="text-align:center;background:linear-gradient(135deg,#fff7ed,#ffedd5);border:2px solid #fdba74">
      <div style="position:relative;width:130px;margin:0 auto">
        <img id="adm-photo" src="${esc(safeUrl(profile?.photoURL || profile?.avatarUrl || siteSettings.adminPhotoUrl) || 'assets/logo.png')}" style="width:130px;height:130px;object-fit:cover;border-radius:50%;border:4px solid #ea580c;background:#fff" alt="شعار أكاديمية يلا نتعلم" loading="eager" decoding="async">
        <label for="adm-photo-file" title="تغيير صورة الإدارة" style="position:absolute;bottom:2px;inset-inline-end:2px;width:40px;height:40px;border-radius:50%;background:#ea580c;color:#fff;font-size:26px;line-height:38px;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.25)">＋</label>
        <input id="adm-photo-file" type="file" accept="image/*" style="display:none">
      </div>
      <h1 style="margin:10px 0 2px">أكاديمية يلا نتعلم</h1>
      <div><span class="badge">🛡️ إدارة الأكاديمية — جميع الصلاحيات</span></div>
      <p class="muted" id="adm-bio-view">${esc(profile?.bio || siteSettings.adminBio || 'أكاديمية للتعليم عن بعد لجميع المواد والمناهج ودول الخليج')}</p>
      <form data-form="admin-bio" style="max-width:640px;margin:0 auto;text-align:right">
        <label>نبذة عن إدارة الأكاديمية<textarea id="adm-bio" rows="2" placeholder="اكتب نبذة مختصرة تظهر باسم أكاديمية يلا نتعلم">${esc(profile?.bio || siteSettings.adminBio || '')}</textarea></label>
        <button class="btn" type="submit">💾 حفظ النبذة</button>
      </form>
      <p class="muted" style="font-size:13px">اضغط علامة ＋ على الشعار لتغيير صورة بروفايل الإدارة — تُنشر فوراً باسم الأكاديمية.</p>
    </div></section>

    <section class="adm-sec" id="adm-publish"><h2>📣 نشر منشور باسم أكاديمية يلا نتعلم</h2>
      <form class="card" data-form="admin-post">
        <div class="adm-form">
          <label>عنوان المنشور<input id="post-title" placeholder="إعلان من إدارة الأكاديمية"></label>
          <label>التصنيف<select id="post-category"><option value="announcements">📣 إعلان</option><option value="posts">منشور</option><option value="challenges">🏆 تحدي / مسابقة</option><option value="questions">سؤال</option></select></label>
          <label class="full">نص المنشور *<textarea id="post-body" rows="3" required placeholder="اكتب منشور الإدارة هنا..."></textarea></label>
          <label class="adm-check"><input type="checkbox" id="post-pinned"> 📌 تثبيت المنشور أعلى المجتمع</label>
        </div>
        <button class="btn" type="submit">📣 نشر الآن في المجتمع</button>
        <a class="btn ghost" href="#/community">فتح المجتمع والإشراف</a>
      </form>
      <h3>أحدث منشورات المجتمع (${num(posts.length)})</h3>
      <div class="grid">${posts.length ? posts.slice(0, 20).map((p) => `<div class="card">
        <b>${esc(p.title || p.authorName || 'منشور')}</b> <span class="badge">${esc(p.authorName || '')}</span>
        <span class="badge">${esc(STATUS_LABELS[p.status] || p.status || 'منشور')}</span>${p.pinned ? ' <span class="badge">📌 مثبت</span>' : ''}
        <p>${esc(String(p.body || p.text || '').slice(0, 300))}</p>
        <div class="row">
          <button class="btn sm ghost" data-action="pin-post" data-id="${esc(p.id)}" data-col="${esc(p._collection)}" data-pinned="${p.pinned ? '1' : ''}">${p.pinned ? 'إلغاء التثبيت' : '📌 تثبيت'}</button>
          <button class="btn sm red" data-action="delete-post" data-id="${esc(p.id)}" data-col="${esc(p._collection)}">حذف</button>
        </div></div>`).join('') : empty('لا منشورات بعد.')}</div>
    </section>

    <section class="adm-sec" id="adm-settings"><h2>⚙️ إعدادات الموقع والأيقونات والمزايا</h2>
      <form class="card" data-form="site-settings">
        <p class="muted">تحكّم في ظهور أيقونات ومزايا الموقع للزوار والطلاب — التغيير يسري فور الحفظ.</p>
        <div class="adm-form">
          ${[['community','👥 المجتمع'],['teachers','🧑‍🏫 المعلمون'],['pricing','🎁 الباقات والأسعار'],['freeLessons','🎬 الدروس المجانية'],['games','🎮 الألعاب'],['store','📖 متجر الملازم'],['assistant','🤖 المساعد الذكي'],['trial','🎓 الحصة التجريبية'],['installPopup','📱 نافذة تثبيت التطبيق']].map(([k,t])=>`<label class="adm-check"><input type="checkbox" id="set-${k}" ${siteSettings.features?.[k]===false?'':'checked'}> ${t}</label>`).join('')}
          <label class="full">شريط إعلان أعلى الموقع (فارغ = لا يظهر)<input id="set-banner" value="${esc(siteSettings.bannerText || '')}" placeholder="مثال: التسجيل مفتوح للفصل الجديد"></label>
          <label>رقم واتساب الأكاديمية<input id="set-whatsapp" value="${esc(siteSettings.whatsapp || '201020423446')}"></label>
          <label>اسم الأكاديمية<input id="set-name" value="${esc(siteSettings.academyName || 'أكاديمية يلا نتعلم')}"></label>
          <label>معرّف Google Analytics 4 (GA4) — فارغ = معطّل<input id="set-ga4" dir="ltr" autocomplete="off" placeholder="G-XXXXXXXXXX" value="${esc(siteSettings.ga4Id || '')}"></label>
          <label>معرّف Meta Pixel — فارغ = معطّل<input id="set-pixel" dir="ltr" inputmode="numeric" autocomplete="off" placeholder="أرقام فقط" value="${esc(siteSettings.metaPixelId || '')}"></label><label>مزود المساعد الذكي (الاسم فقط — المفتاح على الخادم لا هنا)<input id="set-ai-provider" placeholder="مثال: OpenAI / Gemini" value="${esc(siteSettings.providers?.ai||'')}"></label>
<label>مزود واتساب التلقائي (الاسم فقط)<input id="set-wa-provider" placeholder="اسم المزود عند التعاقد" value="${esc(siteSettings.providers?.whatsapp||'')}"></label>
<label>مزود الفيديو المباشر (الاسم فقط)<input id="set-video-provider" placeholder="مثال: Zoom / Daily" value="${esc(siteSettings.providers?.video||'')}"></label>
<label>إشعارات دفع المتصفح (تُضبط مفاتيحها على الخادم فقط)<input id="set-vapid" dir="ltr" readonly value="${webPushOn===true?'مفعّلة على الخادم ✅':'غير مفعّلة بعد'}"></label>
          <p class="muted" style="font-size:13px">التحليلات لا تُحمّل للزوار إلا إذا أدخلت معرّفاً صحيحاً ووافق الزائر من شريط الموافقة. الأحداث: زيارة صفحة، تسجيل، طلب حصة تجريبية، ضغط واتساب — دون بيانات شخصية.</p>
        </div>
        <button class="btn" type="submit">💾 حفظ إعدادات الموقع</button>
      </form>
    </section>

    <section class="adm-sec" id="adm-numbers"><h2>📊 الأرقام</h2>
      <div class="grid">
        ${stat('👥', num(users.length), 'إجمالي المستخدمين')}
        ${byRole.map(([r, c]) => stat({ student: '🎒', teacher: '🧑‍🏫', parent: '👨‍👩‍👧', agent: '🤝', admin: '🛠️' }[r], num(c), ROLE_LABELS[r])).join('')}
        ${unknownRoles ? stat('❓', num(unknownRoles), 'دور غير محدد') : ''}
        ${stat('📝', num(pendingPosts.length), 'منشورات بانتظار الاعتماد', `من إجمالي ${num(posts.length)} منشور`)}
        ${stat('🎁', num(packages.length), 'الباقات', `${num(packages.filter((p) => p.active !== false).length)} مفعّلة`)}
        ${stat('✅', num(pendingPeople.length + pendingPhotos.length), 'طلبات اعتماد معلّقة', `${num(pendingPeople.length)} معلم/وكيل • ${num(pendingPhotos.length)} صورة`)}
        ${stat('🏷️', num(coupons.length), 'الكوبونات')}
        ${stat('📚', num(content.length), 'عناصر المحتوى')}
        ${stat('🎓', num(trials.filter((t) => (t.status || 'pending') === 'pending').length), 'حصص تجريبية جديدة', `من إجمالي ${num(trials.length)} طلب`)}
        ${stat('🗑️', num(deletions.filter((d) => (d.status || 'pending') === 'pending').length), 'طلبات حذف حساب معلّقة')}
      </div>
    </section>

    <section class="adm-sec" id="adm-users"><h2>👥 المستخدمون (${num(users.length)})</h2>
      
      <form class="card" data-form="add-user">
        <h3>➕ إضافة معلم / طالب / ولي أمر / وكيل</h3>
        <div class="adm-form">
          <label>الاسم *<input id="nu-name" required></label>
          <label>الإيميل *<input id="nu-email" type="email" required></label>
          <label>كلمة سر مؤقتة *<input id="nu-pass" type="text" required minlength="6" placeholder="يسلّمها للمستخدم ويغيّرها"></label>
          <label>الصفة<select id="nu-role"><option value="teacher">معلم</option><option value="student">طالب</option><option value="parent">ولي أمر</option><option value="agent">وكيل تعليمي</option></select></label>
          <label>رقم واتساب<input id="nu-phone"></label>
          <label>المادة (للمعلم)<input id="nu-subject"></label>
          <label>الدولة<input id="nu-country"></label>
          <label>الصف (للطالب)<input id="nu-grade"></label>
          <label>الحالة<select id="nu-status"><option value="active">نشط فوراً</option><option value="pending">بانتظار الاعتماد</option></select></label>
        </div>
        <button class="btn" type="submit">➕ إنشاء الحساب وإضافته</button>
        <p class="muted" style="font-size:13px">يُنشأ حساب دخول حقيقي بالإيميل وكلمة السر المؤقتة، ويظهر فوراً في قائمة المستخدمين.</p>
      </form>
      <input id="adm-user-search" type="search" placeholder="ابحث بالاسم أو الإيميل أو رقم الواتساب أو الدور...">
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))">
        ${users.length ? users.slice(0, 300).map(userCard).join('') : empty('لا مستخدمون محمّلون بعد — تأكد من قواعد Firestore وصلاحية حساب الإدارة.')}
      </div>
      ${users.length > 300 ? `<p class="muted">يُعرض أول 300 مستخدم — استخدم البحث للوصول للباقي.</p>` : ''}
      <p class="muted" style="font-size:13px">حفظ الدور/الحالة يكتب في Firestore (مجموعة users)${api ? ' وينادي أيضاً /admin/user-role على الخادم لتحديث صلاحيات الحساب' : ' — مناداة الخادم /admin/user-role تتفعّل تلقائياً عند ربط دالة api من app.js'}.</p>
    </section>

    <section class="adm-sec" id="adm-approvals"><h2>✅ قائمة الاعتمادات</h2>
      <h3>🧑‍🏫 معلمون ووكلاء بانتظار الاعتماد (${num(pendingPeople.length)})</h3>
      <div class="grid">${pendingPeople.length ? pendingPeople.map(personApproval).join('') : empty('لا طلبات معلمين أو وكلاء معلّقة الآن.')}</div>
      <h3>👥 منشورات المجتمع بانتظار الاعتماد (${num(pendingPosts.length)})</h3>
      <div class="grid">${pendingPosts.length ? pendingPosts.map(postApproval).join('') : empty('لا منشورات معلّقة الآن.')}</div>
      <h3>🖼️ صور بروفايل بانتظار الاعتماد (${num(pendingPhotos.length)})</h3>
      <div class="grid">${pendingPhotos.length ? pendingPhotos.map(photoApproval).join('') : empty('لا صور معلّقة الآن.')}</div>
      <h3>✎ نبذات بانتظار الاعتماد (${num(pendingBios.length)})</h3>
      <div class="grid">${pendingBios.length ? pendingBios.map(bioApproval).join('') : empty('لا نبذات معلّقة الآن.')}</div>
      <h3>👨‍👩‍👧 ربط أبناء بأولياء الأمور (${num(pendingParentLinks.length)})</h3>
      <p class="muted">اعتماد الربط يفعّل تقارير ولي الأمر التلقائية لهذا الطالب.</p>
      <div class="grid">${pendingParentLinks.length ? pendingParentLinks.map((r) => `<div class="card">
        <b>${esc(r.studentName || 'طالب')}</b> <span class="badge">${esc(r.grade || '')}</span>
        <div class="muted">ولي الأمر: ${esc(users.find((u) => u.id === r.parentId)?.name || r.parentName || r.parentId || '')} • كود الطالب: ${esc(r.studentCode || '')}${r.createdAt ? ' • وصل: ' + esc(when(r.createdAt)) : ''}</div>
        <div class="row mt">
          <button class="btn sm emerald" data-action="approve-parent-link" data-id="${esc(r.id)}">✅ اعتماد الربط</button>
          <button class="btn sm red" data-action="reject-parent-link" data-id="${esc(r.id)}">رفض</button>
        </div></div>`).join('') : empty('لا طلبات ربط أبناء معلّقة الآن.')}</div>
    </section>

    <section class="adm-sec" id="adm-packages"><h2>🎁 الباقات والأسعار (${num(packages.length)})</h2>
      ${packagesComplete
        ? '<p class="muted">✅ تُعرض كل الباقات من الخادم بالسعر ورابط EasyKash، مفعّلة وموقوفة — عدّل السعر أو الرابط واضغط حفظ وسيظهر للمسجلين فوراً.</p>'
        : `<p class="muted">⚠️ تعذّر جلب قائمة باقات الإدارة الكاملة (${esc(workerPackagesError)}) — المعروض بديل ناقص قد يخفي السعر/الرابط/الموقوفة، فلا تعدّل باقة قائمة حتى تعود القائمة الكاملة.</p>`}
      <form class="card" data-form="package">
        <h3 id="adm-package-form-title">➕ باقة جديدة</h3>
        <input type="hidden" id="pkg-id">
        <div class="adm-form">
          <label>عنوان الباقة *<input id="pkg-title" required placeholder="مثال: باقة شهرية"></label>
          <label>السعر *<input id="pkg-price" type="number" min="0" step="any" required></label>
          <label>العملة<select id="pkg-currency">${CURRENCIES.map((c) => `<option>${c}</option>`).join('')}</select></label>
          <label>عدد الحصص<input id="pkg-sessions" type="number" min="1" step="1"></label>
          <label>مدة الباقة بالأيام<input id="pkg-durationDays" type="number" min="1" step="1" placeholder="مثال: 30"></label>
          <label>السعر قبل الخصم (compareAt)<input id="pkg-compareAt" type="number" min="0" step="any"></label>
          <label>شارة العرض (badge)<input id="pkg-badge" placeholder="مثال: الأكثر مبيعاً"></label>
          <label class="full">رابط صورة الباقة (imageUrl)<input id="pkg-imageUrl" type="url" placeholder="https://..."></label>
          <label class="full">أو ارفع صورة الباقة من جهازك<input id="pkg-imageFile" type="file" accept="image/*"></label>
          <input type="hidden" id="pkg-imageFileId">
          <label class="full">رابط الدفع EasyKash — اتركه فارغاً حتى تجهّزه بنفسك<input id="pkg-easykashUrl" type="url" placeholder="فارغ = الدفع غير مفعّل لهذه الباقة"></label>
          <label>المعلم المرتبط (اختياري — تظهر في بروفايله)<select id="pkg-teacherId"><option value="">باقة عامة للأكاديمية</option>${users.filter((u) => u.role === 'teacher' && u.status === 'active').map((u) => `<option value="${esc(u.id)}">${esc(u.name || u.email || u.id)}${u.subject ? ' — ' + esc(u.subject) : ''}</option>`).join('')}</select></label>
          <label>المادة (اختياري)<input id="pkg-subject"></label>
          <label>الصف / المرحلة (اختياري)<input id="pkg-grade"></label>
          <label class="full">وصف الباقة<textarea id="pkg-description" rows="2"></textarea></label>
          <label class="adm-check"><input type="checkbox" id="pkg-active" checked> باقة مفعّلة وظاهرة للطلاب</label>
        </div>
        <div class="row">
          <button class="btn" type="submit">💾 حفظ الباقة</button>
          <button class="btn ghost" type="button" data-action="reset-package">إلغاء التعديل / باقة جديدة</button>
        </div>
        <p class="muted" style="font-size:13px">السعر ورابط EasyKash يُحفظان على الخادم ويظهران للمسجلين في صفحة الباقات؛ اترك رابط EasyKash فارغاً حتى تجهّزه بنفسك، وسيبقى الدفع غير مفعّل لتلك الباقة.</p>
      </form>
      <div class="grid mt">${packages.length ? packages.map(packageCard).join('') : empty('لا باقات منشورة بعد — أنشئ أول باقة من النموذج بالأعلى وستظهر في صفحة الأسعار.')}</div>
    </section>

    <section class="adm-sec" id="adm-coupons"><h2>🏷️ كوبونات الخصم (${num(coupons.length)})</h2>
      <form class="card" data-form="coupon">
        <h3 id="adm-coupon-form-title">➕ كوبون جديد</h3>
        <input type="hidden" id="cpn-id">
        <div class="adm-form">
          <label>كود الكوبون *<input id="cpn-code" required placeholder="YALLA10" style="text-transform:uppercase"></label>
          <label>نوع الخصم<select id="cpn-type"><option value="percent">نسبة %</option><option value="fixed">مبلغ ثابت</option></select></label>
          <label>قيمة الخصم *<input id="cpn-value" type="number" min="0" step="any" required></label>
          <label>تاريخ الانتهاء<input id="cpn-expiresAt" type="date"></label>
          <label>أقصى عدد استخدامات<input id="cpn-maxUses" type="number" min="0" step="1" placeholder="فارغ = بلا حد"></label>
          <label>وصف<input id="cpn-description"></label>
          <label class="adm-check"><input type="checkbox" id="cpn-active" checked> كوبون مفعّل</label>
        </div>
        <div class="row">
          <button class="btn" type="submit">💾 حفظ الكوبون</button>
          <button class="btn ghost" type="button" data-action="reset-coupon">إلغاء التعديل / كوبون جديد</button>
        </div>
      </form>
      <div class="grid mt">${coupons.length ? coupons.map(couponCard).join('') : empty('لا كوبونات بعد.')}</div>
    </section>

    <section class="adm-sec" id="adm-content"><h2>📚 المحتوى: دروس مجانية وألعاب ومتجر ومكتبة (${num(content.length)})</h2>
      <form class="card" data-form="content">
        <h3 id="adm-content-form-title">➕ عنصر محتوى جديد</h3>
        <input type="hidden" id="cnt-id">
        <div class="adm-form">
          <label>النوع<select id="cnt-type">${Object.entries(CONTENT_TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
          <label>العنوان *<input id="cnt-title" required></label>
          <label>المادة<input id="cnt-subject" placeholder="مثال: الأحياء"></label>
          <label>الصف / المرحلة<input id="cnt-grade"></label>
          <label>السعر (للمتجر فقط)<input id="cnt-price" type="number" min="0" step="any"></label>
          <label>العملة<select id="cnt-currency">${CURRENCIES.map((c) => `<option>${c}</option>`).join('')}</select></label>
          <label class="full">رابط المحتوى (فيديو / لعبة / ملف)<input id="cnt-url" type="url" placeholder="https://..."></label>
          <label class="full">رابط الصورة<input id="cnt-imageUrl" type="url" placeholder="https://..."></label>
          <label>اسم المعلم / صاحب الرأي<input id="cnt-teacherName"></label><label>الدولة (للرأي)<select id="cnt-country"><option value="">كل الدول</option><option>السعودية</option><option>قطر</option><option>الإمارات</option><option>الكويت</option><option>عُمان</option><option>البحرين</option></select></label>
          <label>موعد الدرس (نصاً)<input id="cnt-scheduleText" placeholder="مثال: كل سبت 7 مساءً بتوقيت الرياض"></label>
          <label>تاريخ ووقت الدرس<input id="cnt-startsAt" type="datetime-local"></label>
          <label>المنطقة الزمنية<select id="cnt-timezone"><option value="">—</option><option value="Asia/Riyadh">السعودية</option><option value="Asia/Qatar">قطر</option><option value="Asia/Dubai">الإمارات</option><option value="Asia/Kuwait">الكويت</option><option value="Asia/Muscat">عُمان</option><option value="Asia/Bahrain">البحرين</option><option value="Africa/Cairo">مصر</option></select></label>
          <label class="full">الوصف<textarea id="cnt-description" rows="2"></textarea></label>
          <label class="adm-check"><input type="checkbox" id="cnt-active" checked> ظاهر للطلاب</label>
        </div>
        <div class="row">
          <button class="btn" type="submit">💾 حفظ المحتوى</button>
          <button class="btn ghost" type="button" data-action="reset-content">إلغاء التعديل / عنصر جديد</button>
        </div>
      </form>
      <div class="tabs mt">
        <button class="tab sel" data-action="filter-content" data-type="">الكل</button>
        ${Object.entries(CONTENT_TYPES).map(([k, v]) => `<button class="tab" data-action="filter-content" data-type="${k}">${v}</button>`).join('')}
      </div>
      <div class="grid">${content.length ? content.map(contentCard).join('') : empty('لا محتوى منشور بعد — أضف دروساً مجانية وألعاباً وملازم وكتباً من النموذج بالأعلى.')}</div>
    </section>

    <section class="adm-sec" id="adm-trials"><h2>🎓 طلبات الحصص التجريبية (${num(trials.length)})</h2>
      <div class="grid">${trials.length ? trials.map((t) => `<div class="card">
        <b>${esc(t.studentName || 'طالب')}</b> <span class="badge">${esc({pending:'جديد',contacted:'تم التواصل',approved:'مؤكد',rejected:'مرفوض',completed:'تمت الحصة',cancelled:'ملغي'}[t.status] || t.status || 'جديد')}</span>
        <p class="muted">ولي الأمر: ${esc(t.parentName || '')} • واتساب: <span dir="ltr">${esc(t.phone || '')}</span><br>
        ${esc(t.subject || '')} • ${esc(t.grade || '')} • ${esc(t.country || '')} (${esc(t.timezone || '')})<br>
        ${t.teacherName ? 'المعلم المطلوب: ' + esc(t.teacherName) + '<br>' : ''}
        الموعد: ${t.preferredAt ? esc(new Date(t.preferredAt).toLocaleString('ar-EG-u-nu-latn', { timeZone: t.timezone || undefined })) : esc(t.preferredText || '—')}
        ${t.note ? '<br>ملاحظات: ' + esc(t.note) : ''}<br>وصل: ${esc(when(t.createdAt))}</p>
        <label>الحالة<select id="trial-status-${esc(t.id)}">${[['pending','جديد'],['contacted','تم التواصل'],['approved','مؤكد'],['completed','تمت الحصة'],['rejected','مرفوض'],['cancelled','ملغي']].map(([v,l]) => `<option value="${v}" ${(t.status || 'pending') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <div class="row"><button class="btn sm" data-action="save-trial" data-id="${esc(t.id)}">💾 حفظ الحالة</button>
        ${t.phone ? `<a class="btn sm green" target="_blank" rel="noopener" href="https://wa.me/${esc(String(t.phone).replace(/\D/g, ''))}?text=${encodeURIComponent('أهلاً ' + (t.parentName || '') + '، معك إدارة أكاديمية يلا نتعلم بخصوص الحصة التجريبية المجانية لـ' + (t.studentName || 'ابنك') + ' في ' + (t.subject || '') + '.')}">واتساب ولي الأمر</a>` : ''}</div>
      </div>`).join('') : empty('لا طلبات حصص تجريبية بعد — ستظهر هنا فور حجز ولي أمر من صفحة الحصة التجريبية.')}</div>
    </section>

    <section class="adm-sec" id="adm-deletions"><h2>🗑️ طلبات حذف الحساب (${num(deletions.length)})</h2>
      <p class="muted">راجع الطلب وتواصل مع صاحبه للتحقق من هويته قبل التنفيذ. اختيار «تم الحذف» يحذف ملف المستخدم وبروفايله العام من قاعدة البيانات؛ حساب تسجيل الدخول نفسه يُحذف أيضاً من Firebase Console.</p>
      <div class="grid">${deletions.length ? deletions.map((d) => `<div class="card">
        <b>${esc(d.name || 'مستخدم')}</b> <span class="badge">${esc({pending:'بانتظار المراجعة',approved:'مقبول',rejected:'مرفوض',completed:'تم الحذف'}[d.status] || d.status || 'بانتظار المراجعة')}</span>
        <p class="muted">${esc(ROLE_LABELS[d.role] || d.role || '')} • ${esc(d.email || '')} • <span dir="ltr">${esc(d.phone || '')}</span>
        ${d.reason ? '<br>السبب: ' + esc(d.reason) : ''}<br>وصل: ${esc(when(d.createdAt))}</p>
        <label>الحالة<select id="del-status-${esc(d.id)}">${[['pending','بانتظار المراجعة'],['approved','مقبول'],['completed','تم الحذف'],['rejected','مرفوض']].map(([v,l]) => `<option value="${v}" ${(d.status || 'pending') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <div class="row"><button class="btn sm" data-action="save-deletion" data-id="${esc(d.id)}">💾 حفظ الحالة</button>
        ${d.phone ? `<a class="btn sm green" target="_blank" rel="noopener" href="https://wa.me/${esc(String(d.phone).replace(/\D/g, ''))}?text=${encodeURIComponent('أهلاً، معك إدارة أكاديمية يلا نتعلم بخصوص طلب حذف حسابك.')}">واتساب صاحب الطلب</a>` : ''}</div>
      </div>`).join('') : empty('لا طلبات حذف حساب بعد.')}</div>
    </section>

    <section class="adm-sec" id="adm-launch"><h2>🚀 تجهيز الانطلاق ومركز الاختبار</h2><div class="grid">
<div class="card"><h3>قائمة جاهزية الانطلاق (${num(launchDone)} / ${num(launchItems.length)})</h3>
${launchItems.map(([ok, title, detail, target]) => `<p>${ok ? '✅' : '⬜'} <b>${esc(title)}</b><br><span class="muted">${esc(detail)}</span> <a href="javascript:void(0)" data-action="scroll" data-target="${target}">فتح القسم</a></p>`).join('')}
<p class="muted">القائمة من بيانات الموقع الحقيقية فقط — لا أسعار أو معلمين أو آراء مخترعة.</p></div>
<div class="card"><h3>صفحات دول الخليج</h3><p>${[['sa','السعودية'],['qa','قطر'],['ae','الإمارات'],['kw','الكويت'],['om','عُمان'],['bh','البحرين']].map(x=>`<a href="#/country/${x[0]}">${x[1]}</a>`).join(' • ')}</p><p class="muted">روابط الحملات: أضف ?utm_source=facebook&utm_campaign=sa-launch بعد رابط الدولة لقياس التسجيلات.</p></div>
<div class="card"><h3>🧪 مركز اختبار الصفات</h3><p class="muted">قائمة اختبار شاملة طالب/معلم/ولي أمر/وكيل/إدارة قبل الإعلان.</p><a class="btn" href="#/test-center">فتح مركز الاختبار</a></div>
<div class="card"><h3>🔔 الإشعارات والتقارير</h3><p><a href="#/push">إعداد إشعارات الجهاز</a> • <a href="#/parent-reports">تقارير ولي الأمر</a></p><p class="muted">إشعارات المتصفح وتقارير ولي الأمر التلقائية تعمل من الخادم؛ مفاتيح VAPID السرية لا تظهر هنا أبداً.</p></div>
</div></section>
<section class="adm-sec" id="adm-client-errors"><h2>🧯 أخطاء الموقع والخادم (${num(clientErrors.length)})</h2>
      <p class="muted">أخطاء تقنية مختصرة من متصفحات الزوار ومن الخادم، مكررة الرسائل مجمعة بعدّاد، ودون بريد أو هاتف أو رموز دخول. راجعها بعد كل نشر ثم امسحها.</p>
      <div class="row"><button class="btn sm red" data-action="clear-client-errors" ${clientErrors.length ? '' : 'disabled'}>مسح كل الأخطاء</button></div>
      ${clientErrors.length ? clientErrors.map((e) => `<div class="card" style="margin:10px 0"><b>${esc(e.kind || 'error')}</b> <span class="badge">تكرر ${num(e.count || 1)} مرة</span>
        <div dir="ltr" style="text-align:left;word-break:break-word">${esc(e.message || '')}</div>
        <div class="muted" style="font-size:13px">${esc(e.source || '')}${e.line ? ':' + num(e.line) : ''} • ${esc(e.route || '')} • ${esc(e.version || '')} • آخر مرة: ${esc(when(e.lastSeenAt || e.createdAt))}</div></div>`).join('') : empty('لا أخطاء مسجلة حالياً — ممتاز 🎉')}
    </section>

    <section class="adm-sec" id="adm-backup"><h2>💾 النسخة الاحتياطية</h2>
      <div class="card">
        <p>تنزيل نسخة JSON كاملة من مجموعات: المستخدمون، منشورات المجتمع، الباقات، الكوبونات، المحتوى، والبروفايلات العامة.</p>
        <p class="muted">⚠️ الملف يحتوي بيانات شخصية للطلاب والمعلمين — احفظه في مكان آمن ولا تشاركه مع أحد.</p>
        <button class="btn" data-action="backup">⬇️ تنزيل النسخة الاحتياطية JSON</button>
      </div>
    </section>

    <section class="adm-sec" id="adm-services"><h2>🤖 حالة الخدمات الخارجية</h2>
      <div class="grid">
        <div class="card"><h3>🌐 خادم الأكاديمية (Worker)</h3>
          <p>${workerReachable ? '✅ الخادم يستجيب الآن.' : '⚠️ لم يستجب الخادم لطلبات الحالة/الباقات في هذه اللحظة.'}</p>
          <p class="muted" style="font-size:13px" dir="ltr">${esc(WORKER || 'غير متوفر')}</p></div>
        <div class="card"><h3>🤖 المساعد الذكي</h3>
          <p>${aiOn === true
            ? '✅ مفعّل حسب ما أعلنه الخادم.'
            : '⚠️ غير مؤكد التفعيل: لا يظهر للوحة الإدارة مفتاح مزوّد ذكاء اصطناعي مفعّل على الخادم. يحتاج ضبط مفتاح مزوّد في إعدادات الخادم بواسطة صاحب الأكاديمية — لا يُدخل المفتاح هنا أبداً.'}</p></div>
        <div class="card"><h3>💬 واتساب</h3>
          <p>${waOn === true
            ? '✅ الإرسال التلقائي مفعّل حسب ما أعلنه الخادم.'
            : '⚠️ التواصل اليدوي عبر رابط واتساب الأكاديمية متاح من الموقع، أما الإرسال التلقائي (أكواد دخول/تذكيرات) فغير مؤكد التفعيل ويحتاج مزوّد رسائل واتساب يُضبط على الخادم. طلبات الدخول بالواتساب تُحوَّل للإدارة لتأكيد الهوية يدوياً.'}</p></div>
        <div class="card"><h3>💳 الدفع EasyKash</h3>
          <p>${packages.some((p) => p.easykashUrl)
            ? `✅ رابط دفع مضاف في ${num(packages.filter((p) => p.easykashUrl).length)} باقة.`
            : '⚠️ لا رابط EasyKash مضاف في أي باقة بعد — الدفع غير مفعّل حتى تضيف الرابط بنفسك في الباقة من قسم الباقات بالأعلى.'}</p></div>
      </div>
    </section>
  </main>` + foot;

  // ---------- العمليات ----------
  const root = app.querySelector('#adminRoot');
  // معاينة صور الاعتماد المحفوظة كملفات على الخادم
  root.querySelectorAll('img[data-pending-photo]').forEach(async (img) => {
    const fileId = img.dataset.pendingPhoto;
    if (!fileId || img.getAttribute('src')) return;
    try {
      const token = await user.getIdToken();
      const r = await fetch(String(WORKER).replace(/\/$/, '') + '/files/download', { method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileId }) });
      if (r.ok) img.src = URL.createObjectURL(await r.blob());
    } catch { /* المعاينة اختيارية */ }
  });
  const $ = (s) => root.querySelector(s);
  const val = (id) => ($(id)?.value ?? '').trim();
  const refresh = async (message) => {
    lastMessage = message || '';
    const y = window.scrollY;
    await renderAdmin(ctx);
    window.scrollTo(0, y);
  };
  const fail = (e) => { lastMessage = '❌ تعذّر التنفيذ: ' + (e.message || e); ynToast(lastMessage); };

  async function updateUser(uid, patch, roleForWorker) {
    await apiCall('/admin/data', 'POST', {
      action: 'update-user', uid, role: patch.role || roleForWorker, status: patch.status,
    });
    return '';
  }

  async function savePackage(payload, id) {
    await apiCall('/admin/data', 'POST', { action: 'save-package', id: id || '', payload });
    return '✅ حُفظت الباقة بنجاح.';
  }

  const actions = {
    scroll: (el) => document.getElementById(el.dataset.target)?.scrollIntoView({ behavior: 'smooth' }),
    'clear-client-errors': async () => { if (!confirm('مسح كل أخطاء الموقع المسجلة؟')) return; await apiCall('/admin/client-errors', 'POST', { action: 'clear' }); await refresh('🧯 مُسحت أخطاء الموقع المسجلة.'); },
    refresh: () => refresh('🔄 حُدّثت البيانات.'),
    'save-user': async (el) => {
      const uid = el.dataset.id;
      const role = val(`#role-${CSS.escape(uid)}`);
      const status = val(`#status-${CSS.escape(uid)}`);
      if (uid === user.uid && (role !== 'admin' || status !== 'active')
        && !confirm('أنت تغيّر دور/حالة حساب الإدارة الخاص بك — قد تفقد صلاحية الإدارة. متأكد؟')) return;
      const warn = await updateUser(uid, { role, status }, role);
      await refresh(warn || `✅ حُدّث المستخدم: الدور ${ROLE_LABELS[role]} والحالة ${STATUS_LABELS[status]}.`);
    },
    'approve-person': async (el) => {
      const u = users.find((x) => x.id === el.dataset.id);
      const warn = await updateUser(u.id, { status: 'active' }, u.role);
      await refresh(warn || `✅ اعتُمد ${u.name || ''} وفُعّل حسابه ونُشر بروفايله العام.`);
    },
    'reject-person': async (el) => {
      const u = users.find((x) => x.id === el.dataset.id);
      if (!confirm(`رفض طلب ${u.name || ''}؟`)) return;
      const warn = await updateUser(u.id, { status: 'rejected' }, u.role);
      await refresh(warn || 'تم رفض الطلب.');
    },
    'approve-post': async (el) => {
      await apiCall('/admin/data', 'POST', { action: 'moderate-post', collection: el.dataset.col, id: el.dataset.id, decision: 'approve' });
      await refresh('✅ نُشر المنشور في المجتمع.');
    },
    'reject-post': async (el) => {
      await apiCall('/admin/data', 'POST', { action: 'moderate-post', collection: el.dataset.col, id: el.dataset.id, decision: 'reject' });
      await refresh('تم رفض المنشور ولن يظهر في المجتمع.');
    },
    'delete-post': async (el) => {
      if (!confirm('حذف هذا المنشور نهائياً؟')) return;
      await apiCall('/admin/data', 'POST', { action: 'moderate-post', collection: el.dataset.col, id: el.dataset.id, decision: 'delete' });
      await refresh('🗑️ حُذف المنشور.');
    },
    'approve-photo': async (el) => {
      const u = users.find((x) => x.id === el.dataset.id);
      if (u.pendingPhotoFileId) {
        await apiCall('/admin/teacher-photo/decide', 'POST', { teacherId: u.id, decision: 'approve' });
        await refresh(`✅ اعتُمدت صورة ${u.name || ''} وستظهر الآن.`); return;
      }
      await apiCall('/admin/data', 'POST', { action: 'photo-decide', uid: u.id, decision: 'approve' });
      await refresh(`✅ اعتُمدت صورة ${u.name || ''} وستظهر الآن.`);
    },
    'reject-photo': async (el) => {
      const u = users.find((x) => x.id === el.dataset.id);
      if (u.pendingPhotoFileId) {
        await apiCall('/admin/teacher-photo/decide', 'POST', { teacherId: u.id, decision: 'reject' });
        await refresh('تم رفض الصورة ولن تظهر للطلاب.'); return;
      }
      await apiCall('/admin/data', 'POST', { action: 'photo-decide', uid: u.id, decision: 'reject' });
      await refresh('تم رفض الصورة ولن تظهر للطلاب.');
    },
    'approve-bio': async (el) => {
      await apiCall('/admin/bio/decide', 'POST', { userId: el.dataset.id, decision: 'approve' });
      await refresh('✅ اعتُمدت النبذة وستظهر للطلاب الآن.');
    },
    'reject-bio': async (el) => {
      await apiCall('/admin/bio/decide', 'POST', { userId: el.dataset.id, decision: 'reject' });
      await refresh('تم رفض النبذة ولن تظهر للطلاب.');
    },
    'approve-parent-link': async (el) => {
      await apiCall('/admin/data', 'POST', { action: 'parent-link-decide', id: el.dataset.id, decision: 'approve' });
      await refresh('✅ اعتُمد ربط الابن بولي أمره وستصله التقارير التلقائية.');
    },
    'reject-parent-link': async (el) => {
      if (!confirm('رفض طلب ربط هذا الابن بولي الأمر؟')) return;
      await apiCall('/admin/data', 'POST', { action: 'parent-link-decide', id: el.dataset.id, decision: 'reject' });
      await refresh('تم رفض طلب الربط.');
    },
    'edit-package': (el) => {
      const p = packages.find((x) => String(x.id) === el.dataset.id);
      if (!p) return;
      $('#pkg-id').value = p.id || ''; $('#pkg-title').value = p.title || '';
      $('#pkg-price').value = p.price ?? ''; $('#pkg-currency').value = p.currency || 'SAR';
      $('#pkg-sessions').value = p.sessions ?? p.sessionsCount ?? ''; $('#pkg-durationDays').value = p.durationDays ?? '';
      $('#pkg-compareAt').value = p.compareAt ?? p.compareAtPrice ?? '';
      $('#pkg-badge').value = p.badge || ''; $('#pkg-imageUrl').value = p.imageUrl || '';
      $('#pkg-imageFileId').value = p.imageFileId || ''; $('#pkg-imageFile').value = '';
      $('#pkg-easykashUrl').value = p.easykashUrl || ''; $('#pkg-description').value = p.description || '';
      $('#pkg-teacherId').value = p.teacherId || ''; $('#pkg-subject').value = p.subject || ''; $('#pkg-grade').value = p.grade || '';
      $('#pkg-active').checked = p.active !== false;
      $('#adm-package-form-title').textContent = '✏️ تعديل باقة: ' + (p.title || '');
      document.getElementById('adm-packages').scrollIntoView({ behavior: 'smooth' });
    },
    'reset-package': () => {
      root.querySelector('[data-form="package"]').reset(); $('#pkg-id').value = ''; $('#pkg-imageFileId').value = ''; $('#pkg-active').checked = true;
      $('#adm-package-form-title').textContent = '➕ باقة جديدة';
    },
    'toggle-package': async (el) => {
      const p = packages.find((x) => String(x.id) === el.dataset.id);
      if (!p) return;
      const msg = await savePackage({ ...stripMeta(p), active: p.active === false }, p.id);
      await refresh(msg);
    },
    'delete-package': async (el) => {
      const p = packages.find((x) => String(x.id) === el.dataset.id);
      if (!p || !confirm(`حذف باقة «${p.title || ''}» نهائياً؟`)) return;
      await apiCall('/admin/data', 'POST', { action: 'delete-package', id: String(p.id) });
      await refresh('🗑️ حُذفت الباقة.');
    },
    'edit-coupon': (el) => {
      const c = coupons.find((x) => x.id === el.dataset.id);
      if (!c) return;
      $('#cpn-id').value = c.id; $('#cpn-code').value = c.code || '';
      $('#cpn-type').value = c.discountType || c.type || 'percent';
      $('#cpn-value').value = c.discountValue ?? c.value ?? c.amount ?? '';
      $('#cpn-expiresAt').value = String(c.expiresAt || '').slice(0, 10);
      $('#cpn-maxUses').value = c.maxUses ?? c.usageLimit ?? '';
      $('#cpn-description').value = c.description || '';
      $('#cpn-active').checked = c.active !== false;
      $('#adm-coupon-form-title').textContent = '✏️ تعديل كوبون: ' + (c.code || '');
      document.getElementById('adm-coupons').scrollIntoView({ behavior: 'smooth' });
    },
    'reset-coupon': () => {
      root.querySelector('[data-form="coupon"]').reset(); $('#cpn-id').value = ''; $('#cpn-active').checked = true;
      $('#adm-coupon-form-title').textContent = '➕ كوبون جديد';
    },
    'delete-coupon': async (el) => {
      if (!confirm('حذف هذا الكوبون نهائياً؟')) return;
      await apiCall('/admin/data', 'POST', { action: 'delete-coupon', id: el.dataset.id });
      await refresh('🗑️ حُذف الكوبون.');
    },
    'filter-content': (el) => {
      root.querySelectorAll('[data-action="filter-content"]').forEach((b) => b.classList.toggle('sel', b === el));
      root.querySelectorAll('.adm-content').forEach((card) => {
        card.style.display = !el.dataset.type || card.dataset.type === el.dataset.type ? '' : 'none';
      });
    },
    'edit-content': (el) => {
      const it = content.find((x) => x.id === el.dataset.id);
      if (!it) return;
      $('#cnt-id').value = it.id; $('#cnt-type').value = it.type || it.category || 'freeLesson';
      $('#cnt-title').value = it.title || ''; $('#cnt-subject').value = it.subject || '';
      $('#cnt-grade').value = it.grade || ''; $('#cnt-price').value = it.price ?? '';
      $('#cnt-currency').value = it.currency || 'SAR'; $('#cnt-url').value = it.url || it.link || '';
      $('#cnt-imageUrl').value = it.imageUrl || ''; $('#cnt-description').value = it.description || '';
      $('#cnt-teacherName').value = it.teacherName || ''; $('#cnt-scheduleText').value = it.scheduleText || '';
      $('#cnt-startsAt').value = it.startsAt ? String(it.startsAt).slice(0, 16) : ''; $('#cnt-timezone').value = it.timezone || '';
      $('#cnt-active').checked = it.active !== false;
      $('#adm-content-form-title').textContent = '✏️ تعديل: ' + (it.title || '');
      document.getElementById('adm-content').scrollIntoView({ behavior: 'smooth' });
    },
    'reset-content': () => {
      root.querySelector('[data-form="content"]').reset(); $('#cnt-id').value = ''; $('#cnt-active').checked = true;
      $('#adm-content-form-title').textContent = '➕ عنصر محتوى جديد';
    },
    'delete-content': async (el) => {
      if (!confirm('حذف عنصر المحتوى هذا نهائياً؟')) return;
      await apiCall('/admin/data', 'POST', { action: 'delete-content', id: el.dataset.id });
      await refresh('🗑️ حُذف عنصر المحتوى.');
    },
    'delete-user': async (el) => {
      const u = users.find((x) => x.id === el.dataset.id);
      if (!u) return;
      if (u.id === user.uid) throw new Error('لا يمكنك حذف حساب الإدارة الخاص بك');
      if (!confirm(`حذف ${ROLE_LABELS[u.role] || ''} «${u.name || u.email || ''}» نهائياً من الأكاديمية؟`)) return;
      await apiCall('/admin/data', 'POST', { action: 'delete-user', uid: u.id });
      await refresh(`🗑️ حُذف ${u.name || ''} من الأكاديمية.`);
    },
    'pin-post': async (el) => {
      await apiCall('/admin/data', 'POST', { action: 'moderate-post', collection: el.dataset.col, id: el.dataset.id, decision: 'pin' });
      await refresh(el.dataset.pinned ? 'أُلغي تثبيت المنشور.' : '📌 ثُبّت المنشور أعلى المجتمع.');
    },
    'save-trial': async (el) => {
      const status = val('#trial-status-' + CSS.escape(el.dataset.id));
      await apiCall('/admin/data', 'POST', { action: 'trial-status', id: el.dataset.id, status });
      await refresh('✅ حُدّثت حالة طلب الحصة التجريبية.');
    },
    'save-deletion': async (el) => {
      const status = val('#del-status-' + CSS.escape(el.dataset.id));
      if (status === 'completed' && !confirm('إتمام حذف هذا الحساب نهائياً من قاعدة البيانات؟ تأكد أنك تحققت من هوية صاحبه أولاً.')) return;
      await apiCall('/admin/data', 'POST', { action: 'deletion-status', id: el.dataset.id, status });
      await refresh(status === 'completed' ? '🗑️ تم حذف الحساب من قاعدة البيانات — احذف حساب الدخول أيضاً من Firebase Console.' : '✅ حُدّثت حالة طلب حذف الحساب.');
    },
    backup: async () => {
      const names = ['users', 'announcements', 'communityPosts', 'packages', 'coupons', 'round3Items', 'publicProfiles'];
      const backup = { academy: 'يلا نتعلم', exportedAt: new Date().toISOString(), exportedBy: user.uid, collections: {}, errors: {} };
      for (const name of names) {
        try { backup.collections[name] = await loadCollection(name); }
        catch (e) { backup.collections[name] = []; backup.errors[name] = e.message || String(e); }
      }
      const json = JSON.stringify(backup, (k, v) => (v?.toDate ? v.toDate().toISOString() : v), 2);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.download = `yalla-netaalam-backup-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      const failedNames = Object.keys(backup.errors);
      lastMessage = failedNames.length
        ? `⬇️ نُزّلت النسخة الاحتياطية — تنبيه: تعذّر تضمين ${failedNames.join('، ')}.`
        : '⬇️ نُزّلت النسخة الاحتياطية كاملة. احفظها في مكان آمن.';
      ynToast(lastMessage);
    },
  };

  function stripMeta(p) {
    const keep = ['title', 'price', 'currency', 'sessions', 'sessionsCount', 'durationDays',
      'compareAt', 'compareAtPrice', 'badge', 'imageUrl', 'imageFileId', 'easykashUrl',
      'description', 'teacherId', 'teacherName', 'subject', 'grade', 'active'];
    return Object.fromEntries(keep.filter((k) => p[k] !== undefined).map((k) => [k, p[k]]));
  }
  async function uploadPackageImage(file) {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
    let blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
    if (blob.size > 900000) blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.6));
    const form = new FormData();
    form.append('file', blob, 'package.jpg'); form.append('purpose', 'package');
    const token = await user.getIdToken();
    const r = await fetch(String(WORKER).replace(/\/$/, '') + '/files/upload',
      { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: form });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.message || d.error || ('HTTP ' + r.status));
    return d.fileId || d.id || d.file?.id || '';
  }

  root.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || !actions[el.dataset.action]) return;
    el.disabled = true;
    try { await actions[el.dataset.action](el); }
    catch (err) { fail(err); el.disabled = false; }
  });

  root.addEventListener('input', (e) => {
    if (e.target.id !== 'adm-user-search') return;
    const q = e.target.value.trim().toLowerCase();
    root.querySelectorAll('.adm-user').forEach((card) => {
      card.style.display = !q || card.dataset.search.includes(q) ? '' : 'none';
    });
  });

  root.addEventListener('submit', async (e) => {
    e.preventDefault();
    const kind = e.target.dataset.form;
    try {
      if (kind === 'package') {
        const compareAt = val('#pkg-compareAt') === '' ? null : Number(val('#pkg-compareAt'));
        let imageFileId = val('#pkg-imageFileId');
        const imageFile = $('#pkg-imageFile')?.files?.[0];
        if (imageFile) imageFileId = await uploadPackageImage(imageFile);
        const payload = {
          title: val('#pkg-title'),
          price: Number(val('#pkg-price')),
          currency: val('#pkg-currency') || 'SAR',
          sessions: val('#pkg-sessions') === '' ? null : Number(val('#pkg-sessions')),
          durationDays: val('#pkg-durationDays') === '' ? null : Number(val('#pkg-durationDays')),
          imageUrl: val('#pkg-imageUrl'), imageFileId: imageFileId || null,
          compareAt,
          compareAtPrice: compareAt, // توافق مع صفحة الأسعار الحالية في app.js
          badge: val('#pkg-badge'),
          easykashUrl: val('#pkg-easykashUrl'), // فارغ مسموح حتى يجهّزه صاحب الأكاديمية
          description: val('#pkg-description'),
          teacherId: val('#pkg-teacherId') || null,
          teacherName: (users.find((u) => u.id === val('#pkg-teacherId'))?.name) || '',
          subject: val('#pkg-subject'), grade: val('#pkg-grade'),
          sessionsCount: val('#pkg-sessions') === '' ? null : Number(val('#pkg-sessions')),
          active: $('#pkg-active').checked,
        };
        if (!payload.title || !Number.isFinite(payload.price) || payload.price < 0) throw new Error('عنوان الباقة وسعر صحيح صفر أو أكبر مطلوبان');
        if (payload.sessions !== null && (!Number.isInteger(payload.sessions) || payload.sessions < 1)) throw new Error('عدد الحصص رقم صحيح أكبر من صفر أو فارغ');
        if (payload.durationDays !== null && (!Number.isInteger(payload.durationDays) || payload.durationDays < 1)) throw new Error('مدة الباقة بالأيام رقم صحيح أكبر من صفر أو فارغة');
        if (compareAt !== null && (!Number.isFinite(compareAt) || compareAt <= payload.price)) throw new Error('السعر قبل الخصم يجب أن يكون أكبر من سعر الباقة أو فارغاً');
        if (payload.easykashUrl && !/^https:\/\/[^\s]+$/i.test(payload.easykashUrl)) throw new Error('رابط EasyKash يجب أن يبدأ بـ https أو يبقى فارغاً حتى تجهّزه');
        if (payload.imageUrl && !/^https:\/\/[^\s]+$/i.test(payload.imageUrl)) throw new Error('رابط صورة الباقة يجب أن يبدأ بـ https أو يبقى فارغاً');
        await refresh(await savePackage(payload, val('#pkg-id')));
      } else if (kind === 'coupon') {
        const id = val('#cpn-id');
        const payload = {
          code: val('#cpn-code').toUpperCase(),
          discountType: val('#cpn-type'), type: val('#cpn-type'),
          discountValue: Number(val('#cpn-value')), value: Number(val('#cpn-value')),
          expiresAt: val('#cpn-expiresAt') || null,
          maxUses: val('#cpn-maxUses') === '' ? null : Number(val('#cpn-maxUses')),
          usageLimit: val('#cpn-maxUses') === '' ? null : Number(val('#cpn-maxUses')),
          description: val('#cpn-description'),
          active: $('#cpn-active').checked,
        };
        if (!payload.code || isNaN(payload.discountValue)) throw new Error('كود الكوبون وقيمة الخصم مطلوبان');
        await apiCall('/admin/data', 'POST', { action: 'save-coupon', id, payload });
        await refresh('✅ حُفظ الكوبون.');
      } else if (kind === 'content') {
        const id = val('#cnt-id');
        const type = val('#cnt-type');
        const payload = {
          type, category: type, kind: type,
          title: val('#cnt-title'),
          subject: val('#cnt-subject'), grade: val('#cnt-grade'),
          price: val('#cnt-price') === '' ? null : Number(val('#cnt-price')),
          currency: val('#cnt-currency') || 'SAR',
          url: val('#cnt-url'), link: val('#cnt-url'),
          imageUrl: val('#cnt-imageUrl'),
          description: val('#cnt-description'),
          teacherName: val('#cnt-teacherName'), country: val('#cnt-country'),
          scheduleText: val('#cnt-scheduleText'),
          startsAt: val('#cnt-startsAt') ? new Date(val('#cnt-startsAt')).toISOString() : null,
          timezone: val('#cnt-timezone'),
          active: $('#cnt-active').checked,
        };
        if (!payload.title) throw new Error('عنوان المحتوى مطلوب');
        await apiCall('/admin/data', 'POST', { action: 'save-content', id, payload });
        await refresh('✅ حُفظ عنصر المحتوى.');
      } else if (kind === 'admin-bio') {
        const bio = val('#adm-bio');
        await apiCall('/admin/data', 'POST', { action: 'admin-bio', bio });
        await refresh('✅ حُفظت نبذة إدارة الأكاديمية.');
      } else if (kind === 'admin-post') {
        const body = val('#post-body');
        if (!body) throw new Error('نص المنشور مطلوب');
        await apiCall('/admin/data', 'POST', { action: 'admin-post', title: val('#post-title'), body, category: val('#post-category'), pinned: $('#post-pinned').checked });
        await refresh('📣 نُشر منشور الإدارة في المجتمع فوراً.');
      } else if (kind === 'site-settings') {
        const features = {};
        for (const k of ['community','teachers','pricing','freeLessons','games','store','assistant','trial','installPopup'])
          features[k] = $('#set-' + k).checked;
        const ga4Id = val('#set-ga4').trim(), metaPixelId = val('#set-pixel').trim();
        if (ga4Id && !/^G-[A-Z0-9]{6,20}$/i.test(ga4Id)) throw new Error('صيغة معرّف GA4 غير صحيحة — يجب أن تبدأ بـ G- ثم أحرف وأرقام، أو اتركها فارغة للتعطيل');
        if (metaPixelId && !/^\d{10,20}$/.test(metaPixelId)) throw new Error('صيغة معرّف Meta Pixel غير صحيحة — أرقام فقط (10 إلى 20 رقماً)، أو اتركها فارغة للتعطيل');
        await apiCall('/admin/data', 'POST', { action: 'site-settings', features, bannerText: val('#set-banner'), whatsapp: val('#set-whatsapp'), academyName: val('#set-name'), ga4Id, metaPixelId, providers:{ai:val('#set-ai-provider'),whatsapp:val('#set-wa-provider'),video:val('#set-video-provider')} });
        await refresh('✅ حُفظت إعدادات الموقع والأيقونات والمزايا.');
      } else if (kind === 'add-user') {
        const name = val('#nu-name'), email = val('#nu-email'), pass = val('#nu-pass'), role = val('#nu-role');
        if (!name || !email || pass.length < 6) throw new Error('الاسم والإيميل وكلمة سر 6 أحرف على الأقل مطلوبة');
        const { initializeApp, deleteApp } = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js');
        const { getAuth, createUserWithEmailAndPassword, signOut } = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js');
        const secondary = initializeApp(ctx.auth.app.options, 'admin-create-' + Date.now());
        try {
          const cred = await createUserWithEmailAndPassword(getAuth(secondary), email, pass);
          await apiCall('/admin/data', 'POST', { action: 'create-user-profile', uid: cred.user.uid,
            name, email, role, phone: val('#nu-phone'), subject: val('#nu-subject'),
            country: val('#nu-country'), grade: val('#nu-grade'), status: val('#nu-status') || 'active' });
          await signOut(getAuth(secondary)).catch(() => {});
          await refresh(`✅ أُنشئ حساب ${ROLE_LABELS[role]} «${name}» — سلّمه الإيميل وكلمة السر المؤقتة.`);
        } finally { await deleteApp(secondary).catch(() => {}); }
      }
    } catch (err) { fail(err); }
  });

  // تغيير صورة بروفايل الإدارة (الشعار) — ضغط ثم رفع عبر Worker ونشر فوري
  const photoInput = root.querySelector('#adm-photo-file');
  photoInput?.addEventListener('change', async () => {
    const file = photoInput.files?.[0];
    if (!file) return;
    try {
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, 640 / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
      canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
      let blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
      if (blob.size > 300000) blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.6));
      const preview = root.querySelector('#adm-photo');
      if (preview) preview.src = URL.createObjectURL(blob);
      const form = new FormData();
      form.append('file', blob, 'admin-photo.jpg'); form.append('purpose', 'profile');
      const token = await user.getIdToken();
      const r = await fetch(String(WORKER).replace(/\/$/, '') + '/files/upload',
        { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: form });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || d.message || ('HTTP ' + r.status));
      const fileId = d.fileId || d.id || d.file?.id || '';
      await apiCall('/admin/data', 'POST', { action: 'admin-photo-meta', fileId, url: d.url || '' });
      await refresh('✅ حُدّثت صورة بروفايل إدارة الأكاديمية ونُشرت فوراً.');
    } catch (err) { fail(new Error('تعذر رفع صورة الإدارة الآن [' + (err.message || err) + ']')); }
  });
}

export default renderAdmin;
