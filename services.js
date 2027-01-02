// services.js — مركز الخدمات والجداول وأدوات المعلم والواجبات والامتحانات والملف الشخصي
// يُستدعى من app.js عبر ctx = {app, header, footer, user, profile, db, WORKER, esc, api}
import {
  collection, doc, getDoc, getDocs, query, where, limit
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { qrSvg } from './qr.js?v=20270102-pendingbanner1';

const ROLE_AR = { student: 'طالب', teacher: 'معلم', parent: 'ولي أمر', agent: 'وكيل تعليمي', admin: 'إدارة' };
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const SUBJECTS = ['الرياضيات', 'اللغة العربية', 'اللغة الإنجليزية', 'العلوم', 'الأحياء', 'الكيمياء', 'الفيزياء', 'الحاسب الآلي', 'القدرات', 'التحصيلي', 'أخرى'];
const COUNTRIES = ['السعودية', 'قطر', 'الإمارات', 'الكويت', 'عُمان', 'البحرين', 'مصر', 'أخرى'];

const STYLE = `<style>
.tabs{flex-wrap:wrap!important;overflow:visible!important}.tab{flex:1 1 42%;padding:10px 8px!important;font-size:15px;text-align:center}@media(min-width:641px){.tab{flex:1 1 auto}}
.svc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px}
.svc-sec{margin:26px 0}.svc-sec>h2{margin:0 0 6px}.svc-card h3{margin:4px 0}
.svc-ic{font-size:36px}.svc-msg{margin:10px 0;font-weight:700}.svc-err{color:#b91c1c}.svc-ok{color:#15803d}
.svc-table{width:100%;border-collapse:collapse}.svc-table td,.svc-table th{padding:9px;border-bottom:1px solid #ffedd5;text-align:right;vertical-align:top}
.svc-week{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px}
.svc-day{background:#fff;border:1px solid #ffedd5;border-radius:18px;padding:12px;min-height:110px}
.svc-day.today{border:3px solid #f97316}.svc-item{background:#fff7ed;border-radius:12px;padding:8px;margin:8px 0}
.svc-flash{cursor:pointer;min-height:130px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:20px;font-weight:800}
.svc-q{margin:14px 0}.svc-q label{display:block;background:#fff7ed;border-radius:14px;padding:10px 14px;margin:8px 0;cursor:pointer}
.svc-q input{width:auto;margin:0 6px}.svc-thumb{max-width:220px;max-height:220px;border-radius:18px;display:block;margin:8px 0}
.svc-tool[hidden]{display:none}.svc-switch{display:flex;gap:10px;align-items:center;font-weight:800}
.svc-switch input{width:auto;transform:scale(1.4)}
body.kids-mode{font-size:20px}body.kids-mode .btn{padding:18px 32px;font-size:20px;border-radius:24px}
body.kids-mode .card{border-radius:32px}body.kids-mode input,body.kids-mode select,body.kids-mode textarea{font-size:19px;padding:18px}
@media(max-width:640px){canvas.board{height:260px}}
</style>`;

/* ---------- أدوات عامة ---------- */
const escOf = ctx => (typeof ctx.esc === 'function' ? ctx.esc : s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
const ROLE_ALIASES = { 'معلم':'teacher','مدرس':'teacher','teacher':'teacher','طالب':'student','student':'student','ولي أمر':'parent','parent':'parent','وكيل تعليمي':'agent','agent':'agent','إدارة':'admin','admin':'admin' };
const roleOf = ctx => ROLE_ALIASES[String(ctx.profile?.role || ctx.profile?.accountType || ctx.profile?.type || '').trim()] || '';
const uidOf = ctx => ctx.user?.uid || '';
const $ = (ctx, sel) => ctx.app.querySelector(sel);
const $$ = (ctx, sel) => [...ctx.app.querySelectorAll(sel)];
const val = (ctx, id) => ($(ctx, '#' + id)?.value ?? '').trim();
function on(ctx, sel, ev, fn) { const el = $(ctx, sel); if (el) el.addEventListener(ev, fn); return el; }
function msg(ctx, id, text, ok = true) { const el = $(ctx, '#' + id); if (el) { el.textContent = text; el.className = 'svc-msg ' + (ok ? 'svc-ok' : 'svc-err'); } }
function toast(ctx, text) {
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = text;
  document.body.appendChild(d); setTimeout(() => d.remove(), 3200);
}
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* تخزين ممتلئ */ } };
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const fmtDate = v => {
  if (!v) return '—';
  const d = v.toDate ? v.toDate() : new Date(v);
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' });
};
const dateOnly = v => {
  if (!v) return '';
  const d = v.toDate ? v.toDate() : new Date(v);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};
function download(name, text, type = 'text/plain;charset=utf-8') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function copyText(ctx, text, okMsg = 'تم النسخ ✓') {
  try { await navigator.clipboard.writeText(text); toast(ctx, okMsg); }
  catch { prompt('انسخ النص التالي:', text); }
}
const options = (list, sel = '') => list.map(x => `<option ${x === sel ? 'selected' : ''}>${x}</option>`).join('');
const subjectSelect = (id, sel = '') => `<select id="${id}">${options(SUBJECTS, sel)}</select>`;

function page(ctx, title, sub, body) {
  const head = typeof ctx.header === 'function' ? ctx.header() : (ctx.header || '');
  const foot = typeof ctx.footer === 'function' ? ctx.footer() : (ctx.footer || '');
  ctx.app.innerHTML = head + STYLE + `<main class="wrap"><h1>${title}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}${body}</main>` + foot;
  window.scrollTo(0, 0);
}
/** حارس الدور: يعرض رسالة عربية ويعيد false عند المنع. الإدارة تمر دائماً. */
function guard(ctx, allowed, title) {
  if (!ctx.user) {
    page(ctx, title, '', `<div class="card"><h3>🔒 سجّل دخولك أولاً</h3>
      <p>هذه الصفحة متاحة لحسابات أكاديمية يلا نتعلم بعد تسجيل الدخول.</p>
      <a class="btn" href="#/login">تسجيل الدخول</a> <a class="btn ghost" href="#/register">إنشاء حساب</a></div>`);
    return false;
  }
  const role = roleOf(ctx);
  if (allowed && role !== 'admin' && !allowed.includes(role)) {
    const names = allowed.map(r => ROLE_AR[r] || r).join(' أو ');
    page(ctx, title, '', `<div class="card"><h3>🚫 هذه الصفحة ليست لحسابك</h3>
      <p>صفحة «${title}» متاحة لحساب: <b>${names}</b>، وحسابك الحالي: <b>${ROLE_AR[role] || 'غير مكتمل البيانات'}</b>.</p>
      ${role ? '' : '<p class="muted">أكمل بيانات ملفك أولاً حتى يظهر نوع حسابك.</p><a class="btn" href="#/profile">استكمال الملف</a>'}
      <p><a class="btn ghost" href="#/dashboard">العودة للوحتي</a></p></div>`);
    return false;
  }
  return true;
}

/* ---------- Firestore ---------- */
const colCache=new Map();
async function fetchCol(ctx, name, { field = '', value = '', max = 100 } = {}) {
  const key=[ctx.user?.uid||'guest',name,field,String(value),max].join('|');const hit=colCache.get(key);
  if(hit&&Date.now()-hit.at<(hit.data.error?5000:20000))return hit.data;
  let data;
  try {
    const ref = field
      ? query(collection(ctx.db, name), where(field, '==', value), limit(max))
      : query(collection(ctx.db, name), limit(max));
    const snap = await getDocs(ref);
    data={ items: snap.docs.map(d => ({ id: d.id, ...d.data() })), error: '' };
  } catch (e) { data={ items: [], error: e?.message || 'تعذر الاتصال بقاعدة البيانات' }; }
  colCache.set(key,{at:Date.now(),data});return data;
}
async function fetchMerged(ctx, names, max = 100) {
  const results=await Promise.all(names.map(name=>fetchCol(ctx,name,{max})));
  const out=[];const seen=new Set();let error='';
  results.forEach((r,i)=>{if(r.error&&!error)error=r.error;for(const it of r.items){const key=(it.title||it.name||it.id)+'|'+(it.url||it.link||'');if(!seen.has(key)){seen.add(key);out.push({...it,_col:names[i]})}}});
  return {items:out,error};
}
async function add(ctx, name, data) {
  const res = await workerCall(ctx, '/data/create', { collection: name, data });
  for(const k of [...colCache.keys()])if(k.includes('|'+name+'|'))colCache.delete(k);
  return { id: res.id };
}
async function ensureReferral(ctx) {
  if (ctx.profile && !ctx.profile.referralCode) {
    try {
      const res = await workerCall(ctx, '/auth/ensure-referral', {});
      if (res.referralCode) ctx.profile = { ...ctx.profile, referralCode: res.referralCode };
    } catch { /* يظهر الكود بعد إنشائه من الخادم */ }
  }
}
const errText = e => 'تعذر الحفظ: ' + (e?.message || e) + ' — تأكد من اتصالك وصلاحيات حسابك، وحاول مرة أخرى.';

/* ---------- استدعاء الـ Worker ---------- */
async function workerCall(ctx, path, body) {
  let res;
  if (typeof ctx.api === 'function') res = await ctx.api(path, body);
  else if (ctx.api && typeof ctx.api.post === 'function') res = await ctx.api.post(path, body);
  else res = await fetch((ctx.WORKER || '') + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (res && typeof res.json === 'function') {
    const data = await res.json().catch(() => ({}));
    if (res.ok === false) throw new Error(data.error || data.message || ('HTTP ' + res.status));
    return data;
  }
  return res || {};
}

/* ---------- ملفات: صورة مضغوطة / صوت ---------- */
function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(file);
  });
}
/** ضغط الصورة قبل حفظها في Firestore حتى لا تتجاوز حد حجم المستند. */
async function imageToDataUrl(file, maxSide = 1000, quality = 0.72) {
  const raw = await fileToDataUrl(file);
  const img = await new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = raw; });
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', quality);
}
const tooBig = dataUrl => dataUrl && dataUrl.length > 850000; // حد مستند Firestore ~1MB

/* ---------- أسئلة تدريبية أصلية (ليست اختباراً رسمياً) ---------- */
const PRACTICE = {
  qudurat: { title: 'محاكاة قدرات — تدريب تجريبي', questions: [
    { q: 'إذا كان ٣س + ٦ = ٢١ فما قيمة س؟', options: ['٣', '٥', '٧', '٩'], answer: 1, explain: '٣س = ١٥ إذن س = ٥.' },
    { q: 'ما العدد التالي في النمط: ٢، ٦، ١٢، ٢٠، …؟', options: ['٢٤', '٢٨', '٣٠', '٣٢'], answer: 2, explain: 'الفروق ٤، ٦، ٨ ثم ١٠ فيكون التالي ٣٠.' },
    { q: 'مرادف كلمة «الوئام»:', options: ['الخصام', 'الاتفاق والمودة', 'الصمت', 'التعب'], answer: 1, explain: 'الوئام يعني الاتفاق والمودة.' },
    { q: 'خصم ٢٥٪ على سلعة سعرها ٤٠٠ ريال، كم تدفع؟', options: ['٣٠٠', '٣٢٥', '٣٥٠', '٣٧٥'], answer: 0, explain: 'الخصم ١٠٠ فيكون المدفوع ٣٠٠.' },
    { q: 'كل الطلاب مجتهدون، وسالم طالب. إذن:', options: ['سالم غير مجتهد', 'سالم مجتهد', 'لا نعلم', 'كل المجتهدين طلاب'], answer: 1, explain: 'استنتاج مباشر من المقدمتين.' }
  ] },
  tahsili: { title: 'محاكاة تحصيلي — تدريب تجريبي', questions: [
    { q: 'أين تتم عملية البناء الضوئي في الخلية النباتية؟', options: ['النواة', 'الميتوكوندريا', 'البلاستيدة الخضراء', 'الريبوسوم'], answer: 2, explain: 'البلاستيدات الخضراء تحتوي الكلوروفيل.' },
    { q: 'الرمز الكيميائي لغاز ثاني أكسيد الكربون:', options: ['CO', 'CO₂', 'O₂', 'H₂O'], answer: 1, explain: 'ذرة كربون وذرتا أكسجين.' },
    { q: 'وحدة قياس القوة في النظام الدولي:', options: ['الجول', 'الواط', 'النيوتن', 'الباسكال'], answer: 2, explain: 'القوة تُقاس بالنيوتن.' },
    { q: 'مشتقة الدالة س² هي:', options: ['س', '٢س', 'س²', '٢'], answer: 1, explain: 'قاعدة القوة: ٢س¹.' },
    { q: 'ما العضية المسؤولة عن إنتاج الطاقة ATP؟', options: ['جهاز جولجي', 'الميتوكوندريا', 'الشبكة الإندوبلازمية', 'الفجوة'], answer: 1, explain: 'الميتوكوندريا محطة طاقة الخلية.' }
  ] }
};
function quizHtml(esc, questions, prefix) {
  return questions.map((q, i) => `<div class="svc-q"><b>${i + 1}. ${esc(q.q || q.question || q.text || '')}</b>
    ${(q.options || q.choices || []).map((o, j) => `<label><input type="radio" name="${prefix}-${i}" value="${j}"> ${esc(o)}</label>`).join('')}
    <p class="muted" id="${prefix}-ex-${i}"></p></div>`).join('');
}
function gradeQuiz(ctx, questions, prefix) {
  let score = 0;
  questions.forEach((q, i) => {
    const picked = ctx.app.querySelector(`input[name="${prefix}-${i}"]:checked`);
    const correct = num(q.answer ?? q.correctIndex ?? q.correct);
    const ok = picked && num(picked.value) === correct;
    if (ok) score++;
    const ex = $(ctx, `#${prefix}-ex-${i}`);
    if (ex) ex.textContent = (ok ? '✓ إجابة صحيحة. ' : `✗ الإجابة الصحيحة: ${(q.options || q.choices || [])[correct] ?? ''}. `) + (q.explain || q.explanation || '');
  });
  return { score, total: questions.length, percent: questions.length ? Math.round(score / questions.length * 100) : 0 };
}
const referralLink = ctx => location.origin + location.pathname + '#/register?ref=' + encodeURIComponent(ctx.profile?.referralCode || '');

