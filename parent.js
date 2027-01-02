// صفحة ولي الأمر — تصميم 1 البيج الرملي الذهبي بحذافيره، صلاحيات ولي الأمر فقط
import{collection,query,where,limit,getDocs}from'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import{qrSvg}from'./qr.js?v=20270102-walletwithdraw1';

const CSS=`
.pdash{max-width:760px;margin:0 auto;padding:14px 14px 110px;background:linear-gradient(#fff7ed,#ffedd5);min-height:100vh}
.phead{display:flex;align-items:center;gap:10px}
.phead .plogo{display:flex;align-items:center;gap:8px;color:#7c2d12}
.phead .plogo img{width:46px;height:46px;object-fit:contain}
.phead .plogo b{font-size:20px;display:block;line-height:1.1}
.phead .plogo small{letter-spacing:2px;color:#f97316;font-size:9px}
.picon{width:46px;height:46px;border-radius:50%;background:#fff;border:1px solid #f0dfba;display:grid;place-items:center;font-size:20px;position:relative;color:#9a3412}
.picon .dot{position:absolute;top:8px;inset-inline-end:10px;width:10px;height:10px;border-radius:50%;background:#f97316;border:2px solid #fff}
.pgreet{display:flex;align-items:center;gap:16px;margin:18px 2px 14px}
.pphoto{position:relative;flex:0 0 104px}
.pphoto img{width:104px;height:104px;border-radius:50%;object-fit:cover;border:4px solid #f97316;box-shadow:0 0 0 4px #fff}
.pphoto .plus{position:absolute;bottom:2px;inset-inline-start:2px;width:34px;height:34px;border-radius:50%;background:linear-gradient(#fb923c,#ea580c);color:#fff;font-size:22px;display:grid;place-items:center;cursor:pointer;box-shadow:0 3px 10px #0003;border:2px solid #fff}
.pphoto .verified{position:absolute;bottom:2px;inset-inline-end:2px;width:30px;height:30px;border-radius:50%;background:#f97316;color:#fff;display:grid;place-items:center;border:2px solid #fff;font-size:15px}
.pgreet h1{margin:0;color:#7c2d12;font-size:34px}
.pgreet p{margin:4px 0 8px;color:#9a3412}
.pgold{display:inline-block;background:#ffedd5;color:#ea580c;border:1px solid #fed7aa;border-radius:999px;padding:5px 16px;font-weight:800}
.pbanner{position:relative;border-radius:26px;overflow:hidden;background:linear-gradient(270deg,#7c2d12 45%,#ea580c);color:#fff;display:flex;min-height:170px;margin:8px 0 16px;box-shadow:0 14px 34px #ea580c33}
.pbanner img{width:42%;object-fit:cover;mask-image:linear-gradient(to left,transparent,#000 35%);-webkit-mask-image:linear-gradient(to left,transparent,#000 35%)}
.pbanner .pt{padding:22px 22px 22px 6px;flex:1}
.pbanner h2{margin:0 0 6px;font-size:30px}
.pbanner p{margin:0 0 14px;color:#fed7aa;line-height:1.7}
.pbtn{display:inline-block;background:#fff;color:#9a3412;border-radius:999px;padding:10px 22px;font-weight:900;border:0;cursor:pointer}
.pbtn.gold{background:linear-gradient(#fb923c,#ea580c);color:#fff}
.pnav{display:grid;grid-template-columns:repeat(4,1fr);background:#fff;border:1px solid #fed7aa;border-radius:24px;padding:16px 6px;margin-bottom:14px;text-align:center}
.pnav a{color:#7c2d12;padding:0 4px}
.pnav a+a{border-inline-start:1px solid #fed7aa}
.pnav .ic{width:58px;height:58px;margin:0 auto 8px;border-radius:50%;display:grid;place-items:center;font-size:26px;background:#ffedd5}
.pnav b{display:block;font-size:16px}.pnav small{color:#c2410c}
.pcard{background:#fff;border:1px solid #fed7aa;border-radius:24px;padding:18px;margin-bottom:14px;box-shadow:0 8px 24px #ea580c0d}
.pcomplete{display:flex;align-items:center;gap:16px}
.pring{--p:0;width:92px;height:92px;border-radius:50%;flex:0 0 92px;display:grid;place-items:center;background:conic-gradient(#f97316 calc(var(--p)*1%),#fed7aa 0);position:relative}
.pring:before{content:'';position:absolute;inset:9px;background:#fff;border-radius:50%}
.pring div{position:relative;text-align:center;color:#9a3412}.pring b{font-size:22px;display:block}.pring small{color:#c2410c}
.pbar{height:9px;background:#ffedd5;border-radius:99px;overflow:hidden;margin-top:12px}
.pbar i{display:block;height:100%;background:linear-gradient(90deg,#fb923c,#ea580c);border-radius:99px}
.psec{display:flex;justify-content:space-between;align-items:center;margin:20px 2px 10px;color:#7c2d12}
.psec h3{margin:0;font-size:24px}.psec span{color:#f97316;font-weight:700}
.pstats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.pstat{background:#fff;border:1px solid #fed7aa;border-radius:20px;padding:16px 10px;text-align:center;color:#7c2d12}
.pstat .ic{width:52px;height:52px;margin:0 auto 6px;border-radius:50%;background:#ffedd5;display:grid;place-items:center;font-size:24px}
.pstat b{font-size:30px;display:block}.pstat p{margin:2px 0;color:#9a3412}.pstat small{color:#16a34a;font-weight:800}
.pchart{display:flex;align-items:flex-end;gap:14px;height:170px;padding:10px 6px 0;border-bottom:2px solid #fed7aa}
.pcol{flex:1;text-align:center;color:#9a3412}
.pcol .bar{margin:6px auto 0;width:72%;max-width:64px;border-radius:10px 10px 0 0;background:linear-gradient(#fb923c,#ea580c);min-height:8px}
.pcol small{display:block;margin-top:8px;color:#9a3412;font-weight:700}
.pgrid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.pgrid2 .pcard{margin:0;text-align:center}
.pgrid2 .ic{width:58px;height:58px;margin:0 auto 8px;border-radius:50%;background:#ffedd5;display:grid;place-items:center;font-size:27px;position:relative}
.pgrid2 .cnt{position:absolute;top:-4px;inset-inline-end:-4px;background:#dc2626;color:#fff;border-radius:50%;min-width:22px;height:22px;font-size:12px;display:grid;place-items:center}
.pqr{width:92px;height:92px;border:1px solid #fed7aa;border-radius:12px;padding:5px;background:#fff}
.pchild{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid #faf0da}
.pchild img{width:52px;height:52px;border-radius:50%;object-fit:cover}
.pinput{width:100%;padding:13px 16px;border:2px solid #fed7aa;border-radius:16px;font:inherit;margin:8px 0;background:#fffdf7}
.pbottom{position:fixed;bottom:0;left:0;right:0;background:#fff7ed;border-top:1px solid #fed7aa;display:flex;justify-content:space-around;padding:8px 4px calc(8px + env(safe-area-inset-bottom));z-index:30;text-align:center;font-size:13px;font-weight:800}
.pbottom a{color:#9a3412;padding:6px 10px;border-radius:16px}
.pbottom a.on{background:linear-gradient(#fb923c,#ea580c);color:#fff}
.pbottom span{display:block;font-size:21px}
@media(max-width:560px){.pgreet h1{font-size:27px}.pbanner h2{font-size:24px}.pnav b{font-size:13px}.pnav .ic{width:46px;height:46px;font-size:21px}.pstat b{font-size:23px}}
`;

