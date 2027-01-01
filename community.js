// مجتمع يلا نتعلم — تصميم «مجتمع 5» (زمردي × بيج)
// يُستدعى من app.js:  import { renderCommunity } from './community.js';
//                     await renderCommunity({ app, header, footer, user, profile, db, auth, WORKER, esc, api });
import {
  collection, doc, getDoc, getDocs, addDoc, setDoc, updateDoc, deleteDoc,
  query, where, limit, serverTimestamp, arrayUnion, arrayRemove, deleteField
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const SUBJECTS = ['الرياضيات', 'اللغة العربية', 'اللغة الإنجليزية', 'العلوم', 'الأحياء',
  'الكيمياء', 'الفيزياء', 'الحاسب الآلي', 'الاجتماعيات', 'التربية الإسلامية', 'عام'];
const REACTIONS = ['❤️', '👍', '🎉', '💡', '👏'];
const ROLE_AR = { student: 'طالب', teacher: 'معلم', parent: 'ولي أمر', agent: 'وكيل تعليمي', admin: 'إدارة الأكاديمية' };
// روابط بأي صورة: http(s) أو www أو نطاق معروف أو روابط مراسلة
const LINK_RE = /(https?:\/\/|www\.|wa\.me\/|t\.me\/|bit\.ly\/|\b[a-z0-9-]+\.(com|net|org|io|me|edu|gov|sa|qa|ae|kw|bh|om|eg|info|xyz|link|site|online|app|dev)\b)/i;
const hasLink = s => LINK_RE.test(String(s || ''));

const CSS = `
.comm5{background:#faf6ee;min-height:60vh;padding-bottom:44px;font-family:inherit}
.comm5-hero{background:linear-gradient(135deg,#064e3b,#059669 60%,#10b981);color:#fff;border-radius:0 0 36px 36px;padding:34px 20px 26px;position:relative;overflow:hidden}
.comm5-hero:after{content:"";position:absolute;inset-inline-end:-70px;top:-70px;width:240px;height:240px;border-radius:50%;background:#ffffff1f}
.comm5-hero .in{max-width:1100px;margin:auto;position:relative;z-index:1}
.comm5-hero h1{margin:0 0 6px;font-size:clamp(28px,5vw,42px);font-weight:900}
.comm5-hero p{margin:0;opacity:.92;font-size:17px}
.comm5-wrap{max-width:1100px;margin:auto;padding:18px 16px 0}
.comm5-chips{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0 4px}
.comm5-chip{background:#ffffff26;color:#fff;border:1.5px solid #ffffff55;border-radius:999px;padding:8px 16px;font-weight:800;cursor:pointer;font:inherit}
.comm5-chip.on{background:#fff;color:#065f46;border-color:#fff}
.comm5-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0 14px}
.comm5-tab{background:#fff;border:2px solid #d1fae5;color:#065f46;border-radius:999px;padding:10px 18px;font-weight:900;cursor:pointer;font:inherit}
.comm5-tab.on{background:#059669;color:#fff;border-color:#059669}
.comm5-tab .n{background:#fef3c7;color:#92400e;border-radius:999px;padding:1px 8px;font-size:12px;margin-inline-start:4px}
.comm5-card{background:#fff;border:1px solid #e7e0cf;border-radius:24px;padding:20px;box-shadow:0 8px 24px #065f4612;margin-bottom:14px}
.comm5-card.hl{outline:3px solid #10b981}
.comm5-composer{border:2px solid #a7f3d0}
.comm5-composer h2{margin:0 0 4px;color:#064e3b;font-size:21px}
.comm5-seg{display:flex;gap:8px;margin:10px 0}
.comm5-seg button{flex:1;background:#ecfdf5;border:2px solid #a7f3d0;color:#065f46;border-radius:16px;padding:11px;font-weight:900;cursor:pointer;font:inherit}
.comm5-seg button.on{background:#059669;color:#fff;border-color:#059669}
.comm5 input,.comm5 select,.comm5 textarea{width:100%;padding:13px;border:2px solid #d1fae5;border-radius:16px;background:#fffdf7;margin:6px 0 10px;font:inherit}
.comm5 textarea{resize:vertical;min-height:84px}
.comm5-btn{background:#059669;color:#fff;border:0;border-radius:999px;padding:12px 26px;font-weight:900;cursor:pointer;font:inherit;display:inline-block}
.comm5-btn:disabled{opacity:.55;cursor:wait}
.comm5-btn.ghost{background:#fff;color:#065f46;border:2px solid #a7f3d0}
.comm5-btn.danger{background:#dc2626}.comm5-btn.warn{background:#d97706}
.comm5-note{color:#78716c;font-size:14px}.comm5-err{color:#b91c1c;font-weight:700}
.comm5-ok{color:#047857;font-weight:800}
.comm5-head{display:flex;gap:12px;align-items:center}
.comm5-ava{width:52px;height:52px;border-radius:50%;background:linear-gradient(135deg,#059669,#34d399);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:21px;flex:none;overflow:hidden}
.comm5-ava img{width:100%;height:100%;object-fit:cover}
.comm5-name{font-weight:900;color:#064e3b}
.comm5-meta{color:#78716c;font-size:13px}
.comm5-badge{display:inline-block;border-radius:999px;padding:2px 11px;font-size:12px;font-weight:900;margin-inline-start:6px;vertical-align:middle}
.comm5-badge.q{background:#fef3c7;color:#92400e}.comm5-badge.post{background:#d1fae5;color:#065f46}
.comm5-badge.pend{background:#ffedd5;color:#9a3412}.comm5-badge.rej{background:#fee2e2;color:#991b1b}
.comm5-badge.acc{background:#059669;color:#fff}.comm5-badge.ann{background:#e0e7ff;color:#3730a3}
.comm5-title{font-size:20px;font-weight:900;color:#1c1917;margin:12px 0 4px}
.comm5-body{white-space:pre-wrap;line-height:1.85;color:#292524;margin:4px 0 10px;word-break:break-word}
.comm5-subj{color:#047857;font-weight:800;font-size:14px}
.comm5-actions{display:flex;gap:7px;flex-wrap:wrap;border-top:1px solid #f0ead9;padding-top:12px;align-items:center}
.comm5-act{background:#faf6ee;border:1.5px solid #e7e0cf;border-radius:999px;padding:8px 15px;font-weight:800;cursor:pointer;font:inherit;color:#44403c}
.comm5-act.on{background:#d1fae5;border-color:#059669;color:#065f46}
.comm5-act:disabled{opacity:.5;cursor:default}
.comm5-reacts{display:none;gap:4px}.comm5-reacts.open{display:inline-flex}
.comm5-reacts button{background:#fff;border:1.5px solid #e7e0cf;border-radius:50%;width:38px;height:38px;font-size:18px;cursor:pointer}
.comm5-admin{display:flex;gap:7px;flex-wrap:wrap;margin-top:10px;background:#fffbeb;border:1px dashed #f59e0b;border-radius:16px;padding:10px}
.comm5-comments{margin-top:14px;border-top:1px solid #f0ead9;padding-top:12px}
.comm5-comment{display:flex;gap:10px;margin-bottom:12px}
.comm5-comment .comm5-ava{width:40px;height:40px;font-size:16px}
.comm5-cbox{background:#faf6ee;border:1px solid #f0ead9;border-radius:18px;padding:10px 14px;flex:1}
.comm5-cbox.accepted{background:#ecfdf5;border:2px solid #10b981}
.comm5-cform{display:flex;gap:8px}.comm5-cform input{margin:0;flex:1}
.comm5-photo{width:100%;max-height:460px;object-fit:cover;border-radius:18px;margin:8px 0;border:1px solid #e7e0cf}
.comm5-people{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}
.comm5-person{background:#fff;border:1px solid #e7e0cf;border-radius:20px;padding:16px;text-align:center;box-shadow:0 8px 24px #065f4612}
.comm5-person .comm5-ava{margin:auto;width:64px;height:64px;font-size:26px}
.comm5-empty{text-align:center;padding:38px 18px;color:#78716c}
.comm5-empty .big{font-size:46px;display:block;margin-bottom:8px}
.comm5-tools{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.comm5-tools input{flex:1;min-width:180px;margin:0}.comm5-tools select{width:auto;margin:0}
.comm5-toast{position:fixed;bottom:88px;inset-inline:0;margin:auto;width:fit-content;max-width:92vw;background:#064e3b;color:#fff;border-radius:999px;padding:12px 24px;font-weight:800;z-index:80;box-shadow:0 12px 32px #0004;text-align:center}
@media(max-width:640px){.comm5-card{padding:16px}.comm5-act{padding:8px 11px;font-size:14px}}
`;

export async function renderCommunity(ctx = {}) {
  const { app, header, footer, user, profile, db } = ctx;
  const esc = ctx.esc || (s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));
  const isAdmin = profile?.role === 'admin';
  const myName = profile?.name || user?.displayName || 'عضو يلا نتعلم';
  const myPhoto = profile?.photoUrl || profile?.photoURL || user?.photoURL || '';

  // ---------- حالة الصفحة ----------
  let posts = [];            // منشورات معتمدة (أو إعلانات كبديل)
  let mine = [];             // محتواي (بكل الحالات)
  let pending = [];          // للإدارة
  let savedExtra = [];       // محفوظة خارج أول دفعة
  let following = new Set(); // authorIds أتابعهم
  let people = [], followers = [], followingList = [], followCounts = {}, photoData = '';
  let commentsCache = {};    // postKey -> [comments]
  let openComments = new Set();
  let subject = 'الكل', tab = 'all', search = '', sort = 'new', ctype = 'post';
  let feedNote = '', loadError = '';

  const key = p => p._col + ':' + p.id;
  const findPost = k => [...posts, ...mine, ...pending, ...savedExtra].find(p => key(p) === k);
  const ts = v => v?.toDate ? v.toDate().getTime() : (v?.seconds ? v.seconds * 1000 : (Date.parse(v) || 0));
  const when = v => { const t = ts(v); return t ? new Date(t).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };
  const norm = (d, col) => {
    const x = d.data();
    return { id: d.id, _col: col, title: x.title || '', body: x.body || x.text || '',
      subject: x.subject || 'عام', type: x.type === 'question' ? 'question' : 'post',
      authorId: x.authorId || '', authorName: x.authorName || 'عضو يلا نتعلم',
      authorRole: x.authorRole || '', authorPhoto: x.authorPhoto || '',
      status: x.status || 'approved', likes: Array.isArray(x.likes) ? x.likes : [],
      reactions: (x.reactions && typeof x.reactions === 'object') ? x.reactions : {},
      savedBy: Array.isArray(x.savedBy) ? x.savedBy : [],
      reports: Array.isArray(x.reports) ? x.reports : [],
      acceptedCommentId: x.acceptedCommentId || '', createdAt: x.createdAt || null,
      imageData: x.imageData || '', imageStatus: x.imageStatus || (x.imageData ? (x.status==='approved'?'approved':'pending') : ''),
      commentsCount: x.commentsCount || 0 };
  };
  const safePhoto = u => /^https:\/\//i.test(u || '') ? esc(u) : '';
  const avatar = (name, photo) => safePhoto(photo)
    ? `<span class="comm5-ava"><img src="${safePhoto(photo)}" alt=""></span>`
    : `<span class="comm5-ava">${esc((name || '؟').trim().charAt(0) || '؟')}</span>`;

  function toast(msg) {
    document.querySelector('.comm5-toast')?.remove();
    const t = document.createElement('div');
    t.className = 'comm5-toast'; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3600);
  }
  function needLogin() {
    toast('سجّل دخولك أولاً عشان تقدر تتفاعل مع المجتمع');
    location.hash = '#/login';
  }

  // ---------- الهيكل ----------
  app.innerHTML = (typeof header === 'function' ? header() : '') + `
  <style>${CSS}</style>
  <div class="comm5" id="comm5">
    <div class="comm5-hero"><div class="in">
      <h1>👥 مجتمع يلا نتعلم</h1>
      <p>اسأل، شارك، وساعد زملاءك — مجتمع آمن بإشراف إدارة الأكاديمية</p>
      <div class="comm5-chips" id="c5chips"></div>
    </div></div>
    <main class="comm5-wrap">
      <div id="c5composer"></div>
      <div class="comm5-tabs" id="c5tabs"></div>
      <div class="comm5-tools">
        <input id="c5search" type="search" placeholder="🔎 ابحث في المنشورات والأسئلة...">
        <select id="c5sort" aria-label="الترتيب">
          <option value="new">الأحدث أولاً</option>
          <option value="top">الأكثر تفاعلاً</option>
        </select>
      </div>
      <p id="c5note" class="comm5-note"></p>
      <div id="c5feed" style="margin-top:12px">
        <div class="comm5-card comm5-empty"><span class="big">⏳</span>جارٍ تحميل منشورات المجتمع...</div>
      </div>
    </main>
  </div>` + (typeof footer === 'function' ? footer() : '');

  const root = app.querySelector('#comm5');
  const $ = s => root.querySelector(s);

  // ---------- أجزاء الواجهة ----------
  function renderChips() {
    const extra = [...new Set(posts.map(p => p.subject))].filter(s => s && !SUBJECTS.includes(s));
    $('#c5chips').innerHTML = ['الكل', ...SUBJECTS, ...extra].map(s =>
      `<button class="comm5-chip ${subject === s ? 'on' : ''}" data-act="chip" data-v="${esc(s)}">${esc(s)}</button>`).join('');
  }
  function renderTabs() {
    const tabs = [['all', '🌿 الكل'], ['questions', '❓ الأسئلة']];
    tabs.push(['people', '👥 الناس والمتابعة']);
    if (user) tabs.push(['mine', '📝 محتواي'], ['saved', '🔖 المحفوظة']);
    if (isAdmin) tabs.push(['pending', `🛡️ بانتظار المراجعة${pending.length ? `<span class="n">${pending.length}</span>` : ''}`]);
    $('#c5tabs').innerHTML = tabs.map(([v, l]) =>
      `<button class="comm5-tab ${tab === v ? 'on' : ''}" data-act="tab" data-v="${v}">${l}</button>`).join('');
  }
  function renderComposer() {
    if (!user) {
      $('#c5composer').innerHTML = `<div class="comm5-card comm5-empty">
        <span class="big">🔐</span><b>شارك بسؤالك أو منشورك بعد تسجيل الدخول</b>
        <p>تقدر تتصفح المجتمع دلوقتي، والتفاعل والنشر للأعضاء المسجلين.</p>
        <a class="comm5-btn" href="#/login">تسجيل الدخول</a> <a class="comm5-btn ghost" href="#/register">إنشاء حساب</a></div>`;
      return;
    }
    $('#c5composer').innerHTML = `<form class="comm5-card comm5-composer" id="c5form">
      <h2>✍️ شارك المجتمع</h2>
      <p class="comm5-note" style="margin:0">${isAdmin
        ? 'منشورات الإدارة تظهر فوراً.'
        : 'منشورك يُراجع من الإدارة قبل ظهوره للجميع لحماية الأطفال، وتقدر تشوفه في «محتواي». الروابط غير مسموحة لغير الإدارة.'}</p>
      <div class="comm5-seg">
        <button type="button" data-act="ctype" data-v="post" class="${ctype === 'post' ? 'on' : ''}">📢 منشور</button>
        <button type="button" data-act="ctype" data-v="question" class="${ctype === 'question' ? 'on' : ''}">❓ سؤال</button>
      </div>
      <input id="c5title" maxlength="140" placeholder="${ctype === 'question' ? 'عنوان سؤالك باختصار...' : 'عنوان المنشور...'}">
      <textarea id="c5body" maxlength="3000" placeholder="${ctype === 'question' ? 'اشرح سؤالك بالتفصيل عشان المعلمين وزملاءك يقدروا يساعدوك...' : 'اكتب منشورك هنا...'}"></textarea>
      <label class="comm5-btn ghost" style="cursor:pointer">📷 أضف صورة للمنشور
        <input id="c5photo" type="file" accept="image/*" hidden></label>
      <span class="comm5-note">${isAdmin ? 'صورة الإدارة تظهر فوراً.' : 'الصورة تُراجع وتُعتمد من الإدارة قبل ظهورها للجميع.'}</span>
      <div id="c5photoprev"></div>
      <div class="comm5-tools">
        <select id="c5subject" aria-label="المادة" style="flex:1">
          ${SUBJECTS.map(s => `<option ${s === 'عام' ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
        <button class="comm5-btn" id="c5publish" type="submit">${ctype === 'question' ? 'انشر السؤال' : 'انشر المنشور'}</button>
      </div>
      <p id="c5msg" style="margin:6px 0 0"></p>
    </form>`;
    $('#c5form').addEventListener('submit', publish);
    $('#c5photo').addEventListener('change', pickPhoto);
  }

  function statusBadge(p) {
    if (p.status === 'pending') return '<span class="comm5-badge pend">⏳ بانتظار مراجعة الإدارة</span>';
    if (p.status === 'rejected') return '<span class="comm5-badge rej">🚫 لم يُعتمد</span>';
    return '';
  }
  function reactionSummary(p) {
    const counts = {};
    Object.values(p.reactions).forEach(r => { if (REACTIONS.includes(r)) counts[r] = (counts[r] || 0) + 1; });
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3)
      .map(([r, n]) => `${r} ${n}`).join(' ');
    return top ? `<span class="comm5-meta">${top}</span>` : '';
  }

  function postCard(p) {
    const k = key(p), uid = user?.uid;
    const liked = uid && p.likes.includes(uid);
    const myReaction = uid ? p.reactions[uid] : '';
    const saved = uid && p.savedBy.includes(uid);
    const reported = uid && p.reports.includes(uid);
    const isMine = uid && p.authorId === uid;
    const isFollowing = p.authorId && following.has(p.authorId);
    const comments = commentsCache[k];
    return `<article class="comm5-card" id="post-${esc(p.id)}" data-key="${esc(k)}">
      <div class="comm5-head">
        ${avatar(p.authorName, p.authorPhoto)}
        <div style="flex:1;min-width:0">
          <span class="comm5-name">${esc(p.authorName)}</span>
          ${p.authorRole ? `<span class="comm5-meta">• ${esc(ROLE_AR[p.authorRole] || p.authorRole)}</span>` : ''}
          <span class="comm5-badge ${p.type === 'question' ? 'q' : 'post'}">${p.type === 'question' ? '❓ سؤال' : '📢 منشور'}</span>
          ${p._col === 'announcements' ? '<span class="comm5-badge ann">إعلان الأكاديمية</span>' : ''}
          ${p.acceptedCommentId ? '<span class="comm5-badge acc">✅ تمت الإجابة</span>' : ''}
          ${statusBadge(p)}
          <div class="comm5-meta">${when(p.createdAt)}${p.subject ? ` • <span class="comm5-subj">${esc(p.subject)}</span>` : ''}</div>
        </div>
        ${uid && p.authorId && !isMine ? `<button class="comm5-act ${isFollowing ? 'on' : ''}" data-act="follow" data-k="${esc(k)}">${isFollowing ? '✓ بتتابعه' : '＋ متابعة'}</button>` : ''}
      </div>
      ${p.title ? `<div class="comm5-title">${esc(p.title)}</div>` : ''}
      <p class="comm5-body">${esc(p.body)}</p>
      ${p.imageData && (p.imageStatus === 'approved' || isAdmin || isMine) ? `<img class="comm5-photo" src="${esc(p.imageData)}" alt="صورة المنشور">${p.imageStatus !== 'approved' ? '<span class="comm5-badge pend">📷 الصورة بانتظار اعتماد الإدارة</span>' : ''}` : ''}
      <div class="comm5-actions">
        <button class="comm5-act ${liked ? 'on' : ''}" data-act="like" data-k="${esc(k)}">${myReaction || '❤️'} إعجاب${p.likes.length ? ` (${p.likes.length})` : ''}</button>
        <span class="comm5-reacts" id="reacts-${esc(p.id)}">
          ${REACTIONS.map(r => `<button data-act="react" data-k="${esc(k)}" data-v="${r}" title="تفاعل">${r}</button>`).join('')}
        </span>
        ${reactionSummary(p)}
        <button class="comm5-act" data-act="comments" data-k="${esc(k)}">💬 التعليقات${comments ? ` (${comments.length})` : (p.commentsCount ? ` (${p.commentsCount})` : '')}</button>
        <button class="comm5-act ${saved ? 'on' : ''}" data-act="save" data-k="${esc(k)}">${saved ? '🔖 محفوظ' : '🔖 حفظ'}</button>
        <button class="comm5-act" data-act="share" data-k="${esc(k)}">🔗 مشاركة</button>
        ${uid && !isMine ? `<button class="comm5-act" data-act="report" data-k="${esc(k)}" ${reported ? 'disabled' : ''}>${reported ? '🚩 تم الإبلاغ' : '🚩 إبلاغ'}</button>` : ''}
        ${(isAdmin || isMine) ? `<button class="comm5-act" data-act="delete" data-k="${esc(k)}">🗑️ حذف</button>` : ''}
      </div>
      ${isAdmin && p._col === 'communityPosts' && p.status !== 'approved' ? `<div class="comm5-admin">
        <b style="align-self:center">🛡️ مراجعة الإدارة:</b>
        <button class="comm5-btn" data-act="approve" data-k="${esc(k)}">✅ اعتماد ونشر</button>
        ${p.status !== 'rejected' ? `<button class="comm5-btn warn" data-act="reject" data-k="${esc(k)}">🚫 رفض</button>` : ''}
        <button class="comm5-btn danger" data-act="delete" data-k="${esc(k)}">🗑️ حذف نهائي</button>
      </div>` : ''}
      <div id="comments-${esc(p.id)}">${openComments.has(k) ? commentsHtml(p) : ''}</div>
    </article>`;
  }

  function commentsHtml(p) {
    const k = key(p), list = commentsCache[k];
    if (!list) return '<div class="comm5-comments comm5-note">⏳ جارٍ تحميل التعليقات...</div>';
    const canAccept = p.type === 'question' && user && (isAdmin || p.authorId === user.uid);
    const sorted = [...list].sort((a, b) =>
      (b.id === p.acceptedCommentId) - (a.id === p.acceptedCommentId) || ts(a.createdAt) - ts(b.createdAt));
    return `<div class="comm5-comments">
      ${sorted.length ? sorted.map(c => {
        const accepted = c.id === p.acceptedCommentId;
        const cLiked = user && (c.likes || []).includes(user.uid);
        return `<div class="comm5-comment">
          ${avatar(c.authorName, c.authorPhoto)}
          <div class="comm5-cbox ${accepted ? 'accepted' : ''}">
            <span class="comm5-name">${esc(c.authorName)}</span>
            ${c.authorRole ? `<span class="comm5-meta">• ${esc(ROLE_AR[c.authorRole] || c.authorRole)}</span>` : ''}
            ${accepted ? '<span class="comm5-badge acc">✅ الإجابة المعتمدة</span>' : ''}
            <div class="comm5-meta">${when(c.createdAt)}</div>
            <p class="comm5-body" style="margin:4px 0">${esc(c.body)}</p>
            ${user && c.authorId && c.authorId !== user.uid ? `<button class="comm5-act ${following.has(c.authorId) ? 'on' : ''}" data-act="followperson" data-uid="${esc(c.authorId)}" data-name="${esc(c.authorName)}" data-role="${esc(c.authorRole||'')}">${following.has(c.authorId) ? '✓ بتتابعه' : '＋ متابعة'}</button>` : ''}
            <button class="comm5-act ${cLiked ? 'on' : ''}" data-act="clike" data-k="${esc(k)}" data-c="${esc(c.id)}">❤️${(c.likes || []).length ? ` (${c.likes.length})` : ''}</button>
            ${canAccept ? `<button class="comm5-act ${accepted ? 'on' : ''}" data-act="accept" data-k="${esc(k)}" data-c="${esc(c.id)}">${accepted ? '↩️ إلغاء الاعتماد' : '✅ اعتماد كإجابة'}</button>` : ''}
            ${(isAdmin || (user && c.authorId === user.uid)) ? `<button class="comm5-act" data-act="cdel" data-k="${esc(k)}" data-c="${esc(c.id)}">🗑️</button>` : ''}
          </div></div>`;
      }).join('') : `<p class="comm5-note">${p.type === 'question' ? 'لسه مفيش إجابات — كن أول من يساعد 🌿' : 'لسه مفيش تعليقات — ابدأ النقاش 🌿'}</p>`}
      ${user ? `<form class="comm5-cform" data-cform="${esc(k)}">
          <input name="body" maxlength="1500" placeholder="${p.type === 'question' ? 'اكتب إجابتك...' : 'اكتب تعليقك...'}">
          <button class="comm5-btn" type="submit">إرسال</button>
        </form>
        <p class="comm5-note" style="margin:4px 0 0">${isAdmin ? '' : 'التعليقات بدون روابط، وتظهر فوراً مع إمكانية إبلاغ الإدارة عن أي محتوى مخالف.'}</p>`
      : `<p class="comm5-note"><a href="#/login" style="color:#047857;font-weight:900">سجّل دخولك</a> عشان تعلّق وتتفاعل.</p>`}
    </div>`;
  }

  function visiblePosts() {
    let list;
    if (tab === 'mine') list = mine;
    else if (tab === 'pending') list = pending;
    else if (tab === 'saved') {
      const seen = new Set();
      list = [...posts, ...savedExtra].filter(p => user && p.savedBy.includes(user.uid) && !seen.has(key(p)) && seen.add(key(p)));
    } else if (tab === 'questions') list = posts.filter(p => p.type === 'question');
    else list = posts;
    if (subject !== 'الكل') list = list.filter(p => p.subject === subject);
    if (search.trim()) {
      const q = search.trim();
      list = list.filter(p => (p.title + ' ' + p.body + ' ' + p.authorName).includes(q));
    }
    return [...list].sort((a, b) => sort === 'top'
      ? (b.likes.length + Object.keys(b.reactions).length) - (a.likes.length + Object.keys(a.reactions).length) || ts(b.createdAt) - ts(a.createdAt)
      : ts(b.createdAt) - ts(a.createdAt));
  }

  function personCard(x) {
    const isMe = user && x.id === user.uid, on = following.has(x.id);
    return `<div class="comm5-person">${avatar(x.name, x.photo)}
      <div class="comm5-name" style="margin-top:8px">${esc(x.name)}</div>
      <div class="comm5-meta">${esc(ROLE_AR[x.role] || x.role || 'عضو')}${x.subject ? ' • ' + esc(x.subject) : ''}</div>
      <div class="comm5-meta">👥 ${followCounts[x.id] ?? '—'} متابِع</div>
      ${isMe ? '<span class="comm5-badge post">ده حسابك</span>'
        : user ? `<button class="comm5-act ${on ? 'on' : ''}" data-act="followperson" data-uid="${esc(x.id)}" data-name="${esc(x.name)}" data-role="${esc(x.role||'')}" style="margin-top:10px">${on ? '✓ بتتابعه — إلغاء' : '＋ متابعة'}</button>`
        : '<a class="comm5-btn ghost" href="#/login" style="margin-top:10px">سجّل دخولك للمتابعة</a>'}
    </div>`;
  }
  function renderPeople() {
    const list = (arr, empty) => arr.length ? `<div class="comm5-people">${arr.map(personCard).join('')}</div>`
      : `<div class="comm5-card comm5-empty">${empty}</div>`;
    $('#c5feed').innerHTML = `
      <div class="comm5-card"><h3 style="margin:0;color:#064e3b">👥 الناس والمتابعة</h3>
      <p class="comm5-note">تابع المعلمين وإدارة الأكاديمية وزملاءك، وكل واحد يقدر يتابع التاني مهما كانت صفته.</p>
      ${user ? `<b>بتتابع ${followingList.length}</b> • <b>${followers.length} بيتابعوك</b>` : ''}</div>
      ${user ? `<h3>⭐ اللي بتتابعهم (${followingList.length})</h3>${list(followingList, 'لسه ما بتتابع حد — تابع معلمك أو إدارة الأكاديمية من تحت.')}<h3>👋 اللي بيتابعوك (${followers.length})</h3>${list(followers, 'لسه مفيش متابِعين.')}` : ''}
      <h3>🌿 كل الأعضاء والمعلمون والإدارة</h3>${list(people, 'لا أعضاء منشورون بعد.')}`;
  }
  function renderFeed() {
    renderChips(); renderTabs();
    if (tab === 'people') { $('#c5note').textContent = ''; return renderPeople(); }
    $('#c5note').textContent = feedNote;
    const list = visiblePosts();
    if (!list.length) {
      const empty = {
        all: ['🌱', loadError || 'لا منشورات معتمدة بعد — كن أول من يشارك بعد تسجيل الدخول.'],
        questions: ['❓', 'لا أسئلة منشورة في هذا التصنيف بعد. اسأل سؤالك من الأعلى.'],
        mine: ['📝', 'لسه ما نشرت حاجة. منشوراتك — بما فيها اللي بانتظار المراجعة — هتظهر هنا.'],
        saved: ['🔖', 'لا منشورات محفوظة بعد. اضغط «حفظ» على أي منشور يعجبك.'],
        pending: ['✅', 'مفيش منشورات بانتظار المراجعة دلوقتي.']
      }[tab];
      $('#c5feed').innerHTML = `<div class="comm5-card comm5-empty"><span class="big">${empty[0]}</span>${esc(empty[1])}
        ${loadError ? '<p><button class="comm5-btn ghost" data-act="retry">🔄 إعادة المحاولة</button></p>' : ''}</div>`;
      return;
    }
    $('#c5feed').innerHTML = list.map(postCard).join('');
    root.querySelectorAll('[data-cform]').forEach(f => f.addEventListener('submit', addComment));
    // رابط مباشر لمنشور: #/community?post=ID
    const target = new URLSearchParams((location.hash.split('?')[1] || '')).get('post');
    if (target) {
      const el = document.getElementById('post-' + target);
      if (el) { el.classList.add('hl'); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    }
  }

  // ---------- تحميل البيانات ----------
  async function fetchCol(col, constraints = []) {
    const s = await getDocs(query(collection(db, col), ...constraints, limit(60)));
    return s.docs.map(d => norm(d, col));
  }
  async function loadAll() {
    loadError = ''; feedNote = '';
    // 1) المنشورات المعتمدة من communityPosts
    try {
      posts = await fetchCol('communityPosts', [where('status', '==', 'approved')]);
      if (!posts.length) { // منشورات قديمة بلا حقل status تُعامل كمعتمدة، والباقي يُخفى
        const all = await fetchCol('communityPosts');
        posts = all.filter(p => p.status === 'approved');
      }
    } catch (e) {
      posts = [];
      feedNote = '⚠️ تعذّر تحميل منشورات المجتمع حالياً، بنعرض إعلانات الأكاديمية بدلاً منها.';
    }
    // 2) بديل: الإعلانات المعتمدة/القديمة فقط (لا نعرض المعلّقة أبداً)
    if (!posts.length) {
      try {
        const ann = await fetchCol('announcements');
        posts = ann.filter(p => p.status === 'approved');
        if (posts.length && !feedNote) feedNote = 'بنعرض إعلانات الأكاديمية لحد ما تظهر أول منشورات المجتمع المعتمدة.';
      } catch (e) {
        if (!feedNote) loadError = 'تعذّر الاتصال بقاعدة البيانات حالياً. تأكد من اتصالك وحاول تاني.';
      }
    }
    // 3) محتواي + المحفوظة + المتابَعون + المعلّقة للإدارة (كل واحدة لوحدها، فشلها لا يوقف الباقي)
    if (user) {
      try { mine = await fetchCol('communityPosts', [where('authorId', '==', user.uid)]); } catch { mine = []; }
      try { savedExtra = await fetchCol('communityPosts', [where('savedBy', 'array-contains', user.uid)]); } catch { savedExtra = []; }
      try {
        const s = await getDocs(query(collection(db, 'socialFollows'), where('followerId', '==', user.uid), limit(200)));
        following = new Set(s.docs.map(d => d.data().followingId).filter(Boolean));
      } catch { following = new Set(); }
    }
    // الناس: بروفايلات عامة + مؤلفو المنشورات (يشمل الإدارة والمعلمين والطلاب)
    try {
      const s = await getDocs(query(collection(db, 'publicProfiles'), limit(100)));
      people = s.docs.map(d => { const x = d.data(); return { id: d.id, name: x.name || 'عضو يلا نتعلم', role: x.role || '', subject: x.subject || '', photo: x.photoURL || x.photoUrl || '' }; });
    } catch { people = []; }
    const seenP = new Set(people.map(x => x.id));
    [...posts, ...mine].forEach(p => {
      if (p.authorId && !seenP.has(p.authorId)) { seenP.add(p.authorId);
        people.push({ id: p.authorId, name: p.authorName, role: p.authorRole, subject: '', photo: p.authorPhoto }); }
    });
    people.sort((a, b) => (b.role === 'admin') - (a.role === 'admin') || (b.role === 'teacher') - (a.role === 'teacher'));
    if (user) {
      try {
        const [f1, f2] = await Promise.all([
          getDocs(query(collection(db, 'socialFollows'), where('followerId', '==', user.uid), limit(200))),
          getDocs(query(collection(db, 'socialFollows'), where('followingId', '==', user.uid), limit(200)))]);
        followingList = f1.docs.map(d => { const x = d.data(); return { id: x.followingId, name: x.followingName || 'عضو', role: x.followingRole || '', photo: x.followingPhoto || '' }; }).filter(x => x.id);
        followers = f2.docs.map(d => { const x = d.data(); return { id: x.followerId, name: x.followerName || 'عضو', role: x.followerRole || '', photo: x.followerPhoto || '' }; }).filter(x => x.id);
        following = new Set(followingList.map(x => x.id));
      } catch { /* قوائم المتابعة اختيارية عند تعذر القراءة */ }
      // أعداد متابِعين كل شخص ظاهر
      await Promise.all(people.slice(0, 60).map(async x => {
        try { const s = await getDocs(query(collection(db, 'socialFollows'), where('followingId', '==', x.id), limit(500)));
          followCounts[x.id] = s.size; } catch { followCounts[x.id] = '—'; }
      }));
    }
    if (isAdmin) {
      try { pending = await fetchCol('communityPosts', [where('status', '==', 'pending')]); }
      catch { pending = []; toast('⚠️ تعذّر تحميل المنشورات المعلّقة للإدارة'); }
    }
    renderFeed();
  }

  async function pickPhoto(e) {
    const f = e.target.files[0]; if (!f) return;
    if (!/^image\//.test(f.type)) { toast('اختر ملف صورة من فضلك'); return; }
    try {
      const img = await createImageBitmap(f);
      const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      photoData = c.toDataURL('image/jpeg', 0.72);
      if (photoData.length > 450000) photoData = c.toDataURL('image/jpeg', 0.5);
      $('#c5photoprev').innerHTML = `<img class="comm5-photo" src="${photoData}" alt="معاينة الصورة">
        <button type="button" class="comm5-act" id="c5photodel">🗑️ إزالة الصورة</button>
        <span class="comm5-note">${isAdmin ? '' : 'هتظهر للجميع بعد اعتماد الإدارة للمنشور والصورة.'}</span>`;
      $('#c5photodel').onclick = () => { photoData = ''; $('#c5photoprev').innerHTML = ''; $('#c5photo').value = ''; };
    } catch { toast('تعذّر تجهيز الصورة — جرّب صورة أخرى'); }
  }

  // ---------- النشر ----------
  async function publish(e) {
    e.preventDefault();
    const msg = $('#c5msg'), btn = $('#c5publish');
    const title = $('#c5title').value.trim(), body = $('#c5body').value.trim(), subj = $('#c5subject').value;
    const fail = t => { msg.className = 'comm5-err'; msg.textContent = t; };
    if (title.length < 3) return fail('اكتب عنواناً واضحاً (3 حروف على الأقل).');
    if (body.length < 2) return fail(ctype === 'question' ? 'اشرح سؤالك في متن السؤال.' : 'اكتب متن المنشور.');
    if (!isAdmin && (hasLink(title) || hasLink(body)))
      return fail('🚫 الروابط غير مسموحة في منشورات الأعضاء لحماية الطلاب. احذف الرابط وحاول تاني، أو تواصل مع الإدارة لو الرابط تعليمي مهم.');
    btn.disabled = true; btn.textContent = 'جارٍ النشر...';
    try {
      const ref = await addDoc(collection(db, 'communityPosts'), {
        title, body, subject: subj, type: ctype,
        authorId: user.uid, authorName: myName, authorRole: profile?.role || '',
        authorPhoto: myPhoto || '', status: isAdmin ? 'approved' : 'pending',
        imageData: photoData || '', imageStatus: photoData ? (isAdmin ? 'approved' : 'pending') : '',
        likes: [], reactions: {}, savedBy: [], reports: [], acceptedCommentId: '',
        commentsCount: 0, createdAt: serverTimestamp(), updatedAt: serverTimestamp()
      });
      const local = { id: ref.id, _col: 'communityPosts', title, body, subject: subj, type: ctype,
        authorId: user.uid, authorName: myName, authorRole: profile?.role || '', authorPhoto: myPhoto || '',
        status: isAdmin ? 'approved' : 'pending', imageData: photoData || '', imageStatus: photoData ? (isAdmin ? 'approved' : 'pending') : '', likes: [], reactions: {}, savedBy: [], reports: [],
        acceptedCommentId: '', createdAt: new Date(), commentsCount: 0 };
      mine.unshift(local);
      if (isAdmin) posts.unshift(local);
      $('#c5title').value = ''; $('#c5body').value = ''; photoData = ''; if ($('#c5photoprev')) $('#c5photoprev').innerHTML = '';
      msg.className = 'comm5-ok';
      msg.textContent = isAdmin ? '✅ تم النشر ويظهر الآن للجميع.'
        : '✅ أُرسل للمراجعة. هتشوفه دلوقتي في «محتواي» بحالة «بانتظار مراجعة الإدارة»، ويظهر للجميع بعد الاعتماد.';
      if (!isAdmin) tab = 'mine';
      renderFeed();
    } catch (err) {
      fail('تعذّر النشر حالياً (' + (err?.code || 'خطأ اتصال') + '). حاول تاني بعد لحظات، ولو استمرت المشكلة بلّغ الإدارة.');
    } finally {
      btn.disabled = false;
      btn.textContent = ctype === 'question' ? 'انشر السؤال' : 'انشر المنشور';
    }
  }

  // ---------- التعليقات ----------
  async function loadComments(p) {
    try {
      const s = await getDocs(query(collection(db, p._col, p.id, 'comments'), limit(200)));
      commentsCache[key(p)] = s.docs.map(d => ({ id: d.id, likes: [], ...d.data() }));
    } catch {
      commentsCache[key(p)] = [];
      toast('⚠️ تعذّر تحميل التعليقات حالياً');
    }
  }
  async function addComment(e) {
    e.preventDefault();
    const p = findPost(e.target.dataset.cform);
    const input = e.target.querySelector('input[name=body]');
    const body = input.value.trim();
    if (!p || body.length < 1) return;
    if (!isAdmin && hasLink(body)) { toast('🚫 الروابط غير مسموحة في التعليقات لحماية الطلاب'); return; }
    const btn = e.target.querySelector('button'); btn.disabled = true;
    try {
      const ref = await addDoc(collection(db, p._col, p.id, 'comments'), {
        body, authorId: user.uid, authorName: myName, authorRole: profile?.role || '',
        authorPhoto: myPhoto || '', likes: [], createdAt: serverTimestamp()
      });
      (commentsCache[key(p)] ||= []).push({ id: ref.id, body, authorId: user.uid, authorName: myName,
        authorRole: profile?.role || '', authorPhoto: myPhoto || '', likes: [], createdAt: new Date() });
      p.commentsCount = (p.commentsCount || 0) + 1;
      updateDoc(doc(db, p._col, p.id), { commentsCount: p.commentsCount }).catch(() => {});
      renderFeed();
    } catch (err) {
      toast('تعذّر إرسال التعليق (' + (err?.code || 'خطأ اتصال') + ') — حاول تاني');
      btn.disabled = false;
    }
  }

  // ---------- التفاعلات ----------
  async function toggleArray(p, field, uid, onMsg, offMsg) {
    const has = p[field].includes(uid);
    p[field] = has ? p[field].filter(x => x !== uid) : [...p[field], uid];
    renderFeed();
    try {
      await updateDoc(doc(db, p._col, p.id), { [field]: has ? arrayRemove(uid) : arrayUnion(uid) });
      if (onMsg) toast(has ? offMsg : onMsg);
    } catch (err) {
      p[field] = has ? [...p[field], uid] : p[field].filter(x => x !== uid);
      renderFeed();
      toast('تعذّر حفظ التفاعل (' + (err?.code || 'خطأ اتصال') + ')');
    }
  }

  root.addEventListener('click', async e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act, p = el.dataset.k ? findPost(el.dataset.k) : null;

    if (act === 'chip') { subject = el.dataset.v; return renderFeed(); }
    if (act === 'tab') { tab = el.dataset.v; return renderFeed(); }
    if (act === 'ctype') {
      const t = $('#c5title')?.value || '', b = $('#c5body')?.value || '', s = $('#c5subject')?.value;
      ctype = el.dataset.v; renderComposer();
      if ($('#c5title')) { $('#c5title').value = t; $('#c5body').value = b; if (s) $('#c5subject').value = s; }
      return;
    }
    if (act === 'retry') { $('#c5feed').innerHTML = '<div class="comm5-card comm5-empty">⏳ جارٍ إعادة المحاولة...</div>'; return loadAll(); }
    if (act === 'followperson') {
      if (!user) return needLogin();
      const targetId = el.dataset.uid, targetName = el.dataset.name || 'عضو', targetRole = el.dataset.role || '';
      if (!targetId || targetId === user.uid) return;
      const ref = doc(db, 'socialFollows', user.uid + '_' + targetId);
      const was = following.has(targetId);
      was ? following.delete(targetId) : following.add(targetId);
      if (followCounts[targetId] !== undefined && followCounts[targetId] !== '—')
        followCounts[targetId] += was ? -1 : 1;
      followingList = was ? followingList.filter(x => x.id !== targetId)
        : [...followingList, { id: targetId, name: targetName, role: targetRole, photo: '' }];
      renderFeed();
      try {
        if (was) await deleteDoc(ref);
        else {
          await setDoc(ref, { followerId: user.uid, followingId: targetId,
            followerName: myName, followerRole: profile?.role || '', followerPhoto: myPhoto || '',
            followingName: targetName, followingRole: targetRole, createdAt: serverTimestamp() });
          addDoc(collection(db, 'notifications'), { userId: targetId, title: 'متابِع جديد 👥',
            body: myName + ' بدأ يتابعك في مجتمع يلا نتعلم', type: 'follow', read: false,
            createdAt: serverTimestamp() }).catch(() => {});
        }
        toast(was ? 'ألغيت متابعة ' + targetName : '✅ بتتابع ' + targetName + ' دلوقتي');
      } catch (err) {
        was ? following.add(targetId) : following.delete(targetId);
        toast('تعذّرت المتابعة (' + (err?.code || 'خطأ اتصال') + ')');
        loadAll();
      }
      return;
    }
    if (!p) return;

    if (act === 'share') {
      const link = location.origin + location.pathname + '#/community?post=' + p.id;
      try { await navigator.clipboard.writeText(link); toast('🔗 اتنسخ رابط المنشور — شاركه مع زملاءك'); }
      catch {
        const ta = document.createElement('textarea');
        ta.value = link; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); toast('🔗 اتنسخ رابط المنشور'); }
        catch { toast('رابط المنشور: ' + link); }
        ta.remove();
      }
      return;
    }
    if (act === 'comments') {
      const k = key(p);
      if (openComments.has(k)) { openComments.delete(k); return renderFeed(); }
      openComments.add(k); renderFeed();
      if (!commentsCache[k]) { await loadComments(p); renderFeed(); }
      return;
    }
    if (!user) return needLogin();
    const uid = user.uid;

    if (act === 'like') {
      const done = toggleArray(p, 'likes', uid); // بيعيد الرسم فوراً
      document.getElementById('reacts-' + p.id)?.classList.add('open'); // منتقي التفاعلات بعد الرسم
      return done;
    }
    if (act === 'react') {
      const r = el.dataset.v, prev = p.reactions[uid];
      if (prev === r) delete p.reactions[uid]; else p.reactions[uid] = r;
      if (!p.likes.includes(uid)) p.likes.push(uid);
      renderFeed();
      try {
        await updateDoc(doc(db, p._col, p.id), {
          [`reactions.${uid}`]: prev === r ? deleteField() : r, likes: arrayUnion(uid)
        });
      } catch (err) { toast('تعذّر حفظ التفاعل (' + (err?.code || 'خطأ اتصال') + ')'); loadAll(); }
      return;
    }
    if (act === 'save') return toggleArray(p, 'savedBy', uid, '🔖 اتحفظ في «المحفوظة»', 'اتشال من المحفوظة');
    if (act === 'follow') {
      if (!p.authorId || p.authorId === uid) return;
      const ref = doc(db, 'socialFollows', uid + '_' + p.authorId);
      const was = following.has(p.authorId);
      was ? following.delete(p.authorId) : following.add(p.authorId);
      renderFeed();
      try {
        if (was) await deleteDoc(ref);
        else await setDoc(ref, { followerId: uid, followingId: p.authorId,
          followerName: myName, followerRole: profile?.role || '', followerPhoto: myPhoto || '', followingName: p.authorName, followingRole: p.authorRole || '', followingPhoto: p.authorPhoto || '', createdAt: serverTimestamp() });
        toast(was ? 'ألغيت متابعة ' + p.authorName : '✅ بتتابع ' + p.authorName + ' دلوقتي');
      } catch (err) {
        was ? following.add(p.authorId) : following.delete(p.authorId);
        renderFeed();
        toast('تعذّرت المتابعة (' + (err?.code || 'خطأ اتصال') + ')');
      }
      return;
    }
    if (act === 'report') {
      if (!confirm('تبلّغ إدارة الأكاديمية عن المنشور ده لمراجعته؟')) return;
      p.reports = [...p.reports, uid]; renderFeed();
      try {
        await updateDoc(doc(db, p._col, p.id), { reports: arrayUnion(uid) });
        await addDoc(collection(db, 'communityReports'), {
          postId: p.id, postCollection: p._col, postTitle: p.title || '',
          authorId: p.authorId, reportedBy: uid, reporterName: myName,
          status: 'open', createdAt: serverTimestamp()
        }).catch(() => {}); // الإبلاغ الأساسي اتسجل على المنشور نفسه
        toast('🚩 وصل بلاغك للإدارة، شكراً لحمايتك المجتمع');
      } catch (err) {
        p.reports = p.reports.filter(x => x !== uid); renderFeed();
        toast('تعذّر إرسال البلاغ (' + (err?.code || 'خطأ اتصال') + ')');
      }
      return;
    }
    if (act === 'approve' || act === 'reject') {
      if (!isAdmin) return;
      const status = act === 'approve' ? 'approved' : 'rejected';
      try {
        await updateDoc(doc(db, 'communityPosts', p.id), {
          status, imageStatus: p.imageData ? status : '', reviewedBy: uid, reviewedAt: serverTimestamp() });
        p.status = status; if (p.imageData) p.imageStatus = status;
        pending = pending.filter(x => x.id !== p.id);
        if (status === 'approved' && !posts.some(x => x.id === p.id)) posts.unshift(p);
        toast(status === 'approved' ? '✅ تم اعتماد المنشور ونشره' : '🚫 تم رفض المنشور (يظهر لصاحبه في محتواه فقط)');
        renderFeed();
      } catch (err) { toast('تعذّر تنفيذ المراجعة (' + (err?.code || 'خطأ اتصال') + ')'); }
      return;
    }
    if (act === 'delete') {
      if (!isAdmin && p.authorId !== uid) return;
      if (!confirm('حذف المنشور نهائياً؟ لا يمكن التراجع.')) return;
      try {
        await deleteDoc(doc(db, p._col, p.id));
        posts = posts.filter(x => key(x) !== key(p));
        mine = mine.filter(x => key(x) !== key(p));
        pending = pending.filter(x => key(x) !== key(p));
        savedExtra = savedExtra.filter(x => key(x) !== key(p));
        toast('🗑️ اتحذف المنشور');
        renderFeed();
      } catch (err) { toast('تعذّر الحذف (' + (err?.code || 'خطأ اتصال') + ')'); }
      return;
    }
    // تعليقات: إعجاب / اعتماد إجابة / حذف
    const list = commentsCache[key(p)] || [];
    const c = list.find(x => x.id === el.dataset.c);
    if (!c) return;
    if (act === 'clike') {
      const has = (c.likes || []).includes(uid);
      c.likes = has ? c.likes.filter(x => x !== uid) : [...(c.likes || []), uid];
      renderFeed();
      try {
        await updateDoc(doc(db, p._col, p.id, 'comments', c.id),
          { likes: has ? arrayRemove(uid) : arrayUnion(uid) });
      } catch { toast('تعذّر حفظ إعجاب التعليق'); loadComments(p).then(renderFeed); }
      return;
    }
    if (act === 'accept') {
      if (p.type !== 'question' || (!isAdmin && p.authorId !== uid)) return;
      const next = p.acceptedCommentId === c.id ? '' : c.id;
      const prev = p.acceptedCommentId;
      p.acceptedCommentId = next; renderFeed();
      try {
        await updateDoc(doc(db, p._col, p.id), { acceptedCommentId: next });
        toast(next ? '✅ اتعتمدت كإجابة صحيحة للسؤال' : 'اتلغى اعتماد الإجابة');
      } catch (err) {
        p.acceptedCommentId = prev; renderFeed();
        toast('تعذّر اعتماد الإجابة (' + (err?.code || 'خطأ اتصال') + ')');
      }
      return;
    }
    if (act === 'cdel') {
      if (!isAdmin && c.authorId !== uid) return;
      if (!confirm('حذف التعليق؟')) return;
      try {
        await deleteDoc(doc(db, p._col, p.id, 'comments', c.id));
        commentsCache[key(p)] = list.filter(x => x.id !== c.id);
        if (p.acceptedCommentId === c.id) {
          p.acceptedCommentId = '';
          updateDoc(doc(db, p._col, p.id), { acceptedCommentId: '' }).catch(() => {});
        }
        renderFeed();
      } catch { toast('تعذّر حذف التعليق'); }
    }
  });

  $('#c5search').addEventListener('input', e => { search = e.target.value; renderFeed(); });
  $('#c5sort').addEventListener('change', e => { sort = e.target.value; renderFeed(); });

  renderChips(); renderTabs(); renderComposer();
  await loadAll();
}

export default renderCommunity;