/* ============================================================
   ١) مركز الخدمات
============================================================ */
export async function renderServices(ctx) {
  if (!guard(ctx, null, 'مركز الخدمات')) return;
  await ensureReferral(ctx);
  const esc = escOf(ctx), role = roleOf(ctx), uid = uidOf(ctx);
  const kids = lsGet('yalla_kids_mode', false);
  const dnd = lsGet('yalla_dnd', { on: false, from: '22:00', to: '07:00' });
  const voiceOk = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  const cards = [
    ['🖥️', 'الفصل الافتراضي والسبورة', 'سبورة رسم تفاعلية ورابط حصتك المباشرة', 'svc-class'],
    ['🗓️', 'خطة المذاكرة', 'وزّع موضوعاتك على أيامك قبل الامتحان', 'svc-plan'],
    ['📖', 'المكتبة', 'ملازم وروابط ومصادر الأكاديمية', 'svc-library'],
    ['🎯', 'محاكاة القدرات والتحصيلي', 'تدريب تجريبي بأسئلة وتصحيح فوري', 'svc-mock'],
    ['🤝', 'الإحالة والدعوة', 'رابطك وكودك وQR لدعوة طلابك', 'svc-referral'],
    ['📣', 'إعلان ممول', 'اطلب إعلاناً داخل الأكاديمية بموافقة الإدارة', 'svc-ad'],
    ['💰', 'عمولات الوكيل', 'عمولاتك وطلبات السحب', 'svc-agent'],
    ['📅', 'تقويم الامتحانات', 'مواعيد امتحاناتك القادمة', 'svc-calendar'],
    ['🎁', 'الدروس المجانية', 'حصص مجانية مفتوحة للجميع', 'svc-free'],
    ['⭐', 'جودة المعلم', 'قيّم معلمك أو تابع تقييماتك', 'svc-quality'],
    ['👛', 'المحفظة والنقاط', 'رصيدك ونقاطك وحركاتك', 'svc-wallet'],
    ['🧒', 'وضع الأطفال وعدم الإزعاج', 'خطوط كبيرة وأزرار أوضح وهدوء الإشعارات', 'svc-kids']
  ];
  page(ctx, 'مركز خدمات يلا نتعلم 🛠️', `أهلاً ${esc(ctx.profile?.name || '')} — كل خدمات الأكاديمية في مكان واحد (${ROLE_AR[role] || 'حسابك'})`, `
    <div class="row"><input id="svc-search" placeholder="ابحث عن خدمة..." style="flex:1;min-width:200px">
    <button class="btn ghost" id="svc-voice" ${voiceOk ? '' : 'disabled title="غير متاح في هذا المتصفح"'}>🎙️ بحث صوتي${voiceOk ? '' : ' (غير متاح بمتصفحك)'}</button></div>
    <p class="svc-msg" id="svc-search-msg"></p>
    <div class="svc-grid">${cards.map(c => `<a class="card svc-card" href="#/services" data-target="${c[3]}" data-name="${esc(c[1] + ' ' + c[2])}">
      <div class="svc-ic">${c[0]}</div><h3>${c[1]}</h3><p class="muted">${c[2]}</p></a>`).join('')}</div>

    <section class="svc-sec card" id="svc-class"><h2>🖥️ الفصل الافتراضي والسبورة</h2>
      <p class="muted">ارسم واشرح على السبورة مباشرة. رابط الاجتماع المباشر يضعه معلمك أو الإدارة — الصقه هنا لفتحه، ولا يوجد بث فيديو مدمج بعد.</p>
      <div class="row"><input id="svc-meet" placeholder="رابط الحصة المباشرة (Zoom / Meet...)" style="flex:1;min-width:220px" value="${esc(lsGet('yalla_meet_link', ''))}">
      <button class="btn" id="svc-meet-open">دخول الحصة ▶</button></div>
      <div class="row"><label>اللون <input type="color" id="board-color" value="#172554" style="width:60px;padding:2px"></label>
      <label>سمك القلم <input type="range" id="board-size" min="1" max="14" value="3" style="width:120px"></label>
      <button class="btn ghost sm" id="board-eraser">🧽 ممحاة</button>
      <button class="btn ghost sm" id="board-undo">↩️ تراجع</button>
      <button class="btn ghost sm" id="board-clear">مسح الكل</button>
      <button class="btn sm" id="board-save">⬇ حفظ كصورة</button></div>
      <canvas class="board" id="board" width="1000" height="360"></canvas>
      <p class="svc-msg" id="board-msg"></p></section>

    <section class="svc-sec card" id="svc-plan"><h2>🗓️ خطة المذاكرة</h2>
      <div class="svc-grid"><label>المادة ${subjectSelect('plan-subject')}</label>
      <label>تاريخ الامتحان <input type="date" id="plan-date"></label>
      <label>ساعات المذاكرة يومياً <input type="number" id="plan-hours" min="0.5" step="0.5" value="2"></label></div>
      <label>الموضوعات (موضوع في كل سطر)<textarea id="plan-topics" rows="5" placeholder="مثال:&#10;الخلية&#10;الوراثة&#10;الجهاز العصبي"></textarea></label>
      <button class="btn" id="plan-make">إنشاء الخطة</button> <button class="btn ghost" id="plan-save" disabled>حفظ الخطة في حسابي</button>
      <div id="plan-out" class="mt"></div><p class="svc-msg" id="plan-msg"></p></section>

    <section class="svc-sec card" id="svc-library"><h2>📖 مكتبة الأكاديمية</h2>
      <input id="lib-search" placeholder="ابحث في المكتبة..."><div id="lib-list"><p class="muted">جارٍ تحميل المكتبة…</p></div>
      ${(role === 'teacher' || role === 'admin') ? `<h3>إضافة مصدر للمكتبة</h3>
      <div class="svc-grid"><label>العنوان<input id="lib-title"></label><label>الرابط<input id="lib-url" placeholder="https://"></label>
      <label>المادة ${subjectSelect('lib-subject')}</label></div>
      <button class="btn" id="lib-add">نشر في المكتبة</button><p class="svc-msg" id="lib-msg"></p>` : ''}</section>

    <section class="svc-sec card" id="svc-mock"><h2>🎯 محاكاة القدرات والتحصيلي</h2>
      <p class="muted">تدريب تجريبي قصير بأسئلة أصلية وتصحيح فوري — ليس الاختبار الرسمي. امتحانات الأكاديمية المنشورة في <a href="#/exams"><b>صفحة الامتحانات</b></a>.</p>
      <div class="row"><button class="btn" data-mock="qudurat">محاكاة قدرات</button>
      <button class="btn" data-mock="tahsili">محاكاة تحصيلي</button><span class="badge" id="mock-timer"></span></div>
      <div id="mock-out"></div></section>

    <section class="svc-sec card" id="svc-referral"><h2>🤝 الإحالة والدعوة</h2>
      <p>كودك: <b>${esc(ctx.profile?.referralCode || '—')}</b> — من يسجل برابطك ينضم تحت حسابك${role === 'teacher' ? ' في مادتك' : ''}.</p>
      <div class="row"><input id="ref-link" readonly value="${esc(referralLink(ctx))}" style="flex:1;min-width:220px">
      <button class="btn" id="ref-copy">نسخ الرابط</button>
      <a class="btn green" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('انضم لأكاديمية يلا نتعلم من رابطي: ' + referralLink(ctx))}">مشاركة واتساب</a></div>
      ${ctx.profile?.referralCode ? qrSvg(referralLink(ctx), 220) : '<p class="muted">جارٍ تجهيز كود إحالتك… حدّث الصفحة بعد لحظات.</p>'}</section>

    <section class="svc-sec card" id="svc-ad"><h2>📣 طلب إعلان ممول</h2>
      ${(role === 'teacher' || role === 'agent' || role === 'admin') ? `
      <p class="muted">يُعرض إعلانك داخل الأكاديمية بعد موافقة الإدارة وتحديد مدته وسعره معها.</p>
      <label>عنوان الإعلان<input id="ad-title"></label>
      <label>نص الإعلان<textarea id="ad-body" rows="3"></textarea></label>
      <div class="svc-grid"><label>رابط صورة (اختياري)<input id="ad-image" placeholder="https://"></label>
      <label>المدة المطلوبة بالأيام<input id="ad-days" type="number" min="1" value="7"></label></div>
      <button class="btn" id="ad-send">إرسال الطلب للإدارة</button><p class="svc-msg" id="ad-msg"></p>`
      : '<p class="muted">الإعلانات الممولة متاحة للمعلمين والوكلاء التعليميين. تواصل مع الإدارة عبر واتساب لأي إعلان آخر.</p>'}</section>

    <section class="svc-sec card" id="svc-agent"><h2>💰 عمولات الوكيل التعليمي</h2><div id="agent-out">
      ${(role === 'agent' || role === 'admin') ? '<p class="muted">جارٍ تحميل عمولاتك…</p>' : '<p class="muted">هذا القسم للوكلاء التعليميين: تابع عمولاتك من المعلمين والطلاب المحالين واطلب سحبها.</p>'}
      </div></section>

    <section class="svc-sec card" id="svc-calendar"><h2>📅 تقويم الامتحانات</h2><div id="cal-list"><p class="muted">جارٍ التحميل…</p></div>
      ${(role === 'teacher' || role === 'admin') ? `<h3>إضافة موعد امتحان</h3>
      <div class="svc-grid"><label>العنوان<input id="cal-title"></label><label>المادة ${subjectSelect('cal-subject')}</label>
      <label>التاريخ والوقت<input id="cal-date" type="datetime-local"></label></div>
      <button class="btn" id="cal-add">إضافة للتقويم</button><p class="svc-msg" id="cal-msg"></p>` : ''}</section>

    <section class="svc-sec card" id="svc-free"><h2>🎁 الدروس المجانية</h2><div id="free-list"><p class="muted">جارٍ التحميل…</p></div>
      <p><a class="btn ghost" href="#/schedule">كل الجداول والمجموعات ←</a></p></section>

    <section class="svc-sec card" id="svc-quality"><h2>⭐ جودة المعلم</h2><div id="quality-out"></div>
      ${(role === 'student' || role === 'parent') ? `<h3>قيّم معلمك</h3>
      <div class="svc-grid"><label>اسم المعلم<input id="rate-teacher"></label>
      <label>التقييم<select id="rate-stars"><option value="5">★★★★★ ممتاز</option><option value="4">★★★★ جيد جداً</option><option value="3">★★★ جيد</option><option value="2">★★ مقبول</option><option value="1">★ يحتاج تحسين</option></select></label></div>
      <label>تعليقك<textarea id="rate-comment" rows="2"></textarea></label>
      <button class="btn" id="rate-send">إرسال التقييم</button><p class="svc-msg" id="rate-msg"></p>` : ''}</section>

    <section class="svc-sec card" id="svc-wallet"><h2>👛 المحفظة والنقاط</h2>
      <div class="stats"><div class="stat"><b>${esc(ctx.profile?.walletBalance ?? '—')}</b>رصيد المحفظة</div>
      <div class="stat"><b>${esc(ctx.profile?.points ?? '—')}</b>نقاطي ⭐</div>
      <div class="stat"><b>${esc(ctx.profile?.studentCode || ctx.profile?.referralCode || '—')}</b>كودي</div></div>
      <div id="wallet-list" class="mt"><p class="muted">جارٍ تحميل الحركات…</p></div>
      <button class="btn ghost" id="points-redeem">طلب استبدال النقاط</button><p class="svc-msg" id="wallet-msg"></p>
      <p class="muted">الشحن والدفع من <a href="#/pricing"><b>صفحة الباقات</b></a>، ويُفعّل رابط الدفع من الإدارة.</p></section>

    <section class="svc-sec card" id="svc-kids"><h2>🧒 وضع الأطفال وعدم الإزعاج</h2>
      <label class="svc-switch"><input type="checkbox" id="kids-toggle" ${kids ? 'checked' : ''}> وضع الأطفال (خطوط وأزرار أكبر) — يُحفظ على هذا الجهاز</label>
      <label class="svc-switch mt"><input type="checkbox" id="dnd-toggle" ${dnd.on ? 'checked' : ''}> عدم الإزعاج (كتم تنبيهات الأكاديمية على هذا الجهاز)</label>
      <div class="svc-grid"><label>من<input type="time" id="dnd-from" value="${esc(dnd.from)}"></label>
      <label>إلى<input type="time" id="dnd-to" value="${esc(dnd.to)}"></label></div>
      <p class="svc-msg" id="kids-msg"></p></section>`);

  const libPromise=fetchMerged(ctx,['libraryItems','library','resources','storeItems']);
  const commissionsPromise=(role==='agent'||role==='admin')?fetchCol(ctx,'commissions',{field:'agentId',value:uid}):Promise.resolve({items:[],error:''});
  const calPromise=fetchMerged(ctx,['examCalendar','examEvents']);
  const lessonsPromise=fetchCol(ctx,'lessons',{max:100});
  const ratingsPromise=(role==='teacher'||role==='admin')?fetchCol(ctx,'teacherRatings',{max:200}):Promise.resolve({items:[],error:''});
  const walletPromise=fetchCol(ctx,'walletTransactions',{field:'uid',value:uid});
  /* بحث + بحث صوتي + تنقل داخلي */
  const filterCards = q => $$ (ctx, '.svc-card').forEach(c => c.style.display = c.dataset.name.includes(q) ? '' : 'none');
  on(ctx, '#svc-search', 'input', e => filterCards(e.target.value.trim()));
  $$ (ctx, '.svc-card').forEach(c => c.addEventListener('click', e => {
    e.preventDefault(); $(ctx, '#' + c.dataset.target)?.scrollIntoView({ behavior: 'smooth' });
  }));
  on(ctx, '#svc-voice', 'click', () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { msg(ctx, 'svc-search-msg', 'البحث الصوتي غير متاح في هذا المتصفح — اكتب بحثك نصاً.', false); return; }
    const rec = new SR(); rec.lang = 'ar-SA'; rec.interimResults = false;
    msg(ctx, 'svc-search-msg', '🎙️ أستمع إليك… قل اسم الخدمة');
    rec.onresult = e => {
      const text = e.results[0][0].transcript;
      $(ctx, '#svc-search').value = text; filterCards(text.trim());
      msg(ctx, 'svc-search-msg', 'سمعتك تقول: «' + text + '»');
    };
    rec.onerror = () => msg(ctx, 'svc-search-msg', 'تعذر سماعك — تأكد من إذن الميكروفون وحاول مرة أخرى.', false);
    rec.start();
  });

  /* السبورة */
  initBoard(ctx);
  on(ctx, '#svc-meet-open', 'click', () => {
    const link = val(ctx, 'svc-meet');
    if (!/^https?:\/\//.test(link)) { toast(ctx, 'الصق رابط حصة صحيحاً يبدأ بـ https'); return; }
    lsSet('yalla_meet_link', link); window.open(link, '_blank', 'noopener');
  });

  /* خطة المذاكرة */
  let planRows = [];
  on(ctx, '#plan-make', 'click', () => {
    const topics = val(ctx, 'plan-topics').split('\n').map(s => s.trim()).filter(Boolean);
    const dateVal = val(ctx, 'plan-date'), hours = Math.max(0.5, num(val(ctx, 'plan-hours')) || 2);
    if (!topics.length) { msg(ctx, 'plan-msg', 'اكتب موضوعاً واحداً على الأقل (موضوع في كل سطر).', false); return; }
    const exam = dateVal ? new Date(dateVal + 'T23:59:59') : null;
    const daysLeft = exam ? Math.max(1, Math.ceil((exam - new Date()) / 86400000)) : topics.length;
    const perDay = Math.max(1, Math.ceil(topics.length / daysLeft));
    planRows = [];
    for (let d = 0; d < daysLeft && d * perDay < topics.length; d++) {
      const day = new Date(); day.setDate(day.getDate() + d);
      planRows.push({ date: day.toISOString().slice(0, 10), topics: topics.slice(d * perDay, (d + 1) * perDay), hours });
    }
    $(ctx, '#plan-out').innerHTML = `<table class="svc-table"><tr><th>اليوم</th><th>الموضوعات</th><th>المدة</th></tr>
      ${planRows.map(r => `<tr><td>${esc(r.date)}</td><td>${esc(r.topics.join(' • '))}</td><td>${r.hours} ساعة</td></tr>`).join('')}</table>
      <p class="muted">آخر يوم قبل الامتحان اتركه للمراجعة والحل، وخذ استراحة قصيرة كل ٢٥ دقيقة.</p>`;
    $(ctx, '#plan-save').disabled = false;
    msg(ctx, 'plan-msg', `خطتك جاهزة: ${topics.length} موضوعاً على ${planRows.length} يوم.`);
  });
  on(ctx, '#plan-save', 'click', async () => {
    try {
      await add(ctx, 'studyPlans', { uid, subject: val(ctx, 'plan-subject'), examDate: val(ctx, 'plan-date'), rows: planRows });
      msg(ctx, 'plan-msg', 'حُفظت خطتك في حسابك ✓');
    } catch (e) { msg(ctx, 'plan-msg', errText(e), false); }
  });

  /* المكتبة */
  const lib = await libPromise;
  const favs = new Set(lsGet('yalla_lib_favs', []));
  const renderLib = q => {
    const list = lib.items.filter(i => !q || ((i.title || '') + (i.subject || '')).includes(q));
    $(ctx, '#lib-list').innerHTML = list.length ? `<div class="svc-grid">${list.map(i => `<div class="card">
      <b>${esc(i.title || i.name || 'مصدر')}</b><p class="muted">${esc(i.subject || '')} ${esc(i.type || '')}</p>
      <p>${esc(i.description || '')}</p>
      ${(i.url || i.link) ? `<a class="btn sm" target="_blank" rel="noopener" href="${esc(i.url || i.link)}">فتح المصدر</a>` : '<span class="muted">الرابط يضيفه الناشر</span>'}
      <button class="btn ghost sm" data-fav="${esc(i.id)}">${favs.has(i.id) ? '★ في مفضلتي' : '☆ أضف للمفضلة'}</button></div>`).join('')}</div>`
      : `<p class="muted">لا مصادر منشورة في المكتبة بعد${lib.error ? ' (تعذر التحميل: ' + esc(lib.error) + ')' : ''} — ستظهر هنا فور إضافتها.</p>`;
    $$ (ctx, '[data-fav]').forEach(b => b.addEventListener('click', () => {
      favs.has(b.dataset.fav) ? favs.delete(b.dataset.fav) : favs.add(b.dataset.fav);
      lsSet('yalla_lib_favs', [...favs]); renderLib(val(ctx, 'lib-search'));
    }));
  };
  renderLib('');
  on(ctx, '#lib-search', 'input', e => renderLib(e.target.value.trim()));
  on(ctx, '#lib-add', 'click', async () => {
    if (!val(ctx, 'lib-title')) { msg(ctx, 'lib-msg', 'اكتب عنوان المصدر أولاً.', false); return; }
    try {
      await add(ctx, 'libraryItems', { title: val(ctx, 'lib-title'), url: val(ctx, 'lib-url'), subject: val(ctx, 'lib-subject'), ownerId: uid, ownerName: ctx.profile?.name || '' });
      msg(ctx, 'lib-msg', 'نُشر المصدر في المكتبة ✓ حدّث الصفحة لرؤيته.');
    } catch (e) { msg(ctx, 'lib-msg', errText(e), false); }
  });

  /* محاكاة قدرات / تحصيلي */
  let mockTimer = null;
  $$ (ctx, '[data-mock]').forEach(b => b.addEventListener('click', () => {
    const exam = PRACTICE[b.dataset.mock]; let left = exam.questions.length * 90;
    clearInterval(mockTimer);
    const tick = () => { const el = $(ctx, '#mock-timer'); if (el) el.textContent = '⏱️ ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'); };
    tick(); mockTimer = setInterval(() => { left = Math.max(0, left - 1); tick(); if (!left) clearInterval(mockTimer); }, 1000);
    $(ctx, '#mock-out').innerHTML = `<h3>${exam.title}</h3>${quizHtml(esc, exam.questions, 'mock')}
      <button class="btn" id="mock-grade">تصحيح المحاكاة</button><p class="svc-msg" id="mock-msg"></p>`;
    on(ctx, '#mock-grade', 'click', async () => {
      clearInterval(mockTimer);
      const r = gradeQuiz(ctx, exam.questions, 'mock');
      msg(ctx, 'mock-msg', `نتيجتك التدريبية: ${r.score} من ${r.total} (${r.percent}٪) — راجع الشرح أسفل كل سؤال.`);
      try { await add(ctx, 'examAttempts', { uid, examTitle: exam.title, kind: 'practice', score: r.score, total: r.total, percent: r.percent }); } catch { /* النتيجة ظاهرة حتى لو تعذر الحفظ */ }
    });
  }));

  /* إحالة + إعلان ممول */
  on(ctx, '#ref-copy', 'click', () => copyText(ctx, referralLink(ctx), 'نُسخ رابط الدعوة ✓'));
  on(ctx, '#ad-send', 'click', async () => {
    if (!val(ctx, 'ad-title') || !val(ctx, 'ad-body')) { msg(ctx, 'ad-msg', 'اكتب عنوان الإعلان ونصه أولاً.', false); return; }
    try {
      await add(ctx, 'adRequests', { uid, name: ctx.profile?.name || '', role, title: val(ctx, 'ad-title'), body: val(ctx, 'ad-body'), imageUrl: val(ctx, 'ad-image'), days: num(val(ctx, 'ad-days')) || 7, status: 'pending' });
      msg(ctx, 'ad-msg', 'أُرسل طلب إعلانك للإدارة، وسيظهر بعد الموافقة ✓');
    } catch (e) { msg(ctx, 'ad-msg', errText(e), false); }
  });

  /* عمولات الوكيل */
  if (role === 'agent' || role === 'admin') {
    const r = await commissionsPromise;
    const total = r.items.reduce((s, c) => s + num(c.amount), 0);
    const paid = r.items.filter(c => c.status === 'paid').reduce((s, c) => s + num(c.amount), 0);
    $(ctx, '#agent-out').innerHTML = `
      <div class="stats"><div class="stat"><b>${total}</b>إجمالي العمولات</div>
      <div class="stat"><b>${paid}</b>تم صرفها</div><div class="stat"><b>${total - paid}</b>المستحق الآن</div></div>
      ${r.items.length ? `<table class="svc-table mt"><tr><th>المصدر</th><th>المبلغ</th><th>الحالة</th><th>التاريخ</th></tr>
        ${r.items.map(c => `<tr><td>${esc(c.sourceName || c.source || 'إحالة')}</td><td>${esc(c.amount)}</td><td>${esc(c.status || 'pending')}</td><td>${esc(fmtDate(c.createdAt))}</td></tr>`).join('')}</table>`
        : `<p class="muted">لا عمولات مسجلة بعد${r.error ? ' (تعذر التحميل)' : ''} — شارك رابط إحالتك من قسم الإحالة أعلاه.</p>`}
      <button class="btn mt" id="agent-withdraw" ${total - paid > 0 ? '' : 'disabled'}>طلب سحب المستحق</button>
      <p class="svc-msg" id="agent-msg"></p>`;
    on(ctx, '#agent-withdraw', 'click', async () => {
      try {
        await add(ctx, 'payoutRequests', { uid, role, amount: total - paid, status: 'pending' });
        msg(ctx, 'agent-msg', 'أُرسل طلب السحب للإدارة ✓');
      } catch (e) { msg(ctx, 'agent-msg', errText(e), false); }
    });
  }

  /* تقويم الامتحانات + دروس مجانية */
  const cal = await calPromise;
  const upcoming = cal.items.filter(i => !i.date || new Date(dateOnly(i.date) || i.date) >= new Date(new Date().toDateString()))
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  $(ctx, '#cal-list').innerHTML = upcoming.length
    ? `<table class="svc-table"><tr><th>الامتحان</th><th>المادة</th><th>الموعد</th></tr>
       ${upcoming.map(i => `<tr><td><b>${esc(i.title || 'امتحان')}</b></td><td>${esc(i.subject || '')}</td><td>${esc(fmtDate(i.date))}</td></tr>`).join('')}</table>`
    : '<p class="muted">لا مواعيد امتحانات قادمة في التقويم بعد.</p>';
  on(ctx, '#cal-add', 'click', async () => {
    if (!val(ctx, 'cal-title') || !val(ctx, 'cal-date')) { msg(ctx, 'cal-msg', 'اكتب عنوان الامتحان وموعدده.', false); return; }
    try {
      await add(ctx, 'examCalendar', { title: val(ctx, 'cal-title'), subject: val(ctx, 'cal-subject'), date: val(ctx, 'cal-date'), ownerId: uid });
      msg(ctx, 'cal-msg', 'أُضيف الموعد للتقويم ✓ حدّث الصفحة لرؤيته.');
    } catch (e) { msg(ctx, 'cal-msg', errText(e), false); }
  });

  const lessons = await lessonsPromise;
  const free = lessons.items.filter(l => l.type === 'free' || l.free === true || l.isFree === true);
  $(ctx, '#free-list').innerHTML = free.length
    ? `<div class="svc-grid">${free.map(l => `<div class="card"><b>${esc(l.title || 'حصة مجانية')}</b>
       <p class="muted">${esc(l.subject || '')} • ${esc(l.teacherName || '')}</p>
       <p>${esc(l.date || '')} ${esc(l.time || '')}</p>
       ${l.meetingUrl ? `<a class="btn sm green" target="_blank" rel="noopener" href="${esc(l.meetingUrl)}">دخول الحصة</a>` : '<a class="btn sm" href="#/schedule">التفاصيل والحجز</a>'}</div>`).join('')}</div>`
    : '<p class="muted">لا دروس مجانية منشورة حالياً — تابع صفحة الجداول، فالمعلمون ينشرون حصصاً مجانية باستمرار.</p>';

  /* جودة المعلم */
  let ratings = { items: [], error: '' };
  if (role === 'teacher' || role === 'admin') {
    const all = await ratingsPromise;
    ratings = { error: all.error, items: role === 'admin' ? all.items
      : all.items.filter(r => r.teacherId === uid || (ctx.profile?.name && r.teacherName === ctx.profile.name)) };
  }
  if (role === 'teacher' || role === 'admin') {
    const avg = ratings.items.length ? (ratings.items.reduce((s, r) => s + num(r.stars), 0) / ratings.items.length).toFixed(1) : '—';
    $(ctx, '#quality-out').innerHTML = `<p>متوسط تقييمك: <b>⭐ ${avg}</b> من ${ratings.items.length} تقييماً${ratings.error ? ' (تعذر تحميل التقييمات)' : ''}</p>
      ${ratings.items.slice(0, 10).map(r => `<div class="svc-item">${'★'.repeat(num(r.stars))} ${esc(r.comment || '')} <span class="muted">— ${esc(r.fromName || 'طالب')}</span></div>`).join('')}`;
  } else {
    $(ctx, '#quality-out').innerHTML = '<p class="muted">تقييمك يساعد الإدارة على متابعة جودة الحصص، ويصلها قبل عرضه على المعلم.</p>';
  }
  on(ctx, '#rate-send', 'click', async () => {
    if (!val(ctx, 'rate-teacher')) { msg(ctx, 'rate-msg', 'اكتب اسم المعلم أولاً.', false); return; }
    try {
      await add(ctx, 'teacherRatings', { fromId: uid, fromName: ctx.profile?.name || '', teacherName: val(ctx, 'rate-teacher'), stars: num(val(ctx, 'rate-stars')), comment: val(ctx, 'rate-comment'), status: 'pending' });
      msg(ctx, 'rate-msg', 'شكراً! أُرسل تقييمك للإدارة ✓');
    } catch (e) { msg(ctx, 'rate-msg', errText(e), false); }
  });

  /* المحفظة */
  const wallet = await walletPromise;
  $(ctx, '#wallet-list').innerHTML = wallet.items.length
    ? `<table class="svc-table"><tr><th>البيان</th><th>المبلغ</th><th>التاريخ</th></tr>
       ${wallet.items.map(t => `<tr><td>${esc(t.label || t.description || 'حركة')}</td><td>${esc(t.amount)}</td><td>${esc(fmtDate(t.createdAt))}</td></tr>`).join('')}</table>`
    : '<p class="muted">لا حركات في محفظتك بعد.</p>';
  on(ctx, '#points-redeem', 'click', async () => {
    if (!num(ctx.profile?.points)) { msg(ctx, 'wallet-msg', 'نقاطك الحالية صفر — اجمع نقاطاً من الحضور والواجبات والامتحانات أولاً.', false); return; }
    try {
      await add(ctx, 'pointsRequests', { uid, points: num(ctx.profile.points), status: 'pending' });
      msg(ctx, 'wallet-msg', 'أُرسل طلب استبدال نقاطك للإدارة ✓');
    } catch (e) { msg(ctx, 'wallet-msg', errText(e), false); }
  });

  /* وضع الأطفال + عدم الإزعاج */
  document.body.classList.toggle('kids-mode', !!kids);
  on(ctx, '#kids-toggle', 'change', e => {
    lsSet('yalla_kids_mode', e.target.checked);
    document.body.classList.toggle('kids-mode', e.target.checked);
    msg(ctx, 'kids-msg', e.target.checked ? 'وضع الأطفال مفعّل على هذا الجهاز 🧒' : 'أُوقف وضع الأطفال.');
  });
  const saveDnd = () => {
    const v = { on: $(ctx, '#dnd-toggle').checked, from: val(ctx, 'dnd-from') || '22:00', to: val(ctx, 'dnd-to') || '07:00' };
    lsSet('yalla_dnd', v);
    msg(ctx, 'kids-msg', v.on ? `عدم الإزعاج مفعّل من ${v.from} إلى ${v.to} على هذا الجهاز 🔕` : 'أُوقف عدم الإزعاج 🔔');
  };
  ['#dnd-toggle', '#dnd-from', '#dnd-to'].forEach(s => on(ctx, s, 'change', saveDnd));
}