async function safe(promise,fallback){try{return await promise}catch{return fallback}}

export async function renderParent(ctx){
  const{app,user,profile,db,esc,WORKER,api,profilePercent}=ctx;
  if(!user){location.hash='#/login';return}
  if(profile&&profile.role&&profile.role!=='parent'&&profile.role!=='admin'){
    app.innerHTML=`<main class="pdash"><style>${CSS}</style><div class="pcard" style="text-align:center;margin-top:60px"><h2>هذه الصفحة لولي الأمر فقط</h2><p>حسابك الحالي بصلاحيات مختلفة.</p><a class="pbtn gold" href="#/dashboard">العودة لصفحتي</a></div></main>`;return;
  }
  const name=profile?.name||user.displayName||'ولي الأمر';
  const photo=profile?.pendingPhotoUrl||profile?.photoUrl||profile?.photoURL||'assets/parent.jpg';
  const complete=typeof profilePercent==='function'?profilePercent(profile):0;

  // الأبناء المرتبطون: من الملف أو طلبات الربط المعتمدة
  let children=Array.isArray(profile?.children)?profile.children:[];
  const linksP=safe(getDocs(query(collection(db,'parentLinkRequests'),where('parentId','==',user.uid),limit(30))),null);
  const notifsP=safe(getDocs(query(collection(db,'notifications'),where('userId','==',user.uid),limit(50))),null);
  const referralP=(!profile?.referralCode&&api)?safe(api('/auth/ensure-referral',{}),null):Promise.resolve(null);
  const links=await linksP;
  const linkRows=links?links.docs.map(d=>({id:d.id,...d.data()})):[];
  const approved=linkRows.filter(l=>['approved','active','linked'].includes(l.status));
  if(!children.length&&approved.length)children=approved.map(l=>({name:l.studentName||'ابني',code:l.studentCode,grade:l.grade||''}));
  const pendingLinks=linkRows.filter(l=>l.status==='pending').length;

  const notifs=await notifsP;
  const notifRows=notifs?notifs.docs.map(d=>d.data()):[];
  const unread=notifRows.filter(n=>!n.read).length;

  // إحصائيات حقيقية فقط من الملف/الأبناء — لا أرقام توضيحية
  const attendance=profile?.attendanceRate??children[0]?.attendanceRate;
  const avg=profile?.averageScore??children[0]?.averageScore;
  const lessonsMonth=profile?.lessonsThisMonth??(children.reduce((s,c)=>s+Number(c.lessonsThisMonth||0),0)||null);
  const subjects=Array.isArray(profile?.subjectScores)?profile.subjectScores:(Array.isArray(children[0]?.subjectScores)?children[0].subjectScores:[]);
  const badges=Array.isArray(profile?.badges)?profile.badges:[];
  let referralCode=profile?.referralCode||'';if(!referralCode){const d=await referralP;referralCode=d?.referralCode||''}
  const invite=location.origin+location.pathname+'#/register?ref='+encodeURIComponent(referralCode);
  const wallet=profile?.walletBalance??profile?.lessonCredit;
  const due=profile?.nextPaymentDue||'';

  const stat=(ic,val,label,delta)=>`<div class="pstat"><div class="ic">${ic}</div><b>${val==null||val===''?'—':esc(val)}</b><p>${label}</p>${delta?`<small>↑ ${esc(delta)}</small>`:''}</div>`;

  app.innerHTML=`<style>${CSS}</style><main class="pdash">
  <div class="phead">
    <a class="plogo" href="#/dashboard"><img src="assets/logo.png" alt="شعار أكاديمية يلا نتعلم" loading="eager" decoding="async" width="256" height="335"><span><b>أكاديمية يلا نتعلم</b><small>YALLA NETAALAM ACADEMY</small></span></a>
    <span style="flex:1"></span>
    <a class="picon" href="#/notifications" title="الإشعارات">🔔${unread?'<i class="dot"></i>':''}</a>
    <a class="picon" href="#/profile" title="حسابي">•••</a>
  </div>

  <section class="pgreet">
    <div class="pphoto"><img id="parentPhoto" src="${esc(photo)}" alt="صورة ولي الأمر" loading="lazy" decoding="async">
      <label class="plus" title="غيّر صورتك — تظهر بعد موافقة الإدارة">＋<input type="file" accept="image/*" hidden onchange="changeParentPhoto(this)"></label>
      <span class="verified">✓</span></div>
    <div><h1>أهلاً ${esc(name)} 👋</h1><p>مرحباً بعودتك، نتمنى لك يوماً سعيداً</p>
    <span class="pgold">👑 ${esc(profile?.membership||'عضوية ولي أمر')}</span>
    ${profile?.photoStatus==='pending'?'<p>📷 صورتك الجديدة بانتظار موافقة الإدارة</p>':''}</div>
  </section>

  <section class="pbanner">
    <div class="pt"><h2>تابع تقدم أبنائك</h2><p>اطّلع على تقاريرهم ودرجاتهم وملاحظات المعلمين لحظة بلحظة</p>
    <a class="pbtn" href="#/parent-reports">عرض التقارير ‹</a></div>
    <img src="assets/par-hero.jpg" alt="أكاديمية يلا نتعلم للتعليم عن بعد" loading="lazy" decoding="async" width="403" height="256">
  </section>

  <nav class="pnav">
    <a href="javascript:void(0)" onclick="document.getElementById('children').scrollIntoView({behavior:'smooth'})"><div class="ic">👨‍👩‍👧</div><b>أبنائي</b><small>${children.length?esc(children.length)+' أبناء':'اربط ابنك'}</small></a>
    <a href="#/parent-reports"><div class="ic">📊</div><b>تقارير التقدم</b><small>آخر تحديث اليوم</small></a>
    <a href="#/schedule"><div class="ic">📅</div><b>جدول الحصص</b><small>الأسبوع الحالي</small></a>
    <a href="#/community"><div class="ic">👥</div><b>المجتمع</b><small>تواصل وتفاعل</small></a>
  </nav>

  <section class="pcard pcomplete">
    <div class="pring" style="--p:${complete}"><div><b>${complete}%</b><small>مكتمل</small></div></div>
    <div style="flex:1"><b style="font-size:21px;color:#7c2d12">✓ ملفك مكتمل</b>
      <p style="margin:4px 0;color:#9a3412">${complete>=100?'أحسنت! جميع بياناتك وبيانات أبنائك محدثة.':'أكمل بياناتك وبيانات أبنائك لمتابعة أدق.'}</p>
      <div class="pbar"><i style="width:${complete}%"></i></div></div>
    <a class="pbtn gold" href="#/profile">عرض الملف ‹</a>
  </section>

  <div class="psec"><h3>نظرة عامة</h3><span>هذا الشهر ⌄</span></div>
  <div class="pstats">
    ${stat('📅',attendance!=null?attendance+'%':null,'نسبة الحضور',profile?.attendanceDelta)}
    ${stat('⭐',avg!=null?avg+'%':null,'متوسط الدرجات',profile?.averageDelta)}
    ${stat('🕐',lessonsMonth,'حصص هذا الشهر',profile?.lessonsDelta)}
  </div>

  <section class="pcard" style="margin-top:14px">
    <div class="psec" style="margin:0 0 6px"><h3>📈 آخر تقرير</h3><a class="pbtn" style="background:#ffedd5" href="#/parent-reports">عرض الكل ‹</a></div>
    <p style="margin:0;color:#9a3412">أداء أبنائك حسب المواد ${avg!=null?`• <b style="color:#9a3412">المعدل العام ${esc(avg)}%</b>`:''}</p>
    ${subjects.length?`<div class="pchart">${subjects.slice(0,6).map(s=>`<div class="pcol"><b>${esc(s.score)}%</b><div class="bar" style="height:${Math.max(8,Math.min(100,Number(s.score)||0)*1.15)}px"></div><small>${esc(s.subject||s.name||'مادة')}</small></div>`).join('')}</div>`
      :'<p style="color:#9a3412;margin:16px 0 4px">لا تقارير مواد بعد — ستظهر هنا درجات أبنائك الحقيقية بعد ربطهم وحضور حصصهم.</p>'}
    <p style="margin:12px 0 0"><a class="pbtn gold" href="https://wa.me/201020423446?text=${encodeURIComponent('أطلب تقرير تقدم ابني من أكاديمية يلا نتعلم')}">إرسال التقرير واتساب</a></p>
  </section>

  <div class="pgrid2">
    <section class="pcard"><div class="ic">👛</div><b style="font-size:19px;color:#7c2d12">الدفع والمحفظة</b>
      <p style="color:#9a3412">${wallet!=null?'رصيدك / حصصك: '+esc(wallet):'تابع باقات أبنائك ومدفوعاتك'}${due?'<br>الاستحقاق القادم: '+esc(due):''}</p>
      <a class="pbtn gold" href="#/wallet">ادفع الآن</a> <a class="pbtn" style="background:#ffedd5" href="#/pricing">الباقات</a></section>
    <section class="pcard"><div class="ic">💬${unread?`<span class="cnt">${unread}</span>`:''}</div><b style="font-size:19px;color:#7c2d12">رسائل المعلمين</b>
      <p style="color:#9a3412">${unread?'لديك '+unread+' إشعارات جديدة':'راسل معلمي أبنائك واحجز اجتماعاً'}</p>
      <button class="pbtn" style="background:#ffedd5" onclick="document.getElementById('pmsg').hidden=false;document.getElementById('pmsgText').focus()">فتح الرسائل ‹</button></section>
  </div>

  <section class="pcard" id="pmsg" hidden style="margin-top:14px">
    <b style="color:#7c2d12">✉️ رسالة / طلب اجتماع مع معلم ابنك</b>
    <input class="pinput" id="pmsgTeacher" placeholder="اسم المعلم أو المادة">
    <textarea class="pinput" id="pmsgText" rows="3" placeholder="اكتب رسالتك أو موعد الاجتماع المطلوب..."></textarea>
    <button class="pbtn gold" onclick="sendParentMessage()">إرسال الطلب</button>
    <a class="pbtn" style="background:#dcfce7" href="https://wa.me/201020423446?text=${encodeURIComponent('أطلب اجتماعاً مع معلم ابني في أكاديمية يلا نتعلم')}">واتساب الأكاديمية</a>
    <p id="pmsgOut" style="color:#9a3412"></p>
  </section>

  <section class="pcard" id="children" style="margin-top:14px">
    <b style="font-size:20px;color:#7c2d12">👨‍👩‍👧 أبنائي المرتبطون</b>
    ${children.length?children.map(c=>`<div class="pchild"><img src="${esc(c.photoUrl||'assets/student.jpg')}" alt="طالب أكاديمية يلا نتعلم" loading="lazy" decoding="async"><div style="flex:1"><b>${esc(c.name||'ابني')}</b><div style="color:#9a3412">${esc(c.grade||'')}${c.code?' • كود '+esc(c.code):''}</div></div><a class="pbtn" style="background:#ffedd5" href="#/parent-reports">التقرير</a></div>`).join('')
      :'<p style="color:#9a3412">لا أبناء مرتبطون بعد. اربط ابنك بكوده الشخصي لتظهر تقاريره وجدوله هنا.</p>'}
    ${pendingLinks?`<p style="color:#f97316">⏳ ${pendingLinks} طلب ربط بانتظار تأكيد الإدارة</p>`:''}
    <input class="pinput" id="childCode" placeholder="كود الطالب الشخصي">
    <button class="pbtn gold" onclick="linkChildParent()">ربط ابني بالكود</button>
    <p id="linkOut" style="color:#9a3412"></p>
  </section>

  <div class="pgrid2" style="margin-top:14px">
    <section class="pcard">${referralCode?qrSvg(invite,150):'<p>جارٍ تجهيز كودك…</p>'}
      <b style="display:block;font-size:19px;color:#7c2d12;margin-top:8px">QR الخاص بي</b>
      <p style="color:#9a3412">للحضور والتحقق السريع ودعوة أولياء الأمور</p>
      <button class="pbtn" style="background:#ffedd5" onclick="navigator.clipboard&&navigator.clipboard.writeText('${invite}');this.textContent='نُسخ الرابط ✓'">نسخ الرابط 🔗</button></section>
    <section class="pcard"><div class="ic">🏆</div><b style="font-size:19px;color:#7c2d12">شاراتي</b>
      <p style="color:#9a3412">${badges.length?'حصلت على '+badges.length+' شارات':'شاراتك المكتسبة تظهر هنا من حسابك الحقيقي'}</p>
      <div style="font-size:30px">${badges.length?badges.map(()=> '🏅').join(' '):'🎖️ 🏅 ⭐'}</div>
      <a class="pbtn" style="background:#ffedd5" href="#/achievements">كل الشارات ‹</a></section>
  </div>

  <p style="text-align:center;margin-top:18px"><button class="pbtn" style="background:#fff;border:1px solid #fed7aa" onclick="logout()">⇄ تبديل الحساب</button></p>
  </main>
  <nav class="pbottom">
    <a class="on" href="#/dashboard"><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><path d='M3 10.6 12 3l9 7.6'/><path d='M5.2 9.4V21h13.6V9.4'/></svg>الرئيسية</a>
    <a href="javascript:void(0)" onclick="document.getElementById('children').scrollIntoView({behavior:'smooth'})"><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><path d='M16 19.5V18a3.6 3.6 0 0 0-3.6-3.6H7.6A3.6 3.6 0 0 0 4 18v1.5'/><circle cx='10' cy='8' r='3.6'/><path d='M20 19.5V18a3.6 3.6 0 0 0-2.6-3.5'/><path d='M15.4 4.6a3.6 3.6 0 0 1 0 6.9'/></svg>أبنائي</a>
    <a href="#/schedule"><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><rect x='3' y='5' width='18' height='16' rx='2.5'/><path d='M8 3v4M16 3v4M3 11h18'/></svg>جدول الحصص</a>
    <a href="#/notifications"><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><path d='M20.5 11.8a7.7 7.7 0 0 1-7.7 7.7H8.4L4 22.3v-3.9a7.7 7.7 0 0 1-1-3.9 7.7 7.7 0 0 1 7.7-7.7h2.1a7.7 7.7 0 0 1 7.7 7z'/></svg>الرسائل</a>
    <a href="#/profile"><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><circle cx='12' cy='8' r='4'/><path d='M4.5 21a7.5 7.5 0 0 1 15 0'/></svg>حسابي</a>
  </nav>`;

  window.linkChildParent=async()=>{
    const code=document.getElementById('childCode').value.trim();
    const out=document.getElementById('linkOut');
    if(!code){out.textContent='اكتب كود الطالب أولاً';return}
    try{await api('/data/create',{collection:'parentLinkRequests',data:{studentCode:code}});
      out.textContent='أُرسل طلب الربط للإدارة للتأكيد ✓ وسيظهر ابنك هنا بعد الاعتماد';}
    catch{out.textContent='تعذر إرسال الطلب الآن — تأكد من الإنترنت وحاول مرة أخرى'}
  };
  window.sendParentMessage=async()=>{
    const out=document.getElementById('pmsgOut');
    const text=document.getElementById('pmsgText').value.trim();
    if(!text){out.textContent='اكتب رسالتك أولاً';return}
    try{await api('/data/create',{collection:'parentMessages',data:{teacher:document.getElementById('pmsgTeacher').value.trim(),message:text}});
      out.textContent='أُرسلت رسالتك للإدارة والمعلم ✓';document.getElementById('pmsgText').value='';}
    catch{out.textContent='تعذر الإرسال الآن — جرّب واتساب الأكاديمية'}
  };
  window.changeParentPhoto=async input=>{
    const f=input.files[0];if(!f)return;
    if(!/^image\//.test(f.type)){ynToast('اختر ملف صورة من فضلك');return}
    try{
      const bmp=await createImageBitmap(f).catch(()=>null);
      let src=bmp,w=bmp?.width,h=bmp?.height;
      if(!bmp){src=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=URL.createObjectURL(f)});w=src.naturalWidth;h=src.naturalHeight}
      const scale=Math.min(1,640/Math.max(w,h));
      const c=document.createElement('canvas');c.width=Math.round(w*scale);c.height=Math.round(h*scale);
      c.getContext('2d').drawImage(src,0,0,c.width,c.height);
      let blob=null;
      for(const q of [0.85,0.75,0.65,0.55]){blob=await new Promise(r=>c.toBlob(r,'image/jpeg',q));if(blob&&(blob.size<300000||q===0.55))break}
      const preview=URL.createObjectURL(blob);
      const img=document.getElementById('parentPhoto');if(img)img.src=preview;
      const form=new FormData();
      form.append('file',blob,'profile.jpg');form.append('fileName','profile.jpg');
      form.append('contentType','image/jpeg');form.append('purpose','profile');
      const token=await user.getIdToken();
      const r=await fetch(WORKER+'/files/upload',{method:'POST',headers:{Authorization:'Bearer '+token},body:form});
      const d=await r.json().catch(()=>({}));
      if(!r.ok)throw new Error(d.error||('HTTP '+r.status));
      ynToast('أُرسلت صورتك للإدارة، وستظهر بعد الموافقة ✓');
    }catch(e){console.error(e);ynToast('تعذر رفع الصورة الآن ['+(e&&e.message||e)+'] — صوّر الرسالة دي وابعتها للإدارة')}
  };
}