function initBoard(ctx) {
  const canvas = $(ctx, '#board'); if (!canvas) return;
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height);
  g.lineCap = g.lineJoin = 'round';
  let drawing = false, erasing = false, last = null; const undoStack = [];
  const pos = e => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * canvas.width / r.width, y: (e.clientY - r.top) * canvas.height / r.height };
  };
  canvas.addEventListener('pointerdown', e => {
    undoStack.push(canvas.toDataURL()); if (undoStack.length > 25) undoStack.shift();
    drawing = true; last = pos(e); canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!drawing) return;
    const p = pos(e);
    g.strokeStyle = erasing ? '#fff' : val(ctx, 'board-color') || '#172554';
    g.lineWidth = (num(val(ctx, 'board-size')) || 3) * (erasing ? 4 : 1);
    g.beginPath(); g.moveTo(last.x, last.y); g.lineTo(p.x, p.y); g.stroke(); last = p;
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => canvas.addEventListener(ev, () => drawing = false));
  on(ctx, '#board-eraser', 'click', e => { erasing = !erasing; e.target.textContent = erasing ? '✏️ قلم' : '🧽 ممحاة'; });
  on(ctx, '#board-clear', 'click', () => { undoStack.push(canvas.toDataURL()); g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height); });
  on(ctx, '#board-undo', 'click', () => {
    const prev = undoStack.pop(); if (!prev) { msg(ctx, 'board-msg', 'لا شيء للتراجع عنه.'); return; }
    const img = new Image(); img.onload = () => { g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height); g.drawImage(img, 0, 0); }; img.src = prev;
  });
  on(ctx, '#board-save', 'click', () => {
    const a = document.createElement('a'); a.href = canvas.toDataURL('image/png'); a.download = 'سبورة-يلا-نتعلم.png'; a.click();
    msg(ctx, 'board-msg', 'حُفظت السبورة كصورة ✓');
  });
}

/* ============================================================
   ٢) الجداول والمجموعات والدروس المجانية
============================================================ */
function dbErrText(err){
  const raw = String((err && err.message) || err || '');
  try { console.error('[yn] فشل تحميل بيانات من قاعدة البيانات:', err); } catch {}
  if (/insufficient permissions|permission[-_ ]denied|PERMISSION_DENIED/i.test(raw))
    return 'مش قادرين نعرض لك الجداول دلوقتي، صلاحية حسابك مش كافية. لو المشكلة استمرت، كلّم إدارة الأكاديمية.';
  if (/network|unavailable|offline|failed to fetch|timeout/i.test(raw))
    return 'مش قادرين نوصل للسيرفر دلوقتي. اتأكد من اتصال الإنترنت وجرّب تحدّث الصفحة.';
  return 'تعذر تحميل الجداول دلوقتي. جرّب تحدّث الصفحة، ولو المشكلة استمرت كلّم إدارة الأكاديمية.';
}
export async function renderSchedule(ctx) {
  if (!guard(ctx, ['student','teacher','parent'], 'الجداول والمجموعات')) return;
  const esc = escOf(ctx), uid = uidOf(ctx);
  let role = roleOf(ctx), canManage = role === 'teacher' || role === 'admin';
  let tab = 'groups', weekOffset = 0, editing = null; // editing = {col, id}
  let groups = [], lessons = [], loadErr = '';
  try {
    const d = await workerCall(ctx, '/schedule/list', {});
    groups = d.groups || []; lessons = d.lessons || [];
    if (d.role) { role = d.role; if (ctx.profile) ctx.profile = { ...ctx.profile, role: d.role, status: d.status || ctx.profile.status }; }
    canManage = d.canManage !== undefined ? !!d.canManage : canManage;
  } catch (e) { loadErr = e; }
  const own = item => role === 'admin' || item.teacherId === uid || item.ownerId === uid;

  page(ctx, 'الجداول والمجموعات 📅', canManage
    ? 'أنشئ مجموعاتك وحصصك المجانية والخاصة، وعدّلها أو احذفها من هنا.'
    : 'تصفح المجموعات والدروس المجانية واطلب الانضمام، وشاهد أسبوعك كاملاً.', `
    ${loadErr ? `<div class="card svc-err">${esc(dbErrText(loadErr))}</div>` : ''}
    <div class="tabs" id="sch-tabs">
      <button class="tab sel" data-tab="groups">المجموعات</button>
      <button class="tab" data-tab="private">البرايفت 1:1</button>
      <button class="tab" data-tab="free">الحصص المجانية 🎁</button>
      <button class="tab" data-tab="week">عرض الأسبوع</button>
    </div>
    <input id="sch-search" placeholder="ابحث باسم المجموعة أو المادة أو المعلم...">
    <div id="sch-list"></div>
    ${canManage ? `<section class="card svc-sec"><h2 id="sch-form-title">➕ إضافة مجموعة أو حصة</h2>
      <div class="svc-grid">
        <label>النوع<select id="sch-kind">
          <option value="group">مجموعة</option><option value="private">حصة برايفت 1:1</option><option value="free">حصة مجانية مفتوحة</option>
        </select></label>
        <label>الاسم / العنوان<input id="sch-title" placeholder="مثال: أحياء صف ١٢ — مجموعة التفوق"></label>
        <label>المادة ${subjectSelect('sch-subject')}</label>
        <label>الصف / المستوى<input id="sch-grade" placeholder="مثال: الصف الثاني عشر"></label>
        <label>يوم الأسبوع (للمجموعات)<select id="sch-day">${DAYS.map((d, i) => `<option value="${i}">${d}</option>`).join('')}</select></label>
        <label>تاريخ الحصة (للبرايفت والمجانية)<input type="date" id="sch-date"></label>
        <label>الوقت<input type="time" id="sch-time" value="17:00"></label>
        <label>المدة بالدقائق<input type="number" id="sch-duration" min="15" step="15" value="60"></label>
        <label>السعة القصوى (للمجموعات)<input type="number" id="sch-capacity" min="1" value="10"></label>
        <label>رابط الحصة المباشرة<input id="sch-meet" placeholder="https://"></label>
      </div>
      <label>وصف قصير<textarea id="sch-desc" rows="2"></textarea></label>
      <button class="btn" id="sch-save">حفظ</button>
      <button class="btn ghost" id="sch-cancel" hidden>إلغاء التعديل</button>
      <p class="svc-msg" id="sch-msg"></p></section>`
    : `<div class="card svc-sec"><b>هل أنت معلم؟</b><p class="muted">إنشاء المجموعات والحصص متاح لحسابات المعلمين المعتمدين. سجّل كمعلم أو تواصل مع الإدارة.</p></div>`}`);

  const cardHtml = (item, col) => {
    const when = col === 'groups'
      ? `${DAYS[num(item.day)] || item.day || ''} • ${esc(item.time || '')}`
      : `${esc(item.date || '')} • ${esc(item.time || '')}`;
    return `<div class="card">
      <b>${esc(item.title || item.name || 'بدون عنوان')}</b>
      <span class="badge">${col === 'groups' ? 'مجموعة' : item.type === 'free' ? 'مجانية 🎁' : 'برايفت 1:1'}</span>
      <p class="muted">${esc(item.subject || '')} ${item.grade ? '• ' + esc(item.grade) : ''} ${item.teacherName ? '• ' + esc(item.teacherName) : ''}</p>
      <p>🕐 ${esc(when)} ${item.duration ? '• ' + esc(item.duration) + ' دقيقة' : ''} ${item.capacity ? '• السعة ' + esc(item.capacity) : ''}</p>
      ${item.description ? `<p>${esc(item.description)}</p>` : ''}
      <div class="row">
        ${item.meetingUrl ? `<a class="btn sm green" target="_blank" rel="noopener" href="${esc(item.meetingUrl)}">دخول الحصة ▶</a>` : ''}
        ${!canManage ? `<button class="btn sm" data-join="${col}:${item.id}">طلب الانضمام</button>` : ''}
        ${canManage && own(item) ? `<button class="btn ghost sm" data-edit="${col}:${item.id}">✏️ تعديل</button>
        <button class="btn red sm" data-del="${col}:${item.id}">حذف</button>` : ''}
      </div></div>`;
  };

  function weekHtml() {
    const start = new Date(); start.setDate(start.getDate() - start.getDay() + weekOffset * 7);
    const today = new Date().toDateString();
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
    return `<div class="row"><button class="btn ghost sm" id="week-prev">→ الأسبوع السابق</button>
      <b>${days[0].toLocaleDateString('ar-EG')} — ${days[6].toLocaleDateString('ar-EG')}</b>
      <button class="btn ghost sm" id="week-next">الأسبوع التالي ←</button></div>
      <div class="svc-week mt">${days.map(d => {
        const iso = d.toISOString().slice(0, 10);
        const dayGroups = groups.filter(g => num(g.day) === d.getDay());
        const dayLessons = lessons.filter(l => (dateOnly(l.date) === iso || l.date === iso) &&
          (l.type === 'free' || canManage || l.studentId === uid || l.uid === uid));
        return `<div class="svc-day ${d.toDateString() === today ? 'today' : ''}"><b>${DAYS[d.getDay()]}</b>
          <div class="muted">${d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })}</div>
          ${dayGroups.map(g => `<div class="svc-item">👥 ${esc(g.title || g.name)}<br><span class="muted">${esc(g.time || '')}</span></div>`).join('')}
          ${dayLessons.map(l => `<div class="svc-item">${l.type === 'free' ? '🎁' : '👤'} ${esc(l.title)}<br><span class="muted">${esc(l.time || '')}</span></div>`).join('')}
          ${!dayGroups.length && !dayLessons.length ? '<p class="muted">لا حصص</p>' : ''}</div>`;
      }).join('')}</div>`;
  }

  function renderList() {
    const q = val(ctx, 'sch-search');
    const match = i => !q || ((i.title || i.name || '') + (i.subject || '') + (i.teacherName || '')).includes(q);
    const box = $(ctx, '#sch-list');
    if (tab === 'week') { box.innerHTML = weekHtml(); bindWeek(); return; }
    const src = tab === 'groups' ? groups.map(i => [i, 'groups'])
      : lessons.filter(l => tab === 'free' ? (l.type === 'free' || l.free || l.isFree)
          : l.type !== 'free' && (canManage || l.studentId === uid || l.uid === uid)).map(i => [i, 'lessons']);
    const list = src.filter(([i]) => match(i));
    box.innerHTML = list.length
      ? `<div class="svc-grid">${list.map(([i, c]) => cardHtml(i, c)).join('')}</div>`
      : `<div class="card">${tab === 'free' ? 'لا حصص مجانية منشورة حالياً.' : tab === 'groups' ? 'لا مجموعات مطابقة حالياً.' : 'لا حصص برايفت مطابقة حالياً.'}
         ${canManage ? ' أنشئ أول واحدة من النموذج أسفل الصفحة.' : ''}</div>`;
    bindActions();
  }
  function bindWeek() {
    on(ctx, '#week-prev', 'click', () => { weekOffset--; renderList(); });
    on(ctx, '#week-next', 'click', () => { weekOffset++; renderList(); });
  }
  function bindActions() {
    $$ (ctx, '[data-join]').forEach(b => b.addEventListener('click', async () => {
      const [col, id] = b.dataset.join.split(':');
      const item = (col === 'groups' ? groups : lessons).find(i => i.id === id) || {};
      b.disabled = true;
      try {
        await add(ctx, 'enrollments', { uid, name: ctx.profile?.name || '', role, targetCol: col, targetId: id, targetTitle: item.title || item.name || '', teacherId: item.teacherId || item.ownerId || '', status: 'pending' });
        b.textContent = 'أُرسل طلب الانضمام ✓';
        toast(ctx, 'أُرسل طلبك، وسيتواصل معك المعلم أو الإدارة للتأكيد');
      } catch (e) { b.disabled = false; toast(ctx, errText(e)); }
    }));
    $$ (ctx, '[data-edit]').forEach(b => b.addEventListener('click', () => {
      const [col, id] = b.dataset.edit.split(':');
      const item = (col === 'groups' ? groups : lessons).find(i => i.id === id); if (!item) return;
      editing = { col, id };
      $(ctx, '#sch-kind').value = col === 'groups' ? 'group' : (item.type === 'free' ? 'free' : 'private');
      $(ctx, '#sch-title').value = item.title || item.name || '';
      $(ctx, '#sch-subject').value = item.subject || SUBJECTS[0];
      $(ctx, '#sch-grade').value = item.grade || '';
      $(ctx, '#sch-day').value = String(num(item.day));
      $(ctx, '#sch-date').value = dateOnly(item.date);
      $(ctx, '#sch-time').value = item.time || '17:00';
      $(ctx, '#sch-duration').value = item.duration || 60;
      $(ctx, '#sch-capacity').value = item.capacity || 10;
      $(ctx, '#sch-meet').value = item.meetingUrl || '';
      $(ctx, '#sch-desc').value = item.description || '';
      $(ctx, '#sch-form-title').textContent = '✏️ تعديل: ' + (item.title || item.name || '');
      $(ctx, '#sch-cancel').hidden = false;
      $(ctx, '#sch-form-title').scrollIntoView({ behavior: 'smooth' });
    }));
    $$ (ctx, '[data-del]').forEach(b => b.addEventListener('click', async () => {
      const [col, id] = b.dataset.del.split(':');
      if (!confirm('حذف هذا العنصر نهائياً من الجدول؟')) return;
      try {
        await workerCall(ctx, '/data/delete', { collection: col, id });
        if (col === 'groups') groups = groups.filter(i => i.id !== id); else lessons = lessons.filter(i => i.id !== id);
        renderList(); toast(ctx, 'حُذف العنصر ✓');
      } catch (e) { toast(ctx, errText(e)); }
    }));
  }

  $$ (ctx, '#sch-tabs .tab').forEach(t => t.addEventListener('click', () => {
    tab = t.dataset.tab;
    $$ (ctx, '#sch-tabs .tab').forEach(x => x.classList.toggle('sel', x === t));
    renderList();
  }));
  on(ctx, '#sch-search', 'input', renderList);
  renderList();

  if (canManage) {
    const resetForm = () => {
      editing = null;
      ['sch-title', 'sch-grade', 'sch-date', 'sch-meet', 'sch-desc'].forEach(id => $(ctx, '#' + id).value = '');
      $(ctx, '#sch-form-title').textContent = '➕ إضافة مجموعة أو حصة';
      $(ctx, '#sch-cancel').hidden = true;
    };
    on(ctx, '#sch-cancel', 'click', resetForm);
    on(ctx, '#sch-save', 'click', async () => {
      const kind = val(ctx, 'sch-kind'), title = val(ctx, 'sch-title');
      if (!title) { msg(ctx, 'sch-msg', 'اكتب اسم المجموعة أو عنوان الحصة أولاً.', false); return; }
      if (kind !== 'group' && !val(ctx, 'sch-date')) { msg(ctx, 'sch-msg', 'اختر تاريخ الحصة.', false); return; }
      const base = {
        title, subject: val(ctx, 'sch-subject'), grade: val(ctx, 'sch-grade'),
        time: val(ctx, 'sch-time'), duration: num(val(ctx, 'sch-duration')) || 60,
        meetingUrl: val(ctx, 'sch-meet'), description: val(ctx, 'sch-desc'),
        teacherId: uid, teacherName: ctx.profile?.name || ''
      };
      const col = kind === 'group' ? 'groups' : 'lessons';
      const data = kind === 'group'
        ? { ...base, name: title, day: num(val(ctx, 'sch-day')), capacity: num(val(ctx, 'sch-capacity')) || 10 }
        : { ...base, type: kind, date: val(ctx, 'sch-date'), free: kind === 'free' };
      try {
        if (editing && editing.col === col) {
          await workerCall(ctx, '/data/update', { collection: col, id: editing.id, data });
          const arr = col === 'groups' ? groups : lessons;
          const idx = arr.findIndex(i => i.id === editing.id);
          if (idx >= 0) arr[idx] = { ...arr[idx], ...data };
          msg(ctx, 'sch-msg', 'حُفظ التعديل ✓');
        } else {
          const ref = await add(ctx, col, data);
          (col === 'groups' ? groups : lessons).push({ id: ref.id, ...data });
          msg(ctx, 'sch-msg', kind === 'free' ? 'نُشرت حصتك المجانية 🎁 شارك رابطها مع طلابك.' : 'أُضيف العنصر لجدولك ✓');
        }
        resetForm(); renderList();
      } catch (e) { msg(ctx, 'sch-msg', errText(e), false); }
    });
  }
}

/* ============================================================
   ٣) أدوات المعلم — ١٢ أداة عاملة
============================================================ */
export async function renderTools(ctx) {
  if (!guard(ctx, ['teacher'], 'أدوات المعلم')) return;
  await ensureReferral(ctx);
  const esc = escOf(ctx), uid = uidOf(ctx);
  const tools = [
    ['exam', '📝', 'مولّد الامتحانات وأوراق العمل', '#dbeafe'],
    ['plan', '🗂️', 'مولّد خطة الحصة السريع', '#ede9fe'],
    ['levels', '🎚️', 'مكيّف المستويات (٣ نسخ)', '#fce7f3'],
    ['parent', '💬', 'تقرير ولي الأمر للواتساب', '#dcfce7'],
    ['quiz', '🃏', 'مولّد الكويزات والبطاقات', '#e0f2fe'],
    ['correct', '✔️', 'مساعد التصحيح والملاحظات', '#ffedd5'],
    ['ai', '🤖', 'مساعد المدرس الشخصي', '#ccfbf1'],
    ['qr', '📣', 'استوديو التسويق وكارت QR', '#fef3c7'],
    ['colors', '🚦', 'لوحة متابعة الطالب (الألوان)', '#dbeafe'],
    ['remind', '⏰', 'منظّم المواعيد والتذكير', '#e0e7ff'],
    ['income', '💵', 'حاسبة الدخل والهدف الشهري', '#fef9c3'],
    ['favs', '📚', 'مكتبتي والمفضلة', '#f5f3ff']
  ];
  page(ctx, 'أدوات المعلم 🛠️', '١٢ أداة عملية داخل الأكاديمية — افتح أي أداة واعمل بها مباشرة.', `
    <section class="banner" style="background:#172554"><h2>السبورة الذكية للشرح المباشر</h2>
      <p>سبورة رسم تفاعلية من مركز الخدمات، ورابط حصتك المباشرة من جدولك.</p>
      <a class="btn ghost" href="#/services">▶ افتح السبورة للشرح الآن</a></section>
    <input id="tool-search" placeholder="ابحث عن أداة...">
    <div class="svc-grid" id="tool-grid">${tools.map(t => `<button class="card svc-card" data-tool-btn="${t[0]}"
      style="background:${t[3]};text-align:right;cursor:pointer;border:0">
      <div class="svc-ic">${t[1]}</div><h3>${t[2]}</h3><span class="btn sm">فتح الأداة ←</span></button>`).join('')}</div>
    <div id="tool-panels" class="mt">

    <section class="card svc-tool" data-tool="exam" hidden><h2>📝 مولّد الامتحانات وأوراق العمل</h2>
      <p class="muted">اكتب كل سؤال في سطر بالصيغة: السؤال | اختيار١ | اختيار٢ | اختيار٣ | اختيار٤ | رقم الإجابة الصحيحة.
      أو اكتب الموضوعات فقط وسيُبنى قالب أسئلة تملؤه. الحفظ ينشر الامتحان في صفحة الامتحانات لطلابك.</p>
      <div class="svc-grid"><label>عنوان الامتحان<input id="ex-title" placeholder="مثال: امتحان الأحياء — الوحدة الرابعة"></label>
      <label>المادة ${subjectSelect('ex-subject')}</label>
      <label>المدة بالدقائق<input id="ex-duration" type="number" min="5" value="30"></label></div>
      <label>الأسئلة<textarea id="ex-lines" rows="7" placeholder="ما عضية إنتاج الطاقة؟ | النواة | الميتوكوندريا | الريبوسوم | الفجوة | 2"></textarea></label>
      <div class="row"><button class="btn" id="ex-make">توليد الامتحان</button>
      <button class="btn ghost" id="ex-download" disabled>⬇ تنزيل ورقة الأسئلة</button>
      <button class="btn ghost" id="ex-key" disabled>⬇ تنزيل مفتاح الإجابة</button>
      <button class="btn green" id="ex-publish" disabled>نشر لطلابي في صفحة الامتحانات</button></div>
      <div id="ex-out" class="mt"></div><p class="svc-msg" id="ex-msg"></p></section>

    <section class="card svc-tool" data-tool="plan" hidden><h2>🗂️ مولّد خطة الحصة السريع</h2>
      <div class="svc-grid"><label>موضوع الحصة<input id="lp-topic"></label>
      <label>المادة ${subjectSelect('lp-subject')}</label>
      <label>الصف<input id="lp-grade"></label>
      <label>مدة الحصة بالدقائق<input id="lp-minutes" type="number" min="20" step="5" value="60"></label></div>
      <label>أهداف التعلم (هدف في كل سطر)<textarea id="lp-goals" rows="3"></textarea></label>
      <div class="row"><button class="btn" id="lp-make">إنشاء الخطة</button>
      <button class="btn ghost" id="lp-copy" disabled>نسخ الخطة</button>
      <button class="btn ghost" id="lp-download" disabled>⬇ تنزيل</button></div>
      <div id="lp-out" class="mt"></div></section>

    <section class="card svc-tool" data-tool="levels" hidden><h2>🎚️ مكيّف المستويات — ٣ نسخ من نصك</h2>
      <p class="muted">أداة قوالب مساعدة: تُبسّط الجمل الطويلة وتضيف أسئلة دعم وتحدٍّ — راجع النسخ وعدّلها قبل إرسالها لطلابك.</p>
      <label>النص الأصلي<textarea id="lv-text" rows="6" placeholder="الصق شرحك أو فقرة الدرس هنا..."></textarea></label>
      <button class="btn" id="lv-make">إنشاء النسخ الثلاث</button><div id="lv-out" class="mt"></div></section>

    <section class="card svc-tool" data-tool="parent" hidden><h2>💬 تقرير ولي الأمر للواتساب</h2>
      <div class="svc-grid"><label>اسم الطالب<input id="pr-student"></label>
      <label>رقم واتساب ولي الأمر (بكود الدولة)<input id="pr-phone" placeholder="9665xxxxxxxx"></label>
      <label>المادة ${subjectSelect('pr-subject')}</label>
      <label>الحضور هذا الشهر<input id="pr-attendance" placeholder="مثال: ٧ من ٨ حصص"></label>
      <label>آخر درجة<input id="pr-grade" placeholder="مثال: ١٨ من ٢٠"></label>
      <label>مستوى التقدم<select id="pr-level"><option>ممتاز ويتقدم بثبات</option><option>جيد ويتحسن</option><option>يحتاج متابعة أكثر</option></select></label></div>
      <label>نقاط القوة<textarea id="pr-strengths" rows="2"></textarea></label>
      <label>ما يحتاج تحسينه وخطة المتابعة<textarea id="pr-improve" rows="2"></textarea></label>
      <div class="row"><button class="btn" id="pr-make">إنشاء التقرير</button>
      <a class="btn green" id="pr-send" target="_blank" rel="noopener" hidden>إرسال عبر واتساب</a>
      <button class="btn ghost" id="pr-copy" hidden>نسخ التقرير</button></div>
      <div id="pr-out" class="mt"></div></section>

    <section class="card svc-tool" data-tool="quiz" hidden><h2>🃏 مولّد الكويزات والبطاقات التعليمية</h2>
      <p class="muted">اكتب كل مصطلح وتعريفه في سطر بالصيغة: المصطلح : التعريف</p>
      <label>المصطلحات<textarea id="qz-lines" rows="6" placeholder="الميتوكوندريا : عضية إنتاج الطاقة&#10;النواة : مركز التحكم في الخلية"></textarea></label>
      <div class="row"><button class="btn" id="qz-cards">إنشاء البطاقات</button>
      <button class="btn ghost" id="qz-quiz">إنشاء كويز اختياري</button></div>
      <div id="qz-out" class="mt"></div></section>

    <section class="card svc-tool" data-tool="correct" hidden><h2>✔️ مساعد التصحيح والملاحظات</h2>
      <p class="muted">يقارن إجابة الطالب بالكلمات المفتاحية في الإجابة النموذجية ويقترح ملاحظة — الدرجة النهائية قرارك أنت.</p>
      <label>إجابة الطالب<textarea id="co-student" rows="4"></textarea></label>
      <label>الإجابة النموذجية أو كلماتها المفتاحية (افصل بفواصل)<textarea id="co-model" rows="3"></textarea></label>
      <div class="svc-grid"><label>الدرجة الكلية<input id="co-total" type="number" min="1" value="10"></label>
      <label>اسم الطالب (للحفظ)<input id="co-name"></label></div>
      <div class="row"><button class="btn" id="co-make">تحليل الإجابة</button>
      <button class="btn ghost" id="co-save" disabled>حفظ التصحيح</button></div>
      <div id="co-out" class="mt"></div><p class="svc-msg" id="co-msg"></p></section>

    <section class="card svc-tool" data-tool="ai" hidden><h2>🤖 مساعد المدرس الشخصي</h2>
      <p class="muted">يتصل بخدمة الذكاء الاصطناعي في الأكاديمية. إن لم تكن مفعّلة بعد من الإدارة ستظهر لك رسالة صريحة — لن نخترع إجابة.</p>
      <label>اطلب ما تريد (شرح، أسئلة، تبسيط، أفكار نشاط...)<textarea id="ai-prompt" rows="4" placeholder="مثال: اشرح الوراثة لطالب صف ١٢ بأمثلة من الحياة اليومية"></textarea></label>
      <button class="btn" id="ai-send">اسأل المساعد</button>
      <div id="ai-out" class="mt"></div><p class="svc-msg" id="ai-msg"></p></section>

    <section class="card svc-tool" data-tool="qr" hidden><h2>📣 استوديو التسويق وكارت QR</h2>
      <label>الرابط الذي يفتحه الكارت<input id="qr-link" value="${esc(referralLink(ctx))}"></label>
      <label>نص الكارت التسويقي<textarea id="qr-text" rows="3">احجز حصتك التجريبية المجانية في أكاديمية يلا نتعلم — جميع المواد والمناهج الخليجية، من الصف الأول حتى الثانوية.</textarea></label>
      <div class="row"><button class="btn" id="qr-make">إنشاء الكارت</button>
      <button class="btn ghost" id="qr-copy">نسخ النص والرابط</button>
      <a class="btn green" id="qr-wa" target="_blank" rel="noopener">مشاركة واتساب</a></div>
      <div id="qr-out" class="mt"></div></section>

    <section class="card svc-tool" data-tool="colors" hidden><h2>🚦 لوحة متابعة الطالب (الألوان)</h2>
      <p class="muted">أخضر = ممتاز، أصفر = يحتاج متابعة، أحمر = يحتاج تدخلاً سريعاً. تُحفظ على جهازك.</p>
      <div class="svc-grid"><label>اسم الطالب<input id="cl-name"></label>
      <label>الحالة<select id="cl-status"><option value="green">🟢 أخضر — ممتاز</option><option value="yellow">🟡 أصفر — متابعة</option><option value="red">🔴 أحمر — تدخل سريع</option></select></label>
      <label>ملاحظة<input id="cl-note"></label></div>
      <button class="btn" id="cl-add">إضافة / تحديث طالب</button>
      <div class="tabs"><button class="tab sel" data-cl-filter="all">الكل</button>
      <button class="tab" data-cl-filter="green">🟢</button><button class="tab" data-cl-filter="yellow">🟡</button>
      <button class="tab" data-cl-filter="red">🔴</button></div>
      <div id="cl-out"></div></section>

    <section class="card svc-tool" data-tool="remind" hidden><h2>⏰ منظّم المواعيد والتذكير</h2>
      <p class="muted">تذكيرات على هذا الجهاز: تصلك إشعاراً من المتصفح إن سمحت، ما دامت الصفحة مفتوحة.</p>
      <div class="svc-grid"><label>التذكير<input id="rm-title" placeholder="مثال: حصة أحياء مجموعة التفوق"></label>
      <label>الموعد<input id="rm-when" type="datetime-local"></label></div>
      <div class="row"><button class="btn" id="rm-add">إضافة تذكير</button>
      <button class="btn ghost" id="rm-permit">السماح بإشعارات المتصفح</button></div>
      <div id="rm-out" class="mt"></div><p class="svc-msg" id="rm-msg"></p></section>

    <section class="card svc-tool" data-tool="income" hidden><h2>💵 حاسبة الدخل والهدف الشهري</h2>
      <div class="svc-grid"><label>عدد الطلاب<input id="in-students" type="number" min="0" value="20"></label>
      <label>سعر الحصة للطالب<input id="in-price" type="number" min="0" value="50"></label>
      <label>حصص الطالب شهرياً<input id="in-sessions" type="number" min="0" value="8"></label>
      <label>نسبة عمولة الأكاديمية ٪<input id="in-commission" type="number" min="0" max="100" value="20"></label>
      <label>هدفك الشهري الصافي<input id="in-goal" type="number" min="0" value="10000"></label></div>
      <button class="btn" id="in-make">احسب دخلي</button><div id="in-out" class="mt"></div></section>

    <section class="card svc-tool" data-tool="favs" hidden><h2>📚 مكتبتي والمفضلة</h2>
      <p class="muted">مصادر مكتبة الأكاديمية ومفضلتك المحفوظة على جهازك.</p>
      <div class="svc-grid"><label>عنوان مصدر خاص بك<input id="fv-title"></label>
      <label>رابطه<input id="fv-url" placeholder="https://"></label></div>
      <button class="btn" id="fv-add">حفظ في مفضلتي</button>
      <div id="fv-out" class="mt"><p class="muted">جارٍ تحميل المكتبة…</p></div></section>
    </div>`);

  /* فتح الأدوات والبحث */
  const openTool = key => {
    $$ (ctx, '.svc-tool').forEach(p => p.hidden = p.dataset.tool !== key);
    $(ctx, `[data-tool="${key}"]`)?.scrollIntoView({ behavior: 'smooth' });
  };
  $$ (ctx, '[data-tool-btn]').forEach(b => b.addEventListener('click', () => openTool(b.dataset.toolBtn)));
  on(ctx, '#tool-search', 'input', e => {
    const q = e.target.value.trim();
    $$ (ctx, '[data-tool-btn]').forEach(b => b.style.display = b.textContent.includes(q) ? '' : 'none');
  });

  /* ١ مولّد الامتحانات */
  let examQuestions = [];
  on(ctx, '#ex-make', 'click', () => {
    const lines = val(ctx, 'ex-lines').split('\n').map(s => s.trim()).filter(Boolean);
    examQuestions = lines.map(line => {
      const parts = line.split('|').map(s => s.trim());
      if (parts.length >= 6) return { q: parts[0], options: parts.slice(1, 5), answer: Math.min(3, Math.max(0, num(parts[5]) - 1)) };
      return { q: 'اشرح أو أجب عن: ' + parts[0], options: ['إجابة أ', 'إجابة ب', 'إجابة ج', 'إجابة د'], answer: 0, template: true };
    });
    if (!examQuestions.length) { msg(ctx, 'ex-msg', 'اكتب سؤالاً واحداً على الأقل.', false); return; }
    const templ = examQuestions.some(q => q.template);
    $(ctx, '#ex-out').innerHTML = `<h3>${esc(val(ctx, 'ex-title') || 'امتحان')} — ${esc(val(ctx, 'ex-subject'))}</h3>
      ${templ ? '<p class="svc-err">بعض الأسطر بلا اختيارات فحُوّلت لقالب — عدّل اختياراتها وإجابتها الصحيحة قبل النشر.</p>' : ''}
      ${examQuestions.map((q, i) => `<div class="svc-q"><b>${i + 1}. ${esc(q.q)}</b><p>${q.options.map((o, j) => `${'أبجد'[j]}) ${esc(o)}`).join(' &nbsp; ')}</p></div>`).join('')}`;
    ['#ex-download', '#ex-key', '#ex-publish'].forEach(s => $(ctx, s).disabled = false);
    msg(ctx, 'ex-msg', `تولّد ${examQuestions.length} سؤالاً ✓`);
  });
  const examText = withKey => `${val(ctx, 'ex-title') || 'امتحان'} — ${val(ctx, 'ex-subject')} — أكاديمية يلا نتعلم\nالمدة: ${val(ctx, 'ex-duration')} دقيقة\n\n` +
    examQuestions.map((q, i) => `${i + 1}. ${q.q}\n` + q.options.map((o, j) => `   ${'أبجد'[j]}) ${o}`).join('\n') +
      (withKey ? `\n   ✓ الإجابة الصحيحة: ${'أبجد'[q.answer]}` : '')).join('\n\n');
  on(ctx, '#ex-download', 'click', () => download('ورقة-الأسئلة.txt', examText(false)));
  on(ctx, '#ex-key', 'click', () => download('مفتاح-الإجابة.txt', examText(true)));
  on(ctx, '#ex-publish', 'click', async () => {
    try {
      await add(ctx, 'exams', {
        title: val(ctx, 'ex-title') || 'امتحان ' + val(ctx, 'ex-subject'), subject: val(ctx, 'ex-subject'),
        duration: num(val(ctx, 'ex-duration')) || 30, questions: examQuestions,
        teacherId: uid, teacherName: ctx.profile?.name || '', status: 'published'
      });
      msg(ctx, 'ex-msg', 'نُشر الامتحان لطلابك في صفحة الامتحانات ✓');
    } catch (e) { msg(ctx, 'ex-msg', errText(e), false); }
  });

  /* ٢ خطة الحصة */
  let lessonPlanText = '';
  on(ctx, '#lp-make', 'click', () => {
    const topic = val(ctx, 'lp-topic') || 'درس اليوم', minutes = Math.max(20, num(val(ctx, 'lp-minutes')) || 60);
    const goals = val(ctx, 'lp-goals').split('\n').map(s => s.trim()).filter(Boolean);
    const seg = (name, pct, what) => [name, Math.max(2, Math.round(minutes * pct)), what];
    const rows = [
      seg('التهيئة والسؤال المشوّق', 0.08, `سؤال من حياة الطالب يربطه بـ«${topic}»`),
      seg('عرض الأهداف', 0.05, goals.length ? goals.join(' • ') : 'يقرأ الطالب أهداف الحصة ويعيد صياغتها'),
      seg('الشرح والتفاعل', 0.42, 'شرح بأمثلة، وأسئلة قصيرة كل ٧ دقائق للتأكد من الفهم'),
      seg('نشاط تطبيقي', 0.25, 'تمرين فردي ثم مناقشة جماعية للإجابات'),
      seg('تقويم ختامي', 0.12, '٣ أسئلة خروج سريعة تقيس تحقق الأهداف'),
      seg('الواجب والتلخيص', 0.08, 'تلخيص الطالب بنفسه + واجب قصير مرتبط بالهدف')
    ];
    lessonPlanText = `خطة حصة: ${topic} — ${val(ctx, 'lp-subject')} ${val(ctx, 'lp-grade')} (${minutes} دقيقة)\n` +
      (goals.length ? 'الأهداف:\n' + goals.map(g => '- ' + g).join('\n') + '\n' : '') +
      rows.map(r => `${r[0]} (${r[1]} دقيقة): ${r[2]}`).join('\n');
    $(ctx, '#lp-out').innerHTML = `<table class="svc-table"><tr><th>المرحلة</th><th>المدة</th><th>ماذا تفعل؟</th></tr>
      ${rows.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]} دقيقة</td><td>${esc(r[2])}</td></tr>`).join('')}</table>`;
    $(ctx, '#lp-copy').disabled = $(ctx, '#lp-download').disabled = false;
  });
  on(ctx, '#lp-copy', 'click', () => copyText(ctx, lessonPlanText, 'نُسخت خطة الحصة ✓'));
  on(ctx, '#lp-download', 'click', () => download('خطة-الحصة.txt', lessonPlanText));

  /* ٣ مكيّف المستويات */
  on(ctx, '#lv-make', 'click', () => {
    const text = val(ctx, 'lv-text');
    if (!text) { $(ctx, '#lv-out').innerHTML = '<p class="svc-err">الصق النص أولاً.</p>'; return; }
    const sentences = text.split(/(?<=[.!؟\n])/).map(s => s.trim()).filter(Boolean);
    const simple = sentences.map(s => s.length > 90 ? s.replace(/،/g, '.\n') : s).join('\n');
    const words = [...new Set(text.split(/\s+/).filter(w => w.length >= 7))].slice(0, 6);
    $(ctx, '#lv-out').innerHTML = `<div class="svc-grid">
      <div class="card" style="background:#dcfce7"><h3>🟢 نسخة الدعم</h3><p style="white-space:pre-line">${esc(simple)}</p>
      <p><b>أسئلة مساعدة:</b> ما الفكرة الرئيسية؟ اذكر مثالاً واحداً من النص.</p></div>
      <div class="card" style="background:#fef9c3"><h3>🟡 النسخة الأساسية</h3><p style="white-space:pre-line">${esc(text)}</p>
      <p><b>كلمات تحتاج شرحاً:</b> ${esc(words.join('، ') || '—')}</p></div>
      <div class="card" style="background:#fee2e2"><h3>🔴 نسخة التحدي</h3><p style="white-space:pre-line">${esc(text)}</p>
      <p><b>تحديات:</b> قارن بين فكرتين في النص، وطبّق الفكرة على موقف جديد من حياتك، واكتب سؤالاً صعباً لزملائك مع إجابته.</p></div></div>
      <p class="muted">راجع النسخ الثلاث وعدّلها بصوتك قبل الإرسال — هذه قوالب مساعدة لا بديل عن حكمك كمعلم.</p>`;
  });

  /* ٤ تقرير ولي الأمر */
  let parentReport = '';
  on(ctx, '#pr-make', 'click', () => {
    const student = val(ctx, 'pr-student');
    if (!student) { $(ctx, '#pr-out').innerHTML = '<p class="svc-err">اكتب اسم الطالب أولاً.</p>'; return; }
    parentReport = `السلام عليكم ورحمة الله 🌹\nتقرير متابعة الطالب/ة: ${student} — مادة ${val(ctx, 'pr-subject')} في أكاديمية يلا نتعلم\n` +
      (val(ctx, 'pr-attendance') ? `📅 الحضور: ${val(ctx, 'pr-attendance')}\n` : '') +
      (val(ctx, 'pr-grade') ? `📝 آخر درجة: ${val(ctx, 'pr-grade')}\n` : '') +
      `📈 مستوى التقدم: ${val(ctx, 'pr-level')}\n` +
      (val(ctx, 'pr-strengths') ? `⭐ نقاط القوة: ${val(ctx, 'pr-strengths')}\n` : '') +
      (val(ctx, 'pr-improve') ? `🎯 خطة التحسين: ${val(ctx, 'pr-improve')}\n` : '') +
      `شكراً لمتابعتكم، ونحن معكم خطوة بخطوة حتى التفوق بإذن الله.\n— ${ctx.profile?.name || 'معلم يلا نتعلم'}`;
    const phone = val(ctx, 'pr-phone').replace(/[^\d]/g, '');
    $(ctx, '#pr-out').innerHTML = `<div class="card" style="background:#dcfce7;white-space:pre-line">${esc(parentReport)}</div>`;
    const send = $(ctx, '#pr-send');
    send.hidden = !phone;
    if (phone) send.href = `https://wa.me/${phone}?text=${encodeURIComponent(parentReport)}`;
    $(ctx, '#pr-copy').hidden = false;
  });
  on(ctx, '#pr-copy', 'click', () => copyText(ctx, parentReport, 'نُسخ التقرير ✓'));

  /* ٥ البطاقات والكويز */
  const parsePairs = () => val(ctx, 'qz-lines').split('\n').map(s => s.trim()).filter(Boolean)
    .map(line => { const i = line.indexOf(':'); return i > 0 ? { term: line.slice(0, i).trim(), def: line.slice(i + 1).trim() } : null; })
    .filter(p => p && p.term && p.def);
  on(ctx, '#qz-cards', 'click', () => {
    const pairs = parsePairs();
    if (!pairs.length) { $(ctx, '#qz-out').innerHTML = '<p class="svc-err">اكتب مصطلحاً وتعريفه بصيغة: المصطلح : التعريف</p>'; return; }
    $(ctx, '#qz-out').innerHTML = `<p class="muted">اضغط أي بطاقة لقلبها 👇</p><div class="svc-grid">
      ${pairs.map(p => `<div class="card svc-flash" data-flip data-front="${esc(p.term)}" data-back="${esc(p.def)}">${esc(p.term)}</div>`).join('')}</div>`;
    $$ (ctx, '[data-flip]').forEach(c => c.addEventListener('click', () => {
      c.textContent = c.textContent === c.dataset.front ? c.dataset.back : c.dataset.front;
    }));
  });
  on(ctx, '#qz-quiz', 'click', () => {
    const pairs = parsePairs();
    if (pairs.length < 2) { $(ctx, '#qz-out').innerHTML = '<p class="svc-err">الكويز يحتاج مصطلحين على الأقل حتى تتولد اختيارات.</p>'; return; }
    const questions = pairs.map((p, i) => {
      const others = pairs.filter((_, j) => j !== i).sort(() => Math.random() - 0.5).slice(0, 3).map(x => x.def);
      const options = [...others, p.def].sort(() => Math.random() - 0.5);
      return { q: `ما تعريف «${p.term}»؟`, options, answer: options.indexOf(p.def) };
    });
    $(ctx, '#qz-out').innerHTML = quizHtml(esc, questions, 'qz') +
      '<button class="btn" id="qz-grade">تصحيح الكويز</button><p class="svc-msg" id="qz-msg"></p>';
    on(ctx, '#qz-grade', 'click', () => {
      const r = gradeQuiz(ctx, questions, 'qz');
      msg(ctx, 'qz-msg', `النتيجة: ${r.score} من ${r.total} (${r.percent}٪)`);
    });
  });

  /* ٦ مساعد التصحيح */
  let correction = null;
  on(ctx, '#co-make', 'click', () => {
    const student = val(ctx, 'co-student'), model = val(ctx, 'co-model');
    if (!student || !model) { $(ctx, '#co-out').innerHTML = '<p class="svc-err">الصق إجابة الطالب والإجابة النموذجية أولاً.</p>'; return; }
    const keys = [...new Set(model.split(/[،,\s]+/).map(w => w.trim()).filter(w => w.length >= 3))];
    const hit = keys.filter(k => student.includes(k)), missed = keys.filter(k => !student.includes(k));
    const ratio = keys.length ? hit.length / keys.length : 0;
    const total = Math.max(1, num(val(ctx, 'co-total')) || 10);
    const suggested = Math.round(ratio * total * 2) / 2;
    const note = ratio >= 0.85 ? 'إجابة ممتازة وشاملة، أحسنت! 🌟'
      : ratio >= 0.6 ? 'إجابة جيدة، أكمل النقاط الناقصة لتصل للكمال.'
      : ratio >= 0.35 ? 'بداية طيبة، راجع الدرس وركّز على النقاط الناقصة ثم أعد المحاولة.'
      : 'تحتاج مراجعة الدرس من جديد — لا بأس، سنعيد الشرح معاً في الحصة القادمة.';
    correction = { studentName: val(ctx, 'co-name'), suggested, total, hit, missed, note };
    $(ctx, '#co-out').innerHTML = `<div class="card">
      <p>تغطية الكلمات المفتاحية: <b>${Math.round(ratio * 100)}٪</b> (${hit.length} من ${keys.length})</p>
      <div class="progress"><i style="width:${Math.round(ratio * 100)}%"></i></div>
      <p class="mt">✅ ذُكر: ${esc(hit.join('، ') || '—')}</p>
      <p>❌ ناقص: ${esc(missed.join('، ') || 'لا شيء — إجابة كاملة')}</p>
      <p>درجة مقترحة: <b>${suggested} من ${total}</b> (عدّلها بحكمك كمعلم)</p>
      <p><b>ملاحظة مقترحة للطالب:</b> ${esc(note)}</p></div>`;
    $(ctx, '#co-save').disabled = false;
  });
  on(ctx, '#co-save', 'click', async () => {
    if (!correction) return;
    try {
      await add(ctx, 'corrections', { teacherId: uid, ...correction, status: 'corrected' });
      msg(ctx, 'co-msg', 'حُفظ التصحيح ✓');
    } catch (e) { msg(ctx, 'co-msg', errText(e), false); }
  });

  /* ٧ المساعد الذكي — صدق كامل عند عدم التفعيل */
  on(ctx, '#ai-send', 'click', async () => {
    const prompt = val(ctx, 'ai-prompt');
    if (!prompt) { msg(ctx, 'ai-msg', 'اكتب طلبك أولاً.', false); return; }
    msg(ctx, 'ai-msg', 'جارٍ سؤال المساعد…');
    $(ctx, '#ai-out').innerHTML = '';
    try {
      const data = await workerCall(ctx, '/ai/help', { prompt, role: 'teacher', uid });
      const answer = data.answer || data.reply || data.text || data.message || '';
      if (!answer) throw new Error('لم يصل رد من خدمة المساعد');
      $(ctx, '#ai-out').innerHTML = `<div class="card" style="white-space:pre-line">${esc(answer)}</div>
        <p class="muted">راجع إجابة المساعد قبل استخدامها مع طلابك.</p>`;
      msg(ctx, 'ai-msg', 'وصل رد المساعد ✓');
    } catch (e) {
      msg(ctx, 'ai-msg', 'المساعد الذكي غير مفعّل بعد من الإدارة أو تعذر الاتصال به (' + (e.message || e) + '). ' +
        'لن نخترع إجابة — استخدم أدوات القوالب في هذه الصفحة حتى يُفعّل بمفتاح مزود.', false);
    }
  });

  /* ٨ كارت QR التسويقي */
  const renderQr = () => {
    const link = val(ctx, 'qr-link') || referralLink(ctx);
    $(ctx, '#qr-out').innerHTML = `<div class="card" style="text-align:center;max-width:420px;margin:auto">
      <img src="assets/logo.png" style="height:64px" alt="شعار أكاديمية يلا نتعلم" loading="eager" decoding="async" width="256" height="335"><h3>أكاديمية يلا نتعلم</h3>
      <p>${esc(val(ctx, 'qr-text'))}</p>
      ${qrSvg(link, 260)}
      <p><b>${esc(ctx.profile?.name || '')}</b></p><p class="muted">${esc(link)}</p></div>`;
    $(ctx, '#qr-wa').href = 'https://wa.me/?text=' + encodeURIComponent(val(ctx, 'qr-text') + '\n' + link);
  };
  on(ctx, '#qr-make', 'click', renderQr); renderQr();
  on(ctx, '#qr-copy', 'click', () => copyText(ctx, val(ctx, 'qr-text') + '\n' + val(ctx, 'qr-link'), 'نُسخ النص والرابط ✓'));

  /* ٩ لوحة الألوان */
  let colorFilter = 'all';
  const renderColors = () => {
    const list = lsGet('yalla_student_colors', []).filter(s => colorFilter === 'all' || s.status === colorFilter);
    const dot = { green: '🟢', yellow: '🟡', red: '🔴' };
    $(ctx, '#cl-out').innerHTML = list.length
      ? `<table class="svc-table"><tr><th>الطالب</th><th>الحالة</th><th>ملاحظة</th><th></th></tr>
         ${list.map(s => `<tr><td><b>${esc(s.name)}</b></td><td>${dot[s.status] || ''}</td><td>${esc(s.note || '')}</td>
         <td><button class="btn ghost sm" data-cl-del="${esc(s.name)}">حذف</button></td></tr>`).join('')}</table>`
      : '<p class="muted">لا طلاب في هذه الحالة بعد.</p>';
    $$ (ctx, '[data-cl-del]').forEach(b => b.addEventListener('click', () => {
      lsSet('yalla_student_colors', lsGet('yalla_student_colors', []).filter(s => s.name !== b.dataset.clDel));
      renderColors();
    }));
  };
  on(ctx, '#cl-add', 'click', () => {
    const name = val(ctx, 'cl-name'); if (!name) { toast(ctx, 'اكتب اسم الطالب أولاً'); return; }
    const list = lsGet('yalla_student_colors', []).filter(s => s.name !== name);
    list.push({ name, status: val(ctx, 'cl-status'), note: val(ctx, 'cl-note') });
    lsSet('yalla_student_colors', list); renderColors(); toast(ctx, 'حُفظت حالة ' + name + ' ✓');
  });
  $$ (ctx, '[data-cl-filter]').forEach(t => t.addEventListener('click', () => {
    colorFilter = t.dataset.clFilter;
    $$ (ctx, '[data-cl-filter]').forEach(x => x.classList.toggle('sel', x === t));
    renderColors();
  }));
  renderColors();

  /* ١٠ التذكيرات */
  const armReminder = r => {
    const ms = new Date(r.when) - new Date();
    if (ms > 0 && ms < 24 * 3600 * 1000) setTimeout(() => {
      toast(ctx, '⏰ تذكير: ' + r.title);
      if (window.Notification && Notification.permission === 'granted') new Notification('أكاديمية يلا نتعلم ⏰', { body: r.title });
    }, ms);
  };
  const renderReminders = () => {
    const list = lsGet('yalla_reminders', []).sort((a, b) => a.when.localeCompare(b.when));
    $(ctx, '#rm-out').innerHTML = list.length
      ? list.map((r, i) => `<div class="svc-item">⏰ <b>${esc(r.title)}</b> — ${esc(fmtDate(r.when))}
          ${new Date(r.when) < new Date() ? '<span class="badge">فات موعده</span>' : ''}
          <button class="btn ghost sm" data-rm-del="${i}">حذف</button></div>`).join('')
      : '<p class="muted">لا تذكيرات بعد.</p>';
    $$ (ctx, '[data-rm-del]').forEach(b => b.addEventListener('click', () => {
      const arr = lsGet('yalla_reminders', []).sort((a, b2) => a.when.localeCompare(b2.when));
      arr.splice(num(b.dataset.rmDel), 1); lsSet('yalla_reminders', arr); renderReminders();
    }));
  };
  lsGet('yalla_reminders', []).forEach(armReminder);
  on(ctx, '#rm-add', 'click', () => {
    const title = val(ctx, 'rm-title'), when = val(ctx, 'rm-when');
    if (!title || !when) { msg(ctx, 'rm-msg', 'اكتب التذكير وموعدده.', false); return; }
    const list = lsGet('yalla_reminders', []); list.push({ title, when });
    lsSet('yalla_reminders', list); armReminder({ title, when }); renderReminders();
    msg(ctx, 'rm-msg', 'أُضيف التذكير ✓ سيصلك ما دامت الصفحة مفتوحة.');
  });
  on(ctx, '#rm-permit', 'click', async () => {
    if (!window.Notification) { msg(ctx, 'rm-msg', 'إشعارات المتصفح غير متاحة هنا.', false); return; }
    const p = await Notification.requestPermission();
    msg(ctx, 'rm-msg', p === 'granted' ? 'الإشعارات مفعّلة ✓' : 'لم تُمنح صلاحية الإشعارات — ستظهر التذكيرات داخل الصفحة فقط.', p === 'granted');
  });
  renderReminders();

  /* ١١ حاسبة الدخل */
  on(ctx, '#in-make', 'click', () => {
    const students = num(val(ctx, 'in-students')), price = num(val(ctx, 'in-price')),
      sessions = num(val(ctx, 'in-sessions')), commission = num(val(ctx, 'in-commission')), goal = num(val(ctx, 'in-goal'));
    const gross = students * price * sessions;
    const net = gross * (1 - commission / 100);
    const perStudent = price * sessions * (1 - commission / 100);
    const needed = perStudent > 0 && goal > net ? Math.ceil((goal - net) / perStudent) : 0;
    $(ctx, '#in-out').innerHTML = `<div class="stats">
      <div class="stat"><b>${gross.toLocaleString('ar-EG')}</b>الإجمالي شهرياً</div>
      <div class="stat"><b>${Math.round(net).toLocaleString('ar-EG')}</b>صافي دخلك بعد العمولة</div>
      <div class="stat"><b>${Math.round(perStudent).toLocaleString('ar-EG')}</b>صافي كل طالب</div></div>
      <p class="mt">${goal ? (net >= goal
        ? `🎉 صافيك يتجاوز هدفك (${goal.toLocaleString('ar-EG')}) — أحسنت!`
        : `للوصول لهدفك ${goal.toLocaleString('ar-EG')} تحتاج نحو <b>${needed} طالباً إضافياً</b> بنفس السعر، أو رفع سعر الحصة.`) : ''}</p>
      <p class="muted">حساب تقديري قبل أي خصومات أخرى — مستحقاتك الفعلية من صفحة الباقات والإدارة.</p>`;
  });

  /* ١٢ المكتبة والمفضلة */
  const lib = await fetchMerged(ctx, ['libraryItems', 'library', 'resources', 'storeItems']);
  const renderFavs = () => {
    const favIds = new Set(lsGet('yalla_lib_favs', []));
    const mine = lsGet('yalla_my_favs', []);
    const favItems = lib.items.filter(i => favIds.has(i.id));
    $(ctx, '#fv-out').innerHTML = `
      <h3>★ مفضلتي</h3>${(favItems.length || mine.length)
        ? `<div class="svc-grid">${favItems.map(i => `<div class="card"><b>${esc(i.title || 'مصدر')}</b>
            <p class="muted">${esc(i.subject || '')}</p>${i.url ? `<a class="btn sm" target="_blank" rel="noopener" href="${esc(i.url)}">فتح</a>` : ''}</div>`).join('')}
           ${mine.map((m, i) => `<div class="card"><b>${esc(m.title)}</b><p><a class="btn sm" target="_blank" rel="noopener" href="${esc(m.url)}">فتح</a>
            <button class="btn ghost sm" data-fv-del="${i}">حذف</button></p></div>`).join('')}</div>`
        : '<p class="muted">مفضلتك فارغة — أضف مصادر من مكتبة الأكاديمية أسفل أو من النموذج أعلاه.</p>'}
      <h3 class="mt">📖 كل مكتبة الأكاديمية</h3>${lib.items.length
        ? `<div class="svc-grid">${lib.items.map(i => `<div class="card"><b>${esc(i.title || i.name || 'مصدر')}</b>
            <p class="muted">${esc(i.subject || '')}</p>
            <div class="row">${i.url ? `<a class="btn sm" target="_blank" rel="noopener" href="${esc(i.url)}">فتح</a>` : ''}
            <button class="btn ghost sm" data-fv-toggle="${esc(i.id)}">${favIds.has(i.id) ? '★ في مفضلتي' : '☆ أضف للمفضلة'}</button></div></div>`).join('')}</div>`
        : '<p class="muted">لا مصادر منشورة في المكتبة بعد.</p>'}`;
    $$ (ctx, '[data-fv-toggle]').forEach(b => b.addEventListener('click', () => {
      const set = new Set(lsGet('yalla_lib_favs', []));
      set.has(b.dataset.fvToggle) ? set.delete(b.dataset.fvToggle) : set.add(b.dataset.fvToggle);
      lsSet('yalla_lib_favs', [...set]); renderFavs();
    }));
    $$ (ctx, '[data-fv-del]').forEach(b => b.addEventListener('click', () => {
      const arr = lsGet('yalla_my_favs', []); arr.splice(num(b.dataset.fvDel), 1);
      lsSet('yalla_my_favs', arr); renderFavs();
    }));
  };
  on(ctx, '#fv-add', 'click', () => {
    if (!val(ctx, 'fv-title') || !val(ctx, 'fv-url')) { toast(ctx, 'اكتب عنوان المصدر ورابطه'); return; }
    const arr = lsGet('yalla_my_favs', []);
    arr.push({ title: val(ctx, 'fv-title'), url: val(ctx, 'fv-url') });
    lsSet('yalla_my_favs', arr); renderFavs(); toast(ctx, 'حُفظ في مفضلتك ✓');
  });
  renderFavs();
}

/* ============================================================
   ٤) الواجبات — تسليم صورة / صوت / نص + تصحيح المعلم
============================================================ */
export async function renderHomework(ctx) {
  if (!guard(ctx, ['student', 'teacher', 'parent'], 'الواجبات')) return;
  const esc = escOf(ctx), role = roleOf(ctx), uid = uidOf(ctx);
  const isTeacher = role === 'teacher' || role === 'admin';
  const assignmentsP = fetchCol(ctx, 'homeworkAssignments', { max: 100 });
  let submissions;
  if (isTeacher) {
    submissions = role === 'admin'
      ? await fetchCol(ctx, 'homeworkSubmissions', { max: 100 })
      : await fetchCol(ctx, 'homeworkSubmissions', { field: 'teacherId', value: uid, max: 100 });
    if (!submissions.items.length && !submissions.error) {
      const all = await fetchCol(ctx, 'homeworkSubmissions', { max: 100 });
      submissions = { items: all.items.filter(s => !s.teacherId), error: all.error };
    }
  } else if (role === 'parent' && ctx.profile?.childId) {
    submissions = await fetchCol(ctx, 'homeworkSubmissions', { field: 'studentId', value: ctx.profile.childId, max: 100 });
  } else {
    submissions = await fetchCol(ctx, 'homeworkSubmissions', { field: 'studentId', value: uid, max: 100 });
  }

  const assignments=await assignmentsP;
  page(ctx, 'الواجبات 📚', isTeacher
    ? 'انشر واجباً لطلابك، وراجع تسليماتهم وصححها بالدرجة والملاحظة.'
    : role === 'parent' ? 'تابع واجبات ابنك وتسليماته ودرجاته.'
    : 'سلّم واجبك نصاً أو صورة أو تسجيلاً صوتياً، وتابع تصحيح معلمك.', `
    ${assignments.items.length ? `<section class="card svc-sec"><h2>واجبات مطلوبة منك</h2>
      <div class="svc-grid">${assignments.items.map(a => `<div class="card"><b>${esc(a.title || 'واجب')}</b>
        <p class="muted">${esc(a.subject || '')} ${a.teacherName ? '• ' + esc(a.teacherName) : ''}</p>
        <p>${esc(a.description || '')}</p>${a.dueDate ? `<p>⏰ آخر موعد: ${esc(fmtDate(a.dueDate))}</p>` : ''}
        ${!isTeacher ? `<button class="btn sm" data-hw-pick="${esc(a.id)}" data-hw-title="${esc(a.title || '')}"
          data-hw-subject="${esc(a.subject || '')}" data-hw-teacher="${esc(a.teacherId || '')}">تسليم هذا الواجب</button>` : ''}</div>`).join('')}</div></section>`
      : '<div class="card">لا واجبات منشورة مطلوبة حالياً — يمكنك تسليم واجب حر من النموذج التالي.</div>'}

    ${isTeacher ? `<section class="card svc-sec"><h2>➕ نشر واجب جديد لطلابي</h2>
      <div class="svc-grid"><label>عنوان الواجب<input id="hwa-title"></label>
      <label>المادة ${subjectSelect('hwa-subject')}</label>
      <label>آخر موعد للتسليم<input type="datetime-local" id="hwa-due"></label></div>
      <label>تعليمات الواجب<textarea id="hwa-desc" rows="3"></textarea></label>
      <button class="btn" id="hwa-send">نشر الواجب</button><p class="svc-msg" id="hwa-msg"></p></section>`
    : `<section class="card svc-sec" id="hw-submit-box"><h2>✍️ تسليم واجب</h2>
      <input type="hidden" id="hw-assignment"><input type="hidden" id="hw-teacher-id">
      <div class="svc-grid"><label>عنوان الواجب<input id="hw-title" placeholder="مثال: واجب الأحياء — درس الخلية"></label>
      <label>المادة ${subjectSelect('hw-subject')}</label>
      <label>اسم المعلم<input id="hw-teacher" placeholder="اسم معلم المادة"></label></div>
      <label>إجابتك نصاً<textarea id="hw-text" rows="5" placeholder="اكتب حلك هنا..."></textarea></label>
      <div class="svc-grid">
        <div><label>📷 صورة الحل من دفترك<input type="file" id="hw-photo" accept="image/*"></label>
        <img class="svc-thumb" id="hw-photo-preview" hidden alt="معاينة صورة الواجب" loading="lazy" decoding="async"></div>
        <div><b>🎙️ تسجيل صوتي</b>
          <div class="row"><button class="btn ghost sm" id="hw-rec">● ابدأ التسجيل</button>
          <button class="btn ghost sm" id="hw-stop" disabled>■ إيقاف</button></div>
          <label>أو ارفع ملفاً صوتياً<input type="file" id="hw-audio-file" accept="audio/*"></label>
          <audio id="hw-audio-preview" controls hidden style="width:100%"></audio>
          <p class="muted">التسجيل القصير (أقل من دقيقة) يُحفظ بأمان مع واجبك.</p></div>
      </div>
      <button class="btn" id="hw-send">تسليم الواجب ✓</button><p class="svc-msg" id="hw-msg"></p></section>`}

    <section class="svc-sec"><h2>${isTeacher ? 'تسليمات الطلاب' : 'تسليماتي ودرجاتي'}</h2>
      <div class="row"><input id="hw-search" placeholder="ابحث في التسليمات..." style="flex:1;min-width:200px">
      <select id="hw-filter" style="width:auto"><option value="all">كل الحالات</option>
      <option value="submitted">بانتظار التصحيح</option><option value="graded">تم تصحيحه</option></select></div>
      <div id="hw-list"></div></section>`);

  const statusAr = s => s === 'graded' ? '✅ تم تصحيحه' : '⏳ بانتظار التصحيح';
  function renderSubs() {
    const q = val(ctx, 'hw-search'), f = val(ctx, 'hw-filter') || 'all';
    const list = submissions.items.filter(s =>
      (f === 'all' || (s.status || 'submitted') === f) &&
      (!q || ((s.title || '') + (s.subject || '') + (s.studentName || '')).includes(q)));
    $(ctx, '#hw-list').innerHTML = list.length ? list.map(s => `<article class="card" style="margin-bottom:12px">
      <b>${esc(s.title || 'واجب')}</b> <span class="badge">${statusAr(s.status)}</span>
      <p class="muted">${esc(s.subject || '')} • ${esc(s.studentName || '')} • ${esc(fmtDate(s.createdAt))}</p>
      ${s.text ? `<p style="white-space:pre-line">${esc(s.text)}</p>` : ''}
      ${s.photoUrl ? `<img class="svc-thumb" src="${esc(s.photoUrl)}" alt="صورة حل الواجب" loading="lazy" decoding="async">` : ''}
      ${s.audioUrl ? `<audio controls src="${esc(s.audioUrl)}" style="width:100%"></audio>` : ''}
      ${s.status === 'graded' ? `<p><b>الدرجة: ${esc(s.grade ?? '—')}</b></p><p>💬 ملاحظة المعلم: ${esc(s.feedback || '')}</p>` : ''}
      ${isTeacher && s.status !== 'graded' ? `<div class="svc-grid">
        <label>الدرجة<input id="grade-${s.id}" placeholder="مثال: ٩ من ١٠"></label>
        <label>ملاحظة للطالب<input id="feedback-${s.id}" placeholder="أحسنت، راجع السؤال الثالث"></label></div>
        <button class="btn sm green" data-grade="${s.id}">حفظ التصحيح ✓</button>` : ''}
      </article>`).join('')
      : `<div class="card">${submissions.error ? 'تعذر تحميل التسليمات: ' + esc(submissions.error)
          : isTeacher ? 'لا تسليمات بعد من طلابك.' : 'لم تسلّم واجبات بعد — ابدأ من النموذج أعلاه.'}</div>`;
    $$ (ctx, '[data-grade]').forEach(b => b.addEventListener('click', async () => {
      const id = b.dataset.grade;
      try {
        await workerCall(ctx, '/data/update', { collection: 'homeworkSubmissions', id,
          data: { grade: val(ctx, 'grade-' + id), feedback: val(ctx, 'feedback-' + id) } });
        const item = submissions.items.find(s => s.id === id);
        if (item) Object.assign(item, { grade: val(ctx, 'grade-' + id), feedback: val(ctx, 'feedback-' + id), status: 'graded' });
        renderSubs(); toast(ctx, 'حُفظ التصحيح وسيصل الطالب ✓');
      } catch (e) { toast(ctx, errText(e)); }
    }));
  }
  on(ctx, '#hw-search', 'input', renderSubs);
  on(ctx, '#hw-filter', 'change', renderSubs);
  renderSubs();

  if (isTeacher) {
    on(ctx, '#hwa-send', 'click', async () => {
      if (!val(ctx, 'hwa-title')) { msg(ctx, 'hwa-msg', 'اكتب عنوان الواجب أولاً.', false); return; }
      try {
        await add(ctx, 'homeworkAssignments', {
          title: val(ctx, 'hwa-title'), subject: val(ctx, 'hwa-subject'), description: val(ctx, 'hwa-desc'),
          dueDate: val(ctx, 'hwa-due'), teacherId: uid, teacherName: ctx.profile?.name || ''
        });
        msg(ctx, 'hwa-msg', 'نُشر الواجب لطلابك ✓ حدّث الصفحة لرؤيته في القائمة.');
      } catch (e) { msg(ctx, 'hwa-msg', errText(e), false); }
    });
    return;
  }

  /* تسليم الطالب: صورة + صوت + نص */
  let photoData = '', audioData = '';
  $$ (ctx, '[data-hw-pick]').forEach(b => b.addEventListener('click', () => {
    $(ctx, '#hw-assignment').value = b.dataset.hwPick;
    $(ctx, '#hw-title').value = b.dataset.hwTitle;
    if (b.dataset.hwSubject) $(ctx, '#hw-subject').value = b.dataset.hwSubject;
    $(ctx, '#hw-teacher-id').value = b.dataset.hwTeacher;
    $(ctx, '#hw-submit-box').scrollIntoView({ behavior: 'smooth' });
    toast(ctx, 'اخترت واجب: ' + b.dataset.hwTitle);
  }));
  on(ctx, '#hw-photo', 'change', async e => {
    const file = e.target.files[0]; if (!file) return;
    try {
      photoData = await imageToDataUrl(file);
      const img = $(ctx, '#hw-photo-preview'); img.src = photoData; img.hidden = false;
      msg(ctx, 'hw-msg', 'أُرفقت صورة الحل ✓');
    } catch { msg(ctx, 'hw-msg', 'تعذر قراءة الصورة — جرّب صورة أخرى.', false); }
  });
  on(ctx, '#hw-audio-file', 'change', async e => {
    const file = e.target.files[0]; if (!file) return;
    audioData = await fileToDataUrl(file);
    if (tooBig(audioData)) { audioData = ''; msg(ctx, 'hw-msg', 'الملف الصوتي كبير جداً — سجّل مقطعاً أقصر من دقيقة.', false); return; }
    const a = $(ctx, '#hw-audio-preview'); a.src = audioData; a.hidden = false;
    msg(ctx, 'hw-msg', 'أُرفق التسجيل الصوتي ✓');
  });
  let recorder = null, chunks = [];
  on(ctx, '#hw-rec', 'click', async () => {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      msg(ctx, 'hw-msg', 'التسجيل الصوتي غير متاح في هذا المتصفح — ارفع ملفاً صوتياً بدلاً منه.', false); return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recorder = new MediaRecorder(stream); chunks = [];
      recorder.ondataavailable = e => chunks.push(e.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        audioData = await fileToDataUrl(blob);
        if (tooBig(audioData)) { audioData = ''; msg(ctx, 'hw-msg', 'التسجيل طويل جداً — سجّل أقل من دقيقة.', false); return; }
        const a = $(ctx, '#hw-audio-preview'); a.src = audioData; a.hidden = false;
        msg(ctx, 'hw-msg', 'سُجّل صوتك ✓ اسمعه قبل التسليم.');
      };
      recorder.start();
      $(ctx, '#hw-rec').disabled = true; $(ctx, '#hw-stop').disabled = false;
      msg(ctx, 'hw-msg', '🔴 جارٍ التسجيل… اضغط إيقاف عند الانتهاء.');
    } catch { msg(ctx, 'hw-msg', 'تعذر فتح الميكروفون — اسمح للمتصفح باستخدامه وحاول مرة أخرى.', false); }
  });
  on(ctx, '#hw-stop', 'click', () => {
    recorder?.stop();
    $(ctx, '#hw-rec').disabled = false; $(ctx, '#hw-stop').disabled = true;
  });
  on(ctx, '#hw-send', 'click', async () => {
    const title = val(ctx, 'hw-title'), text = val(ctx, 'hw-text');
    if (!title) { msg(ctx, 'hw-msg', 'اكتب عنوان الواجب أولاً.', false); return; }
    if (!text && !photoData && !audioData) { msg(ctx, 'hw-msg', 'اكتب إجابتك أو أرفق صورة أو تسجيلاً صوتياً قبل التسليم.', false); return; }
    if (tooBig(photoData) || tooBig(audioData)) { msg(ctx, 'hw-msg', 'المرفقات كبيرة جداً — صغّر الصورة أو قصّر التسجيل.', false); return; }
    try {
      const ref = await add(ctx, 'homeworkSubmissions', {
        title, subject: val(ctx, 'hw-subject'), text,
        photoUrl: photoData || null, audioUrl: audioData || null,
        assignmentId: val(ctx, 'hw-assignment') || null,
        teacherId: val(ctx, 'hw-teacher-id') || null, teacherName: val(ctx, 'hw-teacher'),
        studentId: uid, studentName: ctx.profile?.name || '', status: 'submitted'
      });
      submissions.items.unshift({ id: ref.id, title, subject: val(ctx, 'hw-subject'), text, photoUrl: photoData, audioUrl: audioData, studentName: ctx.profile?.name || '', status: 'submitted', createdAt: new Date() });
      photoData = audioData = '';
      $(ctx, '#hw-text').value = ''; $(ctx, '#hw-photo-preview').hidden = true; $(ctx, '#hw-audio-preview').hidden = true;
      renderSubs();
      msg(ctx, 'hw-msg', 'سُلّم واجبك بنجاح ✓ بانتظار تصحيح معلمك.');
    } catch (e) { msg(ctx, 'hw-msg', errText(e), false); }
  });
}

/* ============================================================
   ٥) الامتحانات — من round3Items و exams
============================================================ */
function normalizeExams(items) {
  const exams = [], groups = new Map();
  for (const it of items) {
    if (Array.isArray(it.questions) && it.questions.length) {
      exams.push({ id: it.id, title: it.title || it.name || 'امتحان', subject: it.subject || it.category || '',
        duration: num(it.duration) || 0, teacherName: it.teacherName || '', status: it.status || '', questions: it.questions });
    } else if (it.q || it.question || it.text) {
      const key = it.examId || it.examTitle || it.title || it.category || it.subject || 'أسئلة الأكاديمية';
      if (!groups.has(key)) groups.set(key, { id: 'grp-' + key, title: it.examTitle || it.title || key,
        subject: it.subject || it.category || '', duration: 0, teacherName: it.teacherName || '', status: it.status || '', questions: [] });
      groups.get(key).questions.push(it);
    }
  }
  return [...exams, ...groups.values()].filter(e => e.questions.length && e.status !== 'draft' && e.status !== 'pending');
}
export async function renderExams(ctx) {
  if (!guard(ctx, ['student','teacher','parent'], 'الامتحانات')) return;
  const esc = escOf(ctx), role = roleOf(ctx), uid = uidOf(ctx);
  const [round3, examsCol, attempts] = await Promise.all([
    fetchCol(ctx, 'round3Items', { max: 300 }),
    fetchCol(ctx, 'exams', { max: 100 }),
    fetchCol(ctx, 'examAttempts', { field: 'uid', value: uid, max: 50 })
  ]);
  const exams = normalizeExams([...examsCol.items, ...round3.items]);
  const loadErr = round3.error && examsCol.error ? round3.error : '';

  page(ctx, 'الامتحانات 📝', 'امتحانات الأكاديمية المنشورة من معلميك والإدارة — اختر امتحاناً وابدأ، وتصحيحك فوري.', `
    ${loadErr ? `<div class="card svc-err">تعذر تحميل الامتحانات: ${esc(loadErr)}</div>` : ''}
    <input id="exam-search" placeholder="ابحث عن امتحان أو مادة...">
    <div id="exam-list"></div>
    <div id="exam-take" class="mt"></div>
    <section class="card svc-sec"><h2>نتائجي السابقة</h2>
      ${attempts.items.length ? `<table class="svc-table"><tr><th>الامتحان</th><th>النتيجة</th><th>التاريخ</th></tr>
        ${attempts.items.slice().reverse().map(a => `<tr><td>${esc(a.examTitle || 'امتحان')}</td>
        <td><b>${esc(a.score)} / ${esc(a.total)} (${esc(a.percent)}٪)</b></td><td>${esc(fmtDate(a.createdAt))}</td></tr>`).join('')}</table>`
        : '<p class="muted">لا نتائج مسجلة بعد — حل أول امتحان وستظهر نتيجتك هنا.</p>'}</section>
    ${(role === 'teacher' || role === 'admin') ? '<p><a class="btn" href="#/teacher-tools">➕ أنشئ امتحاناً جديداً من أدوات المعلم</a></p>' : ''}`);

  function renderList() {
    const q = val(ctx, 'exam-search');
    const list = exams.filter(e => !q || (e.title + e.subject).includes(q));
    $(ctx, '#exam-list').innerHTML = list.length
      ? `<div class="svc-grid">${list.map((e, i) => `<div class="card"><b>${esc(e.title)}</b>
          <p class="muted">${esc(e.subject)} ${e.teacherName ? '• ' + esc(e.teacherName) : ''}</p>
          <p>${e.questions.length} سؤالاً ${e.duration ? '• ' + e.duration + ' دقيقة' : ''}</p>
          <button class="btn sm" data-exam="${exams.indexOf(e)}">ابدأ الامتحان ▶</button></div>`).join('')}</div>`
      : `<div class="card">لا امتحانات منشورة بعد — ستظهر هنا فور نشرها من المعلمين أو الإدارة.
          <p class="muted">حتى ذلك الحين جرّب <a href="#/services"><b>محاكاة القدرات والتحصيلي التدريبية</b></a> في مركز الخدمات.</p></div>`;
    $$ (ctx, '[data-exam]').forEach(b => b.addEventListener('click', () => takeExam(exams[num(b.dataset.exam)])));
  }
  let timer = null;
  function takeExam(exam) {
    if (!exam) return;
    clearInterval(timer);
    const box = $(ctx, '#exam-take');
    box.innerHTML = `<section class="card"><h2>${esc(exam.title)}</h2>
      <p class="muted">${esc(exam.subject)} • ${exam.questions.length} سؤالاً
      ${exam.duration ? '• <span class="badge" id="exam-timer"></span>' : ''}</p>
      ${quizHtml(esc, exam.questions, 'exam')}
      <button class="btn" id="exam-submit">تسليم الامتحان وتصحيحه ✓</button>
      <p class="svc-msg" id="exam-msg"></p></section>`;
    box.scrollIntoView({ behavior: 'smooth' });
    let submitted = false;
    const submit = async auto => {
      if (submitted) return; submitted = true; clearInterval(timer);
      const r = gradeQuiz(ctx, exam.questions, 'exam');
      msg(ctx, 'exam-msg', `${auto ? 'انتهى الوقت وسُلّم امتحانك تلقائياً. ' : ''}نتيجتك: ${r.score} من ${r.total} (${r.percent}٪) — راجع الشرح أسفل كل سؤال.`);
      $(ctx, '#exam-submit').disabled = true;
      try {
        await add(ctx, 'examAttempts', { uid, name: ctx.profile?.name || '', examId: exam.id, examTitle: exam.title,
          subject: exam.subject, score: r.score, total: r.total, percent: r.percent });
      } catch (e) { msg(ctx, 'exam-msg', 'نتيجتك ظاهرة أعلاه لكن تعذر حفظها: ' + (e.message || e), false); }
    };
    on(ctx, '#exam-submit', 'click', () => submit(false));
    if (exam.duration) {
      let left = exam.duration * 60;
      const tick = () => {
        const el = $(ctx, '#exam-timer');
        if (el) el.textContent = '⏱️ المتبقي ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
      };
      tick();
      timer = setInterval(() => { left--; tick(); if (left <= 0) submit(true); }, 1000);
    }
  }
  on(ctx, '#exam-search', 'input', renderList);
  renderList();
}

/* ============================================================
   ٦) الملف الشخصي — صورة وبطاقة وسيرة وفيديو بانتظار الاعتماد
============================================================ */
export async function renderProfile(ctx) {
  if (!guard(ctx, null, 'ملفي الشخصي')) return;
  const esc = escOf(ctx), role = roleOf(ctx), uid = uidOf(ctx);
  let p = { ...(ctx.profile || {}) };
  try {
    const snap = await getDoc(doc(ctx.db, 'users', uid));
    if (snap.exists()) p = { ...p, ...snap.data() };
  } catch { /* نكمل ببيانات الجلسة */ }
  const isTeacherLike = role === 'teacher' || role === 'agent' || role === 'admin';
  const checks = [
    ['الاسم', !!p.name], ['رقم واتساب', !!p.phone], ['الدولة', !!p.country],
    [role === 'teacher' ? 'المادة' : 'الصف / المستوى', !!(p.subject || p.grade)],
    ['صورة البروفايل المعتمدة', !!(p.photoUrl || p.photoFileId)], ['النبذة التعريفية', !!p.bio],
    ...(isTeacherLike ? [['فيديو التعريف', !!p.videoUrl], ['بطاقة الهوية (للإدارة)', !!(p.idFrontPrivate && p.idBackPrivate)]] : [])
  ];
  const percent = Math.round(checks.filter(c => c[1]).length / checks.length * 100);
  const pendingNote = (status, what) => status === 'pending'
    ? `<p class="badge">⏳ ${what} بانتظار موافقة الإدارة — لن يظهر للطلاب قبل الاعتماد</p>` : '';

  page(ctx, 'ملفي الشخصي 👤', `${ROLE_AR[role] || 'حسابي'} • ${esc(ctx.user.email || '')}`, `
    <section class="card"><b>ملفك مكتمل ${percent}٪</b>
      <div class="progress"><i style="width:${percent}%"></i></div>
      <p>${checks.map(c => `<span class="badge">${c[1] ? '✅' : '⬜'} ${c[0]}</span>`).join(' ')}</p></section>

    <section class="card svc-sec"><h2>📷 صورة البروفايل</h2>
      <div class="row">
        <div><b>الصورة المعتمدة الحالية</b>
          ${p.photoUrl ? `<img class="svc-thumb" src="${esc(p.photoUrl)}" alt="صورة البروفايل" loading="lazy" decoding="async">` : '<p class="muted">لا صورة معتمدة بعد.</p>'}</div>
        <div><b>الصورة الجديدة بانتظار الاعتماد</b>
          <img class="svc-thumb" id="pf-photo-preview" ${p.pendingPhotoUrl ? `src="${esc(p.pendingPhotoUrl)}"` : 'hidden'} alt="معاينة الصورة الجديدة" loading="lazy" decoding="async">
          ${pendingNote(p.photoStatus, 'صورتك الجديدة')}</div>
      </div>
      <label>اختر صورة جديدة<input type="file" id="pf-photo" accept="image/*"></label>
      <p class="muted">تُضغط صورتك تلقائياً وتُرسل للإدارة، ولا تظهر للطلاب إلا بعد موافقتها — صورتك المعتمدة الحالية تبقى كما هي حتى ذلك الحين.</p>
      ${isTeacherLike ? `<label>صور إضافية لمعرضك (تُعتمد من الإدارة أيضاً)<input type="file" id="pf-extra" accept="image/*" multiple></label>
      <div class="row" id="pf-extra-preview">${(p.pendingExtraPhotos || []).map(u => `<img class="svc-thumb" src="${esc(u)}" alt="صورة إضافية" loading="lazy" decoding="async">`).join('')}</div>
      ${pendingNote(p.extraPhotosStatus, 'صورك الإضافية')}` : ''}
      <p class="svc-msg" id="pf-photo-msg"></p></section>

    <section class="card svc-sec"><h2>بياناتي الأساسية</h2>
      <div class="svc-grid">
        <label>الاسم<input id="pf-name" value="${esc(p.name || '')}"></label>
        <label>رقم واتساب<input id="pf-phone" value="${esc(p.phone || '')}"></label>
        <label>الدولة<select id="pf-country">${options(COUNTRIES, p.country || '')}</select></label>
        ${role === 'teacher'
          ? `<label>المادة الأساسية ${subjectSelect('pf-subject', p.subject || '')}</label>
             <label>سنوات الخبرة<input id="pf-experience" type="number" min="0" value="${esc(p.experience ?? '')}"></label>
             <label>المناهج التي تدرّسها<input id="pf-curricula" value="${esc(p.curricula || '')}" placeholder="مثال: سعودي، قطري"></label>`
          : `<label>الصف / المستوى<input id="pf-grade" value="${esc(p.grade || '')}"></label>`}
      </div>
      <label>النبذة التعريفية (تظهر بعد موافقة الإدارة)<textarea id="pf-bio" rows="4"
        placeholder="عرّف بنفسك باختصار...">${esc(p.pendingBio || p.bio || '')}</textarea></label>
      ${pendingNote(p.bioStatus, 'نبذتك الجديدة')}
      ${isTeacherLike ? `<label>رابط فيديو التعريف (يوتيوب أو غيره — يظهر بعد الاعتماد)
        <input id="pf-video" value="${esc(p.pendingVideoUrl || p.videoUrl || '')}" placeholder="https://"></label>
      <label>جدولك ومواعيدك المتاحة (تظهر في بروفايلك العام بعد الاعتماد)
        <textarea id="pf-schedule" rows="2" placeholder="مثال: الأحد والثلاثاء من 5 إلى 9 مساءً بتوقيت السعودية">${esc(p.scheduleText || p.availability || '')}</textarea></label>
        ${pendingNote(p.videoStatus, 'فيديو التعريف')}` : ''}
      <button class="btn" id="pf-save">حفظ بياناتي</button><p class="svc-msg" id="pf-msg"></p></section>

    ${isTeacherLike ? `<section class="card svc-sec"><h2>🪪 بطاقة الهوية — للإدارة فقط</h2>
      <p class="svc-err"><b>خصوصية تامة:</b> وجه وظهر بطاقتك يُحفظان في ملفك الخاص وتراهما الإدارة فقط للتحقق من هويتك، ولا يُنشران أبداً ولا يراهما الطلاب أو أولياء الأمور.</p>
      <div class="svc-grid">
        <div class="id-upload"><figure class="id-guide"><img src="assets/id-front-guide-v1.jpg?v=20270102-pendingbanner1" alt="صورة استرشادية لوجه البطاقة" loading="lazy" decoding="async"><figcaption>صورة استرشادية — وجه البطاقة</figcaption></figure>
          <label>وجه البطاقة<input type="file" id="pf-id-front" accept="image/*"></label>
          <img class="svc-thumb" id="pf-id-front-preview" ${p.idFrontPrivate ? `src="${esc(p.idFrontPrivate)}"` : 'hidden'} alt="معاينة وجه بطاقتك المرفوعة" loading="lazy" decoding="async" onerror="this.hidden=true;this.removeAttribute('src')"></div>
        <div class="id-upload"><figure class="id-guide"><img src="assets/id-back-guide-v1.jpg?v=20270102-pendingbanner1" alt="صورة استرشادية لظهر البطاقة" loading="lazy" decoding="async"><figcaption>صورة استرشادية — ظهر البطاقة</figcaption></figure>
          <label>ظهر البطاقة<input type="file" id="pf-id-back" accept="image/*"></label>
          <img class="svc-thumb" id="pf-id-back-preview" ${p.idBackPrivate ? `src="${esc(p.idBackPrivate)}"` : 'hidden'} alt="معاينة ظهر بطاقتك المرفوعة" loading="lazy" decoding="async" onerror="this.hidden=true;this.removeAttribute('src')"></div>
      </div>
      ${pendingNote(p.idStatus, 'بطاقة هويتك')}
      <p class="svc-msg" id="pf-id-msg"></p></section>`
    : `<section class="card svc-sec"><h2>🪪 بطاقة الهوية</h2>
       <p class="muted">رفع بطاقة الهوية مطلوب من المعلمين والوكلاء فقط للتحقق من هويتهم، ولا يُطلب من ${ROLE_AR[role] || 'حسابك'}.</p></section>`}`);

  const saveUser = data => workerCall(ctx, '/data/update', { collection: 'users', id: uid, data });
  // معاينة الصورة المعلّقة/المعتمدة المحفوظة كملف على الخادم تبقى بعد تحديث الصفحة
  (async () => {
    const fileId = p.pendingPhotoFileId || p.photoFileId;
    if (!fileId || p.pendingPhotoUrl) return;
    try {
      const token = await ctx.user.getIdToken();
      const r = await fetch((ctx.WORKER || '') + '/files/download', { method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileId }) });
      if (r.ok) { const img = $(ctx, '#pf-photo-preview'); if (img) { img.src = URL.createObjectURL(await r.blob()); img.hidden = false; } }
    } catch { /* المعاينة اختيارية */ }
  })();

  /* صورة البروفايل: معاينة ثم حفظ بانتظار الاعتماد دون مساس بالمعتمدة */
  on(ctx, '#pf-photo', 'change', async e => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const dataUrl = await imageToDataUrl(file, 640, 0.82);
      const img = $(ctx, '#pf-photo-preview'); img.src = dataUrl; img.hidden = false;
      const blob = await (await fetch(dataUrl)).blob();
      const form = new FormData();
      form.append('file', blob, 'profile.jpg'); form.append('fileName', 'profile.jpg');
      form.append('contentType', 'image/jpeg'); form.append('purpose', 'profile');
      const token = await ctx.user.getIdToken();
      const r = await fetch((ctx.WORKER || '') + '/files/upload', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: form });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || ('HTTP ' + r.status));
      msg(ctx, 'pf-photo-msg', 'أُرسلت صورتك للإدارة بانتظار الاعتماد ✓ صورتك الحالية تبقى ظاهرة حتى الموافقة.');
    } catch (err) { msg(ctx, 'pf-photo-msg', errText(err), false); }
  });
  on(ctx, '#pf-extra', 'change', async e => {
    const files = [...e.target.files].slice(0, 4); if (!files.length) return;
    try {
      const urls = [];
      for (const f of files) urls.push(await imageToDataUrl(f, 800, 0.7));
      if (urls.some(tooBig)) { msg(ctx, 'pf-photo-msg', 'إحدى الصور كبيرة جداً — اختر صوراً أصغر.', false); return; }
      $(ctx, '#pf-extra-preview').innerHTML = urls.map(u => `<img class="svc-thumb" src="${u}" alt="صورة إضافية" loading="lazy" decoding="async">`).join('');
      await saveUser({ pendingExtraPhotos: urls, extraPhotosStatus: 'pending' });
      msg(ctx, 'pf-photo-msg', 'أُرسلت صورك الإضافية للإدارة بانتظار الاعتماد ✓');
    } catch (err) { msg(ctx, 'pf-photo-msg', errText(err), false); }
  });

  /* البيانات + نبذة وفيديو بانتظار الاعتماد */
  on(ctx, '#pf-save', 'click', async () => {
    const bio = val(ctx, 'pf-bio'), video = isTeacherLike ? val(ctx, 'pf-video') : '';
    const data = {
      name: val(ctx, 'pf-name'), phone: val(ctx, 'pf-phone'), country: val(ctx, 'pf-country'),
      ...(role === 'teacher'
        ? { subject: val(ctx, 'pf-subject'), experience: num(val(ctx, 'pf-experience')), curricula: val(ctx, 'pf-curricula'), scheduleText: val(ctx, 'pf-schedule') }
        : { grade: val(ctx, 'pf-grade') })
    };
    const bioChanged = bio && bio !== (p.bio || '') && bio !== (p.pendingBio || '');
    if (video && video !== (p.videoUrl || '')) { data.pendingVideoUrl = video; data.videoStatus = 'pending'; }
    try {
      await saveUser(data);
      if (bioChanged) await workerCall(ctx, '/profile/bio', { bio });
      msg(ctx, 'pf-msg', 'حُفظت بياناتك ✓' +
        (bioChanged || data.pendingVideoUrl ? ' النبذة/الفيديو الجديد بانتظار موافقة الإدارة قبل الظهور للطلاب.' : ''));
    } catch (err) { msg(ctx, 'pf-msg', errText(err), false); }
  });

  /* بطاقة الهوية الخاصة */
  const bindId = (inputId, previewId, field) => on(ctx, '#' + inputId, 'change', async e => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const dataUrl = await imageToDataUrl(file, 1000, 0.72);
      if (tooBig(dataUrl)) { msg(ctx, 'pf-id-msg', 'صورة البطاقة كبيرة جداً — جرّب صورة أصغر أو أوضح إضاءة.', false); return; }
      const img = $(ctx, '#' + previewId); img.src = dataUrl; img.hidden = false;
      await saveUser({ [field]: dataUrl, idStatus: 'pending' });
      msg(ctx, 'pf-id-msg', 'حُفظت صورة البطاقة في ملفك الخاص للإدارة فقط 🔒 بانتظار التحقق.');
    } catch (err) { msg(ctx, 'pf-id-msg', errText(err), false); }
  });
  if (isTeacherLike) {
    bindId('pf-id-front', 'pf-id-front-preview', 'idFrontPrivate');
    bindId('pf-id-back', 'pf-id-back-preview', 'idBackPrivate');
  }
}
