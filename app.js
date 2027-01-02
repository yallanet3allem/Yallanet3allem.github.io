import{initializeApp}from'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import{getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,GoogleAuthProvider,signInWithPopup,signInWithRedirect,getRedirectResult,signOut,sendPasswordResetEmail}from'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import{getFirestore,initializeFirestore,persistentLocalCache,persistentMultipleTabManager,doc,getDoc,collection,getDocs,query,where,orderBy,limit}from'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import{qrSvg}from'./qr.js?v=20270102-walletorange2';
const VERSION='20270102-walletorange2';
const firebaseConfig={"apiKey": "AIzaSyAJsTpMH66oeC2Yf2DkUkX3szYW2PFttCc", "authDomain": "yalla-net3allem-app.firebaseapp.com", "projectId": "yalla-net3allem-app", "storageBucket": "yalla-net3allem-app.firebasestorage.app", "messagingSenderId": "742810902275", "appId": "1:742810902275:android:8d9f6edc07a9ba6227d336"};
const fb=initializeApp(firebaseConfig),auth=getAuth(fb);let db;try{db=initializeFirestore(fb,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})})}catch(e){db=getFirestore(fb)}
const WORKER='https://yalla-netaalam-api.yalla-net3allem-app.workers.dev';
const $=s=>document.querySelector(s),app=$('#app');
let authReady=false,bootDone=false;
function bootSkeleton(){app.innerHTML='<main class="yn-boot-skel" aria-busy="true" aria-label="جارٍ فتح الأكاديمية"><i></i></main>'}
if(window.__ynBootHold){bootSkeleton();document.documentElement.classList.remove('yn-boot-hold')}
const setHint=v=>{try{localStorage.setItem('yn-session-hint',v)}catch{}};
const PROFILE_CACHE_FIELDS=['role','status','name','fullName','displayName','firstName','lastName','grade','subject','country','points','studentCode','referralCode','photoUrl','photoURL','bio','pendingBio','photoStatus','bioStatus','badges','certificatesCount','level','badge','experienceYears','lessonsCount','pricePerLesson','currency'];
function cacheProfile(){try{if(user&&profile){const o={};for(const k of PROFILE_CACHE_FIELDS)if(profile[k]!==undefined)o[k]=profile[k];localStorage.setItem('yn-profile-cache',JSON.stringify({uid:user.uid,at:Date.now(),profile:o}))}}catch{}}
function cachedProfile(uid){try{const c=JSON.parse(localStorage.getItem('yn-profile-cache')||'null');if(c&&c.uid===uid&&Date.now()-c.at<6048e5)return c.profile}catch{}return null}
function clearProfileCache(){try{localStorage.removeItem('yn-profile-cache')}catch{}}
let user=null,profile=null,roleSel='student',siteSet=null;
const roles={student:['طالب','أتعلم وأطوّر مهاراتي','assets/student.jpg'],teacher:['معلم','أعلّم وألهم الطلاب','assets/teacher.jpg'],parent:['ولي أمر','أتابع تقدم أبنائي','assets/parent.jpg'],agent:['وكيل تعليمي','أساعد الطلاب على التعلم','assets/agent.jpg']};
const feat=k=>siteSet?.features?.[k]!==false;
async function loadSettings(){try{const c=JSON.parse(localStorage.getItem('yn-site-settings')||sessionStorage.getItem('yn-site-settings')||'null');if(c&&Date.now()-c.at<864e5)siteSet=c.data}catch{}
const apply=()=>{if(siteSet?.bannerText&&!document.querySelector('.sitebanner')){const b=document.createElement('div');b.className='sitebanner';b.style.cssText='background:#8a5a12;color:#fff;text-align:center;padding:10px;font-weight:700';b.textContent=siteSet.bannerText;document.body.prepend(b)}try{window.ynInitAnalytics&&window.ynInitAnalytics(siteSet||{})}catch(e){}if(!feat('installPopup'))document.querySelector('#installPopup')?.remove()};
apply();
try{const d=await Promise.race([getDoc(doc(db,'siteSettings','main')),new Promise((_,rej)=>setTimeout(()=>rej(new Error('settings-timeout')),2500))]);if(d.exists()){siteSet=d.data();try{localStorage.setItem('yn-site-settings',JSON.stringify({at:Date.now(),data:siteSet}))}catch{}apply()}}catch{}}
async function api(path,body){let method=body?'POST':'GET',payload=body;
if(body&&typeof body==='object'&&'method'in body&&Object.keys(body).every(k=>k==='method'||k==='body')){method=body.method||method;payload=body.body}
const send=async force=>{const h={'Content-Type':'application/json'};if(user){try{h.Authorization='Bearer '+await user.getIdToken(!!force)}catch{}}return fetch(WORKER+path,{method,headers:h,body:payload?JSON.stringify(payload):undefined})};
let r=await send(false);if(r.status===401&&user)r=await send(true);
let d={};try{d=await r.json()}catch{}if(!r.ok)throw Object.assign(new Error(d.message||d.error||('HTTP '+r.status)),{code:d.error,status:r.status});return d}
const ctx=()=>({app,header,footer,user,profile,db,auth,WORKER,esc,api,roles,VERSION,profilePercent,qrSvg});
const moduleCache=new Map();
function loadModule(name){if(!moduleCache.has(name))moduleCache.set(name,import('./'+name+'.js?v='+VERSION).catch(e=>{moduleCache.delete(name);throw e}));return moduleCache.get(name)}
let navSeq=0,lastRouteSig='',restoreScroll=false;const scrollMemory=new Map();let currentHash=location.hash||'#/';
function navSkeleton(title='جارٍ فتح الصفحة…'){app.innerHTML=header()+`<main class="wrap" aria-busy="true"><h1>${title}</h1><div class="yn-skel"></div><div class="grid"><div class="yn-skel"></div><div class="yn-skel"></div><div class="yn-skel"></div></div></main>`+footer()}
async function openModule(name,fn,title,fallback){const seq=navSeq;if(!moduleCache.has(name))navSkeleton(title);try{const m=await loadModule(name);if(seq!==navSeq)return;await fn(m)}catch(e){if(seq===navSeq&&fallback)fallback(e)}}
const routeModule=h=>h.startsWith('#/community')?'community':h.startsWith('#/admin')?'admin':h.startsWith('#/parent-reports')||h.startsWith('#/country/')||h.startsWith('#/push')||h.startsWith('#/test-center')?'dev':['#/schedule','#/teacher-tools','#/homework','#/exams','#/profile','#/services'].some(x=>h.startsWith(x))?'services':null;
function prefetchRoute(h){const name=routeModule(h||'');if(name&&!navigator.connection?.saveData)loadModule(name).catch(()=>{})}
document.addEventListener('pointerover',e=>{const a=e.target.closest?.('a[href^="#/"]');if(a)prefetchRoute(a.getAttribute('href'))},{passive:true});
document.addEventListener('focusin',e=>{const a=e.target.closest?.('a[href^="#/"]');if(a)prefetchRoute(a.getAttribute('href'))});
const toast=m=>{const t=document.createElement('div');t.className='toast';t.textContent=m;document.body.append(t);setTimeout(()=>t.remove(),3500)};
window.toast=toast;if(!window.ynToast)window.ynToast=toast;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function profilePercent(p=profile){if(!p)return 0;const checks=[p.name,p.phone,p.country,(p.subject||p.grade),(p.photoUrl||p.photoURL||p.photoFileId),p.bio];if(['teacher','agent'].includes(p.role))checks.push(p.videoUrl,(p.idFrontPrivate&&p.idBackPrivate));return Math.round(checks.filter(Boolean).length/checks.length*100)}
const inviteLink=()=>location.origin+location.pathname+'#/register?ref='+encodeURIComponent(profile?.referralCode||'');
let referralPromise=null;async function ensureReferral(){if(!user||!profile)return false;const need=!profile.referralCode||(profile.role==='student'&&!profile.studentCode)||!(profile.name||profile.displayName||profile.fullName)||profile.points===100;if(!need)return false;if(referralPromise)return referralPromise;referralPromise=(async()=>{try{const d=await api('/auth/ensure-referral',{});profile={...profile,...(d.profilePatch||{}),...(d.referralCode?{referralCode:d.referralCode}:{})};cacheProfile();return true}catch{return false}finally{referralPromise=null}})();return referralPromise}
function referralInBackground(){ensureReferral().then(changed=>{if(changed&&authReady&&(location.hash||'#/').startsWith('#/dashboard'))route(true)}).catch(()=>{})}
function header(){return `<header class="top"><a class="logo" href="#/"><img src="assets/logo.png" alt="شعار أكاديمية يلا نتعلم" loading="eager" decoding="async" width="256" height="335"><span class="logo-txt">أكاديمية <span>يلا نتعلم</span></span></a><nav aria-label="التنقل الرئيسي">${[['teachers','#/teachers','المعلمون'],['freeLessons','#/free-lessons','دروس مجانية'],['games','#/games','الألعاب'],['store','#/store','متجر الملازم'],['community','#/community','المجتمع'],['pricing','#/pricing','الباقات']].filter(x=>feat(x[0])).map(x=>`<a href="${x[1]}">${x[2]}</a>`).join('')}</nav><span style="flex:1"></span>${user?`<a class="btn" href="#/dashboard">حسابي</a>`:`<a class="btn ghost" href="#/login">تسجيل الدخول</a><a class="btn" href="#/register">إنشاء حساب</a>`}</header>`}
function footer(){const fl=[['sa','🇸🇦','السعودية'],['ae','🇦🇪','الإمارات'],['kw','🇰🇼','الكويت'],['qa','🇶🇦','قطر'],['bh','🇧🇭','البحرين'],['om','🇴🇲','عُمان']];return `<footer class="yn-footer" role="contentinfo"><div class="yn-fwave"></div><div class="yn-fwrap"><div class="yn-fbrand"><img src="assets/footer-emblem.jpg" alt="شعار أكاديمية يلا نتعلم" loading="lazy" decoding="async"><div><small>أكاديمية</small><b><span>يلا</span> نتعلم</b><em>نتعلم بمتعة ونبني جيلاً واثقاً ومبدعاً</em></div></div><p class="yn-fdesc">منصة تعليمية عربية تدعم أبناءنا في الخليج بتعليم ممتع وتفاعلي من الصف الأول حتى الثانوي.</p><a class="yn-fwa" href="https://wa.me/201020423446" target="_blank" rel="noopener"><span class="yn-fwa-ic">✆</span><span><b>تواصل معنا عبر واتساب</b><small>رد سريع • من الأحد إلى الخميس</small></span><i>‹</i></a><div class="yn-fcols"><nav><h4>روابط سريعة</h4><a href="#/">⌂ الرئيسية</a><a href="#/about">من نحن</a><a href="#/teachers">دوراتنا التعليمية</a><a href="#/free-lessons">الدروس المجانية</a><a href="#/trial">حصة تجريبية</a></nav><nav><h4>خدماتنا</h4><a href="#/teachers">حصص تأسيسية</a><a href="#/parent-reports">متابعة مستمرة</a><a href="#/exams">اختبارات إلكترونية</a><a href="#/parent-reports">تقارير للأهل</a><a href="#/schedule">حصص فردية وجماعية</a></nav></div><div class="yn-fgulf"><span>نتواجد في دول الخليج</span><div>${fl.map(f=>`<a href="#/country/${f[0]}"><i>${f[1]}</i>${f[2]}</a>`).join('')}</div></div><p class="yn-fcontact">واتساب <a href="https://wa.me/201020423446" dir="ltr">+201020423446</a></p></div><div class="yn-fbottom"><p>© أكاديمية يلا نتعلم. جميع الحقوق محفوظة.</p><p><a href="#/privacy">سياسة الخصوصية</a> • <a href="#/login-policy">سياسة تسجيل الدخول</a> • <a href="#/terms">الشروط والأحكام</a> • <a href="#/delete-account">حذف الحساب</a> • <a href="https://wa.me/201020423446">اتصل بنا</a></p></div></footer>`}
function landing(){
const feats=[['assets/feat-live-v2.jpg','حصص مباشرة','تفاعلية'],['assets/feat-reports-v2.jpg','تقارير دورية','لولي الأمر'],['assets/feat-teachers-v3.jpg','معلمون معتمدون','خبرة وخليجيون'],['assets/feat-follow-v3.jpg','متابعة مستمرة','أداء الطالب']];
const subs=[['الرياضيات','من الصف الأول للثانوية','assets/sub-math-v2.jpg'],['اللغة العربية','قراءة وكتابة وإملاء','assets/sub-arabic-v2.jpg'],['اللغة الإنجليزية','محادثة وقواعد','assets/sub-english-v2.jpg'],['العلوم','أحياء وكيمياء وفيزياء','assets/sub-science-v2.jpg'],['الحاسب الآلي','برمجة وتفكير منطقي','assets/sub-computer-v2.jpg'],['التربية الإسلامية','قرآن وسيرة وفقه','assets/sub-islamic-v2.jpg'],['مهارات','رسم وخط ونشاط','assets/sub-skills-v2.jpg']];
app.innerHTML=header()+`<main class="wrap uni">
<section class="uni-hero"><div class="uni-txt"><span class="uni-pill">✦ منصة تعليمية عربية</span><h1>نتعلم بمتعة...<br><span>ونتفوق بثقة</span></h1><p>حصص تفاعلية مباشرة لطلاب الحضانة حتى الثانوية، مع معلمين معتمدين ومتابعة مستمرة لولي الأمر.</p><p><a class="btn uni-btn" href="#/trial">احجز حصة تجريبية مجاناً ←</a></p><p class="uni-free">✓ أول حصة مجانية 100% بدون التزام</p><p><a class="btn ghost" href="#/register">سجل الآن</a> <a class="btn ghost" href="#/login">تسجيل الدخول</a></p></div><div class="uni-img"><img src="assets/uni-hero.jpg" alt="أم وطالب يتعلم عن بعد في أكاديمية يلا نتعلم" loading="eager" fetchpriority="high" decoding="async"><span class="uni-chip c1">⭐ نتائج ممتازة</span><span class="uni-chip c2">🛡️ معلمون معتمدون</span></div></section>
<section class="uni-feats">${feats.map(f=>`<div><img src="${f[0]}" alt="أيقونة ${f[1]} ثلاثية الأبعاد" loading="lazy" decoding="async"><b>${f[1]}</b><small>${f[2]}</small></div>`).join('')}</section>
<section class="sec"><div class="row uni-row"><h2>المواد الدراسية</h2><a href="#/teachers">عرض الكل ‹</a></div><div class="uni-subs">${subs.map(s=>`<a href="#/teachers"><img src="${s[2]}" alt="أيقونة ${s[0]} ثلاثية الأبعاد" loading="lazy" decoding="async"><b>${s[0]}</b><small>${s[1]}</small></a>`).join('')}<a class="uni-more" href="#/teachers"><span>＋</span><b>والمزيد...</b><small>مواد أخرى</small></a></div></section>
<section class="sec"><div class="row uni-row"><h2>معلمونا المتميزون</h2><a href="#/teachers">عرض الكل ‹</a></div><div id="uniTeachers" class="uni-teachers"><div class="card">جارٍ تحميل المعلمين المعتمدين…</div></div></section>
<section class="sec"><div class="row uni-row"><h2>باقات مرنة تناسب الجميع</h2><a href="#/pricing">مقارنة الباقات ‹</a></div><div id="uniPacks" class="grid"><div class="card">جارٍ تحميل الباقات…</div></div></section>
<section class="uni-trial"><img src="assets/uni-trial.jpg" alt="حصة تجريبية مجانية في أكاديمية يلا نتعلم" loading="lazy" decoding="async"><div><span class="uni-pill">🎁 عرض خاص</span><h2>جرّب أول حصة مجاناً 100%</h2><p>تعرّف على أسلوبنا ومعلمينا وحدد مستوى ابنك.</p><a class="btn ghost" href="#/trial">احجز حصتك الآن ‹</a></div></section>
<section class="sec sp-sec"><div class="sp-head"><h2>بوابات <span>الأكاديمية</span></h2><p>اختر بوابتك وابدأ رحلة التعلم</p></div><div class="sp-search"><span>🔍</span><input oninput="var q=this.value.trim();document.querySelectorAll('#spGrid .sp-card').forEach(function(c){c.style.display=c.dataset.name.includes(q)?'':'none'})" id="spSearch" type="search" placeholder="ابحث في الأكاديمية..." aria-label="ابحث في الأكاديمية"><button type="button" onclick="document.getElementById('spSearch').focus()">تصنيف ⚙</button></div><div class="sp-grid" id="spGrid"><a class="sp-card" data-name="المجتمع" href="#/community"><img src="assets/portal-community-v3.jpg" alt="المجتمع" loading="lazy" decoding="async"><b>المجتمع</b><small>تواصل وشارك مع زملائك</small><span class="sp-arrow">‹</span></a><a class="sp-card" data-name="المعلمون" href="#/teachers"><img src="assets/portal-teachers-v3.jpg" alt="المعلمون" loading="lazy" decoding="async"><b>المعلمون</b><small>تعرّف على نخبة المعلمين</small><span class="sp-arrow">‹</span></a><a class="sp-card" data-name="دروس مجانية" href="#/free-lessons"><img src="assets/portal-free-v3.jpg" alt="دروس مجانية" loading="lazy" decoding="async"><b>دروس مجانية</b><small>تعلم بلا حدود</small><span class="sp-arrow">‹</span></a><a class="sp-card" data-name="الألعاب التعليمية" href="#/games"><img src="assets/portal-games-v3.jpg" alt="الألعاب التعليمية" loading="lazy" decoding="async"><b>الألعاب التعليمية</b><small>العب وتعلّم بمتعة</small><span class="sp-arrow">‹</span></a><a class="sp-card" data-name="متجر الملازم" href="#/store"><img src="assets/portal-store-v3.jpg" alt="متجر الملازم" loading="lazy" decoding="async"><b>متجر الملازم</b><small>ملخصات وأدوات للدراسة</small><span class="sp-arrow">‹</span></a><a class="sp-card" data-name="المساعد الذكي" href="#/assistant"><img src="assets/portal-ai-v3.jpg" alt="المساعد الذكي" loading="lazy" decoding="async"><b>المساعد الذكي</b><small>اسأل واحصل على إجابات فورية</small><span class="sp-arrow">‹</span></a></div><a class="sp-banner" href="#/free-lessons" aria-label="تعلّم اليوم، اصنع غداً أفضل — اكتشف الآن"><span class="sp-banner-text"><b>تعلّم اليوم، اصنع غداً أفضل</b><small>محتوى جديد كل أسبوع</small></span><em>اكتشف الآن ‹</em><span class="sp-banner-icon" aria-hidden="true">🏆</span></a></section>
</main><nav class="bottomnav uni-nav"><a class="on" href="#/">${NAVIC.home} الرئيسية</a><a href="#/teachers">${NAVIC.book} المواد</a><a class="uni-center" href="#/trial" aria-label="حصة مجانية"><svg class='yt-ic' viewBox='0 0 48 34' aria-hidden='true' focusable='false'><rect x='1' y='2' width='46' height='30' rx='9' fill='#f97316'/><path d='M20 10.5v13l11-6.5z' fill='#fff'/></svg><small>حصة مجانية</small></a><a href="#/teachers">${NAVIC.users} المعلمون</a><a href="#/dashboard">${NAVIC.user} حسابي</a></nav>`+footer();
publicGet('/public/teachers').then(d=>{const el=document.querySelector('#uniTeachers');if(!el)return;const t=(d.teachers||[]).slice(0,3);el.innerHTML=t.length?t.map(x=>`<a class="uni-teacher" href="#/teachers"><img src="${esc(x.photoUrl||x.photoURL||'assets/teacher.jpg')}" alt="صورة معلم في أكاديمية يلا نتعلم" loading="lazy" decoding="async"><div><b>${esc(x.name||'معلم يلا نتعلم')}</b><small>${esc(x.subject||'')}</small><small>${x.rating?'⭐ '+esc(x.rating):'معلم معتمد ✓'}</small></div></a>`).join(''):'<div class="card">المعلمون المعتمدون يظهرون هنا فور اعتمادهم من الإدارة.</div>'}).catch(()=>{const el=document.querySelector('#uniTeachers');if(el)el.innerHTML='<div class="card">المعلمون المعتمدون يظهرون هنا فور اعتمادهم من الإدارة.</div>'});
publicGet('/public/packages').then(d=>{const el=document.querySelector('#uniPacks');if(!el)return;const p=d.packages||[];el.innerHTML=p.length?p.slice(0,2).map(x=>packageCard(x)).join(''):'<div class="card">لا باقات منشورة بعد — ستظهر هنا فور نشرها من الإدارة، والأسعار تظهر بعد تسجيل الدخول.</div>'}).catch(()=>{});
}
let regRef='',regDraft={},authBusy=false;
const authMsg=t=>{const m=$('#msg');if(m){m.textContent=t;m.style.cssText='color:#b91c1c;font-weight:800;background:#fef2f2;border:1px solid #fecaca;border-radius:12px;padding:10px 12px;text-align:center';try{m.scrollIntoView({behavior:'smooth',block:'center'})}catch{}}try{toast(t)}catch{}};
const validPhone=v=>/^\+?[0-9\s-]{7,18}$/.test(String(v||'').trim());
const validEmail=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v||'').trim());
function loginForm(){return `<div class="card" style="margin-top:14px"><label>الإيميل<input id="email" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="الإيميل" onkeydown="if(event.key==='Enter')doLogin()"></label><label>كلمة السر<input id="pass" type="password" autocomplete="current-password" placeholder="كلمة السر" onkeydown="if(event.key==='Enter')doLogin()"></label><button id="loginBtn" class="btn" style="width:100%" onclick="doLogin()">تسجيل الدخول</button><p id="msg" class="muted" aria-live="polite"></p><p style="text-align:center">أو</p><button class="btn ghost google-btn" style="width:100%;display:flex;align-items:center;justify-content:center;gap:10px" onclick="doGoogle('login')"><span aria-hidden="true" style="font-weight:900;font-size:20px;background:linear-gradient(90deg,#4285f4,#ea4335,#fbbc05,#34a853);-webkit-background-clip:text;background-clip:text;color:transparent">G</span>المتابعة بحساب جوجل</button><p><a href="#" onclick="forgot(event)">نسيت كلمة السر؟</a> • ليس لديك حساب؟ <a href="#/register">إنشاء حساب جديد</a></p><p>أو ادخل برقم واتساب: <a href="https://wa.me/201020423446">طلب تأكيد الهوية من الإدارة</a></p><p class="muted">بدخولك توافق على <a href="#/login-policy">سياسة تسجيل الدخول والأمان</a> و<a href="#/privacy">سياسة الخصوصية</a> و<a href="#/terms">الشروط والأحكام</a>.</p><p id="msg" class="muted"></p></div>`}
function login(){app.innerHTML=header()+`<main class="wrap" style="max-width:760px"><h1>تسجيل الدخول</h1><p>مرحباً بعودتك! اختر نوع حسابك وسجل دخولك لمتابعة التعلم</p><h3 style="color:#b8860b">اختر نوع الحساب</h3><div class="roles">${Object.entries(roles).map(([k,v])=>`<div class="role ${roleSel===k?'sel':''}" onclick="pickRole('${k}')"><img src="assets/login-role-${k}-soft3d-v1.jpg" alt="أيقونة ${v[0]} في أكاديمية يلا نتعلم" loading="lazy" decoding="async"><b>${v[0]} ${roleSel===k?'✓':''}</b><div class="muted">${v[1]}</div></div>`).join('')}</div>${loginForm()}</main>`}
window.pickRole=k=>{const e=$('#email')?.value||'',pw=$('#pass')?.value||'';roleSel=k;login();if($('#email'))$('#email').value=e;if($('#pass'))$('#pass').value=pw};
let profileLoadFailed=false;
async function loadProfile(u){profile=null;profileLoadFailed=false;if(!u)return null;user=u;const cached=cachedProfile(u.uid);
const fromWorker=(async()=>{try{const d=await api('/auth/me',{});return d&&'profile'in d?d.profile:undefined}catch{return undefined}})();
const fromDb=(async()=>{try{const s=await getDoc(doc(db,'users',u.uid));return s.exists()?s.data():null}catch{return undefined}})();
const first=await Promise.race([fromWorker,fromDb,new Promise(res=>setTimeout(()=>res('slow'),9000))]);
if(first==='slow'||first===undefined){
  const second=await Promise.race([Promise.allSettled([fromWorker,fromDb]).then(rs=>{for(const r of rs)if(r.status==='fulfilled'&&r.value!==undefined)return r.value;return undefined}),new Promise(res=>setTimeout(()=>res('slow'),6000))]);
  if(second==='slow'||second===undefined){profileLoadFailed=true;profile=cached||null;if(profile)cacheProfile();return profile}
  profile=second;
}else profile=first;
if(profile)cacheProfile();return profile}
async function afterAuth(u,expectedRole){
  authReady=true;user=u;await loadProfile(u);
  if(!profile&&profileLoadFailed){await loadProfile(u)}
  if(!profile&&profileLoadFailed){authMsg('تم تسجيل دخولك، لكن تعذر تحميل ملفك الآن بسبب الاتصال. اضغط «تسجيل الدخول» مرة أخرى.');return}
  if(!profile){location.hash='#/complete-profile';route();return}
  if(expectedRole&&profile.role!=='admin'&&profile.role!==expectedRole){
    roleSel=profile.role;
    setTimeout(()=>toast(`دخلت بحسابك المسجل كـ«${roles[profile.role]?.[0]||profile.role}»`),350);
  }
  setHint('in');cacheProfile();authReady=true;referralInBackground();
  history.replaceState(null,'','#/dashboard');route(true);
}
window.doLogin=async()=>{
  if(authBusy)return;
  const email=String($('#email')?.value||'').trim().replace(/\s+/g,'').toLowerCase(),pass=$('#pass')?.value||'';
  if($('#email'))$('#email').value=email;
  if(!validEmail(email))return authMsg('اكتب إيميلاً صحيحاً كاملاً، مثل name@example.com');
  if(!pass)return authMsg('اكتب كلمة السر.');
  authBusy=true;
  const btn=$('#loginBtn');if(btn){btn.disabled=true;btn.textContent='جارٍ تسجيل الدخول…';btn.style.opacity='.65'}
  const m0=$('#msg');if(m0){m0.textContent='جارٍ تسجيل الدخول وتحميل صفحتك…';m0.style.cssText='color:#9a3412;font-weight:800;background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;padding:10px 12px;text-align:center'}
  try{const c=await Promise.race([signInWithEmailAndPassword(auth,email,pass),new Promise((_,rej)=>setTimeout(()=>rej(Object.assign(new Error('timeout'),{code:'auth/network-request-failed'})),25000))]);await afterAuth(c.user,roleSel)}
  catch(e){
    const code=String(e?.code||'');
    authMsg(code.includes('invalid-credential')||code.includes('wrong-password')||code.includes('user-not-found')?'الإيميل أو كلمة السر غير صحيحة. تأكد منهما، أو اضغط «نسيت كلمة السر؟» لاستعادتها.'
      :code.includes('invalid-email')?'الإيميل غير صحيح. اكتبه كاملاً بدون مسافات.'
      :code.includes('too-many-requests')?'محاولات كثيرة متتالية. انتظر قليلاً ثم حاول مرة أخرى، أو استعد كلمة السر من «نسيت كلمة السر؟».'
      :code.includes('user-disabled')?'هذا الحساب معطّل. تواصل مع إدارة الأكاديمية على واتساب.'
      :code.includes('network-request-failed')?'تعذر الاتصال. تأكد من الإنترنت وحاول مرة أخرى.'
      :code.includes('operation-not-allowed')?'الدخول بالإيميل غير مفعّل من إعدادات Firebase. أخبر الإدارة.'
      :'تعذر الدخول الآن. تأكد من الإيميل وكلمة السر وحاول مرة أخرى.');
  }
  finally{authBusy=false;const b=$('#loginBtn');if(b){b.disabled=false;b.textContent='تسجيل الدخول';b.style.opacity=''}}
};
const googleErr=e=>{
  const c=String(e?.code||'');
  if(c.includes('unauthorized-domain'))return 'دخول جوجل غير مفعّل على نطاق الموقع بعد من إعدادات Firebase — أخبر الإدارة، أو ادخل بالإيميل وكلمة السر الآن.';
  if(c.includes('operation-not-allowed'))return 'تسجيل الدخول بجوجل غير مفعّل بعد من إعدادات Firebase — أخبر الإدارة، أو ادخل بالإيميل وكلمة السر الآن.';
  if(c.includes('popup-closed')||c.includes('cancelled-popup'))return 'أُغلقت نافذة جوجل قبل إتمام الدخول — حاول مرة أخرى.';
  if(c.includes('account-exists-with-different-credential'))return 'هذا الإيميل مسجل بطريقة دخول أخرى — ادخل بالإيميل وكلمة السر أولاً.';
  if(c.includes('network-request-failed'))return 'تعذر الاتصال بجوجل — تأكد من الإنترنت وحاول مرة أخرى.';
  if(c.includes('popup-blocked'))return 'المتصفح حجب نافذة جوجل — سنحوّلك لصفحة جوجل مباشرة.';
  return e?.message&&/[؀-ۿ]/.test(e.message)?e.message:'تعذر الدخول بجوجل، حاول مرة أخرى.';
};
const googleProvider=()=>{const pr=new GoogleAuthProvider();pr.setCustomParameters({prompt:'select_account'});auth.languageCode='ar';return pr};
function saveGoogleIntent(mode){try{sessionStorage.setItem('yn-google-intent',JSON.stringify({mode,role:roleSel,regDraft,regRef}))}catch{}}
function readGoogleIntent(){try{return JSON.parse(sessionStorage.getItem('yn-google-intent')||'null')}catch{return null}}
function clearGoogleIntent(){try{sessionStorage.removeItem('yn-google-intent')}catch{}}
async function finishGoogle(cUser,intent){
  authReady=true;user=cUser;
  if(intent?.role&&roles[intent.role])roleSel=intent.role;
  if(intent?.regDraft)regDraft={...regDraft,...intent.regDraft};
  if(intent?.regRef)regRef=intent.regRef;
  await loadProfile(cUser);
  if(profile){clearGoogleIntent();await afterAuth(cUser,roleSel);return}
  if(intent?.mode==='register'){
    const name=String(regDraft.name||cUser.displayName||'').trim();
    if(name.length<2||!validPhone(regDraft.phone)){location.hash='#/complete-profile';route();authMsg('أكمل اسمك ورقم واتساب حتى ننشئ ملفك في الأكاديمية.');return}
    const d=await api('/auth/register-profile',{name,role:roleSel,country:regDraft.country||'السعودية',grade:roleSel==='teacher'?'':(regDraft.grade||''),subject:roleSel==='teacher'?(regDraft.grade||''):'',phone:String(regDraft.phone).trim(),referralCode:regRef,under16:regDraft.age==='under16'});
    profile=d.profile;clearGoogleIntent();setHint('in');cacheProfile();authReady=true;
    try{window.ynTrack&&window.ynTrack('register',{method:'google'})}catch(e){}
    try{sessionStorage.removeItem('yn-ref')}catch{}
    history.replaceState(null,'','#/dashboard');route(true);return;
  }
  location.hash='#/complete-profile';route();
}
window.doGoogle=async mode=>{
  if(mode==='register'&&!$('#policy-agree')?.checked)return authMsg('وافق أولاً على الشروط وسياسة الخصوصية وسياسة تسجيل الدخول.');
  if(mode==='register'){
    saveRegDraft();
    if(roleSel==='student'&&regDraft.age==='under16')return authMsg('الطالب أقل من 16 سنة يسجّل له ولي الأمر بحساب ولي أمر، ثم يربطه بكوده.');
    if(String(regDraft.name||'').trim().length<2)return authMsg('اكتب الاسم الكامل قبل المتابعة بجوجل حتى نكمل ملفك.');
    if(!validPhone(regDraft.phone))return authMsg('اكتب رقم واتساب صحيحاً قبل المتابعة بجوجل حتى نكمل ملفك.');
  }
  const intent={mode,role:roleSel,regDraft:{...regDraft},regRef};
  saveGoogleIntent(mode);
  document.querySelectorAll('.google-btn').forEach(b=>{b.disabled=true;b.style.opacity='.65'});
  authBusy=true;
  try{
    const c=await signInWithPopup(auth,googleProvider());
    await finishGoogle(c.user,intent);
  }catch(e){
    const c=String(e?.code||'');
    if(c.includes('popup-blocked')||c.includes('operation-not-supported-in-this-environment')){
      authMsg(googleErr(e));
      try{await signInWithRedirect(auth,googleProvider());return}catch(e2){authMsg(googleErr(e2))}
    }else authMsg(googleErr(e));
  }finally{
    authBusy=false;
    document.querySelectorAll('.google-btn').forEach(b=>{b.disabled=false;b.style.opacity=''});
  }
};
async function handleGoogleRedirect(){
  const intent=readGoogleIntent();
  if(!intent)return false;
  try{
    const c=await getRedirectResult(auth);
    if(c?.user){authBusy=true;try{await finishGoogle(c.user,intent||{mode:'login',role:roleSel})}finally{authBusy=false}return true}
  }catch(e){
    clearGoogleIntent();
    location.hash=intent?.mode==='register'?'#/register':'#/login';route();authMsg(googleErr(e));return true;
  }
  return false;
}
window.forgot=async e=>{e.preventDefault();const email=$('#email').value.trim();if(!validEmail(email))return authMsg('اكتب إيميلك المسجل أولاً ثم اضغط «نسيت كلمة السر».');try{await sendPasswordResetEmail(auth,email);authMsg('أرسلنا رابط إعادة تعيين كلمة السر إلى إيميلك.')}catch{authMsg('تعذر إرسال رابط إعادة التعيين الآن.')}};
function saveRegDraft(){for(const id of['age','name','country','grade','email','phone'])regDraft[id]=$('#'+id)?.value??regDraft[id]??''}
async function register(){
  const q=new URLSearchParams(location.hash.split('?')[1]||'');
  const ref=q.get('ref')||q.get('teacher')||'';
  if(ref){regRef=ref;try{sessionStorage.setItem('yn-ref',ref)}catch{}}
  else if(!regRef){try{regRef=sessionStorage.getItem('yn-ref')||''}catch{}}
  let banner='';
  if(regRef){try{const r=await fetch(`${WORKER}/public/referral?code=${encodeURIComponent(regRef)}`);const d=await r.json();if(d.ok)banner=`<div class="card" style="background:#fff7ed">مسجّل بدعوة: <b>${esc(d.name||'أكاديمية يلا نتعلم')}</b> — كود الدعوة محفوظ وسيُربط بحسابك تلقائياً.</div>`}catch{}}
  const d=regDraft;
  app.innerHTML=header()+`<main class="wrap" style="max-width:760px"><h1>إنشاء حساب</h1>${banner}<div class="roles">${Object.entries(roles).map(([k,v])=>`<div class="role ${roleSel===k?'sel':''}" onclick="pickReg('${k}')"><img src="assets/login-role-${k}-soft3d-v1.jpg" alt="أيقونة ${v[0]} في أكاديمية يلا نتعلم" loading="lazy" decoding="async"><b>${v[0]}</b><div class="muted">${v[1]}</div></div>`).join('')}</div>
<div class="card" style="margin-top:14px"><b>خطوات التسجيل: ① الصفة والعمر ② البيانات ③ الحساب</b>${roleSel==='student'?`<label>العمر<select id="age"><option value="16plus" ${d.age!=='under16'?'selected':''}>16 سنة أو أكثر — أسجل بنفسي</option><option value="under16" ${d.age==='under16'?'selected':''}>أقل من 16 — يسجل ولي الأمر</option></select></label>`:'<input type="hidden" id="age" value="16plus">'}<label>الاسم الكامل<input id="name" value="${esc(d.name||'')}"></label><label>الدولة<select id="country">${['السعودية','قطر','الإمارات','الكويت','عُمان','البحرين','مصر'].map(c=>`<option ${d.country===c?'selected':''}>${c}</option>`).join('')}</select></label><label>${roleSel==='teacher'?'المادة':'الصف'}<input id="grade" value="${esc(d.grade||'')}"></label><label>الإيميل<input id="email" type="email" inputmode="email" autocomplete="email" value="${esc(d.email||'')}"></label><label>كلمة السر<input id="pass" type="password" autocomplete="new-password"></label><label>رقم واتساب<input id="phone" inputmode="tel" placeholder="+9665xxxxxxxx" value="${esc(d.phone||'')}"></label><button class="btn" style="width:100%" onclick="doRegister()">إنشاء الحساب</button> <button class="btn ghost google-btn" style="width:100%;margin-top:8px;display:flex;align-items:center;justify-content:center;gap:10px" onclick="doGoogle('register')"><span aria-hidden="true" style="font-weight:900;font-size:20px;background:linear-gradient(90deg,#4285f4,#ea4335,#fbbc05,#34a853);-webkit-background-clip:text;background-clip:text;color:transparent">G</span>المتابعة بحساب جوجل</button><label style="display:flex;gap:8px;align-items:flex-start;margin:12px 0"><input id="policy-agree" type="checkbox" style="width:auto;margin-top:5px"><span>أوافق على <a href="#/terms">الشروط والأحكام</a> و<a href="#/privacy">سياسة الخصوصية</a> و<a href="#/login-policy">سياسة تسجيل الدخول والأمان</a>.</span></label><p class="muted">${(roleSel==='teacher'||roleSel==='agent')?' — حسابك يظهر للطلاب بعد اعتماد الإدارة.':''}</p><p id="msg"></p></div></main>`}
window.pickReg=k=>{saveRegDraft();roleSel=k;register()};
function validateReg(){
  saveRegDraft();
  if(roleSel==='student'&&regDraft.age==='under16')return 'الطالب أقل من 16 سنة يسجّل له ولي الأمر بحساب ولي أمر، ثم يربطه بكوده. اختر «ولي أمر» من الأعلى.';
  if(String(regDraft.name||'').trim().length<2)return 'اكتب الاسم الكامل.';
  if(!validPhone(regDraft.phone))return 'اكتب رقم واتساب صحيحاً بأرقام فقط مع كود الدولة.';
  return '';
}
window.doRegister=async()=>{
  if(!$('#policy-agree')?.checked)return authMsg('وافق أولاً على الشروط وسياسة الخصوصية وسياسة تسجيل الدخول.');
  const err=validateReg();if(err)return authMsg(err);
  const email=$('#email').value.trim(),pass=$('#pass').value;
  if(!validEmail(email))return authMsg('اكتب إيميلاً صحيحاً.');
  if(pass.length<6)return authMsg('كلمة السر 6 أحرف على الأقل.');
  authBusy=true;
  try{
    const c=await createUserWithEmailAndPassword(auth,email,pass);user=c.user;
    const d=await api('/auth/register-profile',{name:regDraft.name.trim(),role:roleSel,country:regDraft.country,grade:roleSel==='teacher'?'':regDraft.grade,subject:roleSel==='teacher'?regDraft.grade:'',phone:regDraft.phone.trim(),referralCode:regRef,under16:regDraft.age==='under16'});
    profile=d.profile;setHint('in');cacheProfile();authReady=true;try{window.ynTrack&&window.ynTrack('register',{method:'email'})}catch(e){} try{sessionStorage.removeItem('yn-ref')}catch{}
    location.hash='#/dashboard';route();
  }catch(e){authMsg(e.message&&/[؀-ۿ]/.test(e.message)?e.message:'تعذر إنشاء الحساب، تأكد من البيانات وحاول مرة أخرى.')}
  finally{authBusy=false}
};
function completeProfile(){
  if(!user)return login();
  app.innerHTML=header()+`<main class="wrap" style="max-width:760px"><h1>استكمال بيانات الحساب</h1><div class="card"><p>حسابك مسجل للدخول لكن ملفك في الأكاديمية غير مكتمل. اختر صفتك وأكمل بياناتك حتى نفتح لوحتك — لن نخمّن صفتك.</p><div class="roles">${Object.entries(roles).map(([k,v])=>`<div class="role ${roleSel===k?'sel':''}" onclick="pickComplete('${k}')"><img src="${v[2]}" alt="صورة في أكاديمية يلا نتعلم" loading="lazy" decoding="async"><b>${v[0]}</b><div class="muted">${v[1]}</div></div>`).join('')}</div><label>الاسم الكامل<input id="name" value="${esc(user.displayName||'')}"></label><label>الدولة<select id="country">${['السعودية','قطر','الإمارات','الكويت','عُمان','البحرين','مصر'].map(c=>`<option ${regDraft.country===c?'selected':''}>${c}</option>`).join('')}</select></label><label>${roleSel==='teacher'?'المادة':'الصف'}<input id="grade" value="${esc(regDraft.grade||'')}"></label><label>رقم واتساب<input id="phone" inputmode="tel" placeholder="+9665xxxxxxxx" value="${esc(regDraft.phone||'')}"></label>${roleSel==='student'?'<label>العمر<select id="age"><option value="16plus">16 سنة أو أكثر</option><option value="under16">أقل من 16 — يسجل ولي الأمر</option></select></label>':'<input type="hidden" id="age" value="16plus">'}<label style="display:flex;gap:8px;align-items:flex-start;margin:12px 0"><input id="policy-agree" type="checkbox" style="width:auto;margin-top:5px"><span>أوافق على <a href="#/terms">الشروط والأحكام</a> و<a href="#/privacy">سياسة الخصوصية</a> و<a href="#/login-policy">سياسة تسجيل الدخول والأمان</a>.</span></label><button class="btn" style="width:100%" onclick="doComplete()">حفظ واستكمال</button> <button class="btn ghost" style="width:100%;margin-top:8px" onclick="logout()">تسجيل الخروج</button><p id="msg"></p></div></main>`}
window.pickComplete=k=>{roleSel=k;completeProfile()};
window.doComplete=async()=>{
  if(!$('#policy-agree')?.checked)return authMsg('وافق أولاً على الشروط وسياسة الخصوصية وسياسة تسجيل الدخول.');
  const name=$('#name').value.trim(),phone=$('#phone').value.trim();
  if(name.length<2)return authMsg('اكتب الاسم الكامل.');
  if(!validPhone(phone))return authMsg('اكتب رقم واتساب صحيحاً بأرقام فقط مع كود الدولة.');
  if(roleSel==='student'&&$('#age').value==='under16')return authMsg('الطالب أقل من 16 سنة يسجّل له ولي الأمر بحساب ولي أمر.');
  authBusy=true;
  try{
    const d=await api('/auth/register-profile',{name,role:roleSel,country:$('#country').value,grade:roleSel==='teacher'?'':$('#grade').value,subject:roleSel==='teacher'?$('#grade').value:'',phone,referralCode:regRef,under16:$('#age').value==='under16'});
    profile=d.profile;setHint('in');cacheProfile();authReady=true;history.replaceState(null,'','#/dashboard');route(true);
  }catch(e){authMsg(e.message&&/[؀-ۿ]/.test(e.message)?e.message:'تعذر حفظ بياناتك الآن.')}
  finally{authBusy=false}
};
function accountStatusScreen(){
  const st=profile?.status;
  const titles={pending:'⏳ حسابك بانتظار اعتماد الإدارة',suspended:'⛔ حسابك موقوف حالياً',rejected:'حسابك غير معتمد',disabled:'حسابك معطّل حالياً'};
  const bodies={pending:'أكمل ملفك وصورتك وبطاقتك من «استكمال الملف»، وسيظهر حسابك للطلاب وتفتح لوحتك كاملة بعد موافقة الإدارة. لا تحتاج إنشاء حساب جديد.',
    suspended:'تم إيقاف حسابك مؤقتاً من إدارة الأكاديمية. تواصل معنا على واتساب لمعرفة السبب وإعادة التفعيل.',
    rejected:'لم تعتمد الإدارة هذا الحساب. تواصل معنا على واتساب إن كنت تعتقد أن هناك خطأ.',
    disabled:'هذا الحساب معطّل حالياً. تواصل مع إدارة الأكاديمية على واتساب.'};
  app.innerHTML=header()+`<main class="wrap" style="max-width:720px"><div class="card" style="text-align:center;padding:36px 20px"><h1>${titles[st]||'حالة الحساب'}</h1><p>${bodies[st]||''}</p><p class="muted">${esc(profile?.name||'')} • ${roles[profile?.role]?.[0]||''}</p>${st==='pending'?'<a class="btn" href="#/profile">استكمال الملف</a> ':''}<a class="btn green" href="https://wa.me/201020423446">تواصل واتساب</a> <button class="btn ghost" onclick="logout()">تسجيل الخروج</button></div></main>`+footer();
}
function dashHead(title){return `<div class="dhead"><img src="assets/logo.png" alt="شعار أكاديمية يلا نتعلم" loading="eager" decoding="async" width="256" height="335"><div><b>أكاديمية يلا نتعلم</b><div class="muted">منصة تعليمية</div></div><span style="flex:1"></span><a href="#/community">🔔</a><button class="btn ghost" onclick="logout()">خروج</button></div><h1>أهلاً ${esc(profile?.name||user?.displayName||'')} 👋</h1><p class="muted">${title}</p>`}
window.logout=async()=>{setHint('out');clearProfileCache();user=null;profile=null;authReady=true;try{await signOut(auth)}catch{}history.replaceState(null,'','#/');route(true)};
const NAVIC={home:"<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><path d='M3 10.6 12 3l9 7.6'/><path d='M5.2 9.4V21h13.6V9.4'/></svg>",book:"<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><path d='M12 6.6C10.4 5.1 8.3 4.5 4 4.5v14c4.3 0 6.4.6 8 2.1 1.6-1.5 3.7-2.1 8-2.1v-14c-4.3 0-6.4.6-8 2.1z'/><path d='M12 6.6v14'/></svg>",users:"<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><path d='M16 19.5V18a3.6 3.6 0 0 0-3.6-3.6H7.6A3.6 3.6 0 0 0 4 18v1.5'/><circle cx='10' cy='8' r='3.6'/><path d='M20 19.5V18a3.6 3.6 0 0 0-2.6-3.5'/><path d='M15.4 4.6a3.6 3.6 0 0 1 0 6.9'/></svg>",chat:"<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><path d='M20.5 11.8a7.7 7.7 0 0 1-7.7 7.7H8.4L4 22.3v-3.9a7.7 7.7 0 0 1-1-3.9 7.7 7.7 0 0 1 7.7-7.7h2.1a7.7 7.7 0 0 1 7.7 7z'/></svg>",user:"<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><circle cx='12' cy='8' r='4'/><path d='M4.5 21a7.5 7.5 0 0 1 15 0'/></svg>",tasks:"<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><path d='M9 3.5h6v3H9z'/><path d='M15 5h2.2A1.8 1.8 0 0 1 19 6.8v12.4a1.8 1.8 0 0 1-1.8 1.8H6.8A1.8 1.8 0 0 1 5 19.2V6.8A1.8 1.8 0 0 1 6.8 5H9'/><path d='m9.2 14 2 2 3.8-3.8'/></svg>",calendar:"<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><rect x='3' y='5' width='18' height='16' rx='2.5'/><path d='M8 3v4M16 3v4M3 11h18'/></svg>",plus:"<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><path d='M12 5.5v13M5.5 12h13'/></svg>",game:"<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><rect x='2' y='7' width='20' height='10' rx='4'/><path d='M7 12h3M8.5 10.5v3'/><circle cx='16' cy='11.5' r='.9'/><circle cx='18' cy='13.5' r='.9'/></svg>",cap:"<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><path d='M3 9.5 12 5l9 4.5-9 4.5z'/><path d='M7 11.7V16c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-4.3'/></svg>",tools:"<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><path d='M14.5 6.2a3.6 3.6 0 0 1 4.9 4.9L9.6 20.9l-4.5-4.5z'/><path d='M4 5h5l1.5 1.5'/></svg>"};
const NAVMAP={'🏠':'home','📚':'book','📖':'book','👥':'users','💬':'chat','👤':'user','📝':'tasks','📅':'calendar','＋':'plus','🎮':'game','🎓':'cap','🛠️':'tools'};
function navLabel(raw){const s=String(raw);for(const e of Object.keys(NAVMAP)){if(s.startsWith(e))return NAVIC[NAVMAP[e]]+' '+s.slice(e.length).trim()}return s}
function bottom(items){const h=location.hash||'#/dashboard';let ai=items.findIndex(i=>i[1]===h);if(ai<0)ai=0;return `<nav class="bottomnav">${items.map((i,x)=>`<a class="${x===ai?'on':''}" href="${i[1]}">${navLabel(i[0])}</a>`).join('')}</nav>`}
function invite(){return `<div class="grid"><div class="card"><b>بطاقة الدعوة</b><p class="muted">شارك كودك: <b>${esc(profile?.referralCode||'—')}</b></p><div id="qr">${profile?.referralCode?qrSvg(inviteLink(),200):''}</div><button class="btn" onclick="copyInvite()">نسخ الرابط</button></div><div class="card" style="background:#f5f3ff"><b>شاراتي 🏅</b><p>${Array.isArray(profile?.badges)&&profile.badges.length?profile.badges.map(b=>esc(b.title||b)).join(' • '):'—'}</p><p class="muted">الشارات المكتسبة تظهر من حسابك الحقيقي</p></div></div><p><button class="btn ghost" onclick="logout()">⇄ تبديل الحساب</button></p>`}
window.copyInvite=async()=>{await ensureReferral();await navigator.clipboard?.writeText(inviteLink());ynToast('نُسخ رابط الدعوة ✓')};

// ضغط الصورة في المتصفح قبل الرفع: أقصى بعد 640px وJPEG حتى تصغر
// تحت حد الرفع، فلا تفشل صور كاميرا الموبايل الكبيرة.
async function compressPhoto(file){
  const bmp=await createImageBitmap(file).catch(()=>null);
  let w,h,src;
  if(bmp){w=bmp.width;h=bmp.height;src=bmp}
  else{src=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=URL.createObjectURL(file)});w=src.naturalWidth;h=src.naturalHeight}
  const scale=Math.min(1,640/Math.max(w,h));
  const c=document.createElement('canvas');c.width=Math.round(w*scale);c.height=Math.round(h*scale);
  c.getContext('2d').drawImage(src,0,0,c.width,c.height);
  for(const q of [0.85,0.75,0.65,0.55]){
    const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',q));
    if(blob&&(blob.size<300000||q===0.55))return blob;
  }
  throw new Error('compress_failed');
}
window.changeTeacherPhoto=async input=>{
  const f=input.files[0];if(!f)return;
  if(!/^image\//.test(f.type)){ynToast('اختر ملف صورة من فضلك');return}
  try{
    const blob=await compressPhoto(f);
    const preview=URL.createObjectURL(blob);
    const img=document.querySelector('.tphoto img, .uni-photo img');if(img)img.src=preview;
    // الرفع الرسمي عبر Worker: يحفظ الملف ويربطه معلّقاً بانتظار اعتماد الإدارة
    const form=new FormData();
    form.append('file',blob,'profile.jpg');form.append('fileName','profile.jpg');
    form.append('contentType','image/jpeg');form.append('purpose','profile');
    const token=await user.getIdToken();
    const r=await fetch(WORKER+'/files/upload',{method:'POST',headers:{Authorization:'Bearer '+token},body:form});
    const d=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(d.error||('HTTP '+r.status));
    profile={...profile,pendingPhotoFileId:d.metadata?.fileId||d.fileId||null,pendingPhotoUrl:preview,photoStatus:'pending'};
    ynToast('أُرسلت صورتك للإدارة، وستظهر بعد موافقة الإدارة ✓');
    dashboard();
  }catch(e){console.error(e);ynToast('تعذر رفع الصورة الآن ['+(e&&e.message||e)+'] — صوّر الرسالة دي وابعتها للإدارة')}
};
window.changeProfilePhoto=window.changeTeacherPhoto;
// المعاينة تبقى بعد تحديث الصفحة: تنزيل الصورة المعلّقة/المعتمدة من Worker
async function loadOwnPhoto(){
  const fileId=profile?.pendingPhotoFileId||profile?.photoFileId;
  const img=document.querySelector('.tphoto img, .uni-photo img');
  if(!fileId||!img||profile?.pendingPhotoUrl?.startsWith('blob:'))return;
  try{
    const token=await user.getIdToken();
    const r=await fetch(WORKER+'/files/download',{method:'POST',
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({fileId})});
    if(r.ok)img.src=URL.createObjectURL(await r.blob());
  }catch{}
}
window.editBio=()=>{$('#bioEdit').hidden=false;$('#bioInput').focus()};
window.saveBio=async()=>{
  const v=$('#bioInput').value.trim();
  if(!v){ynToast('اكتب نبذة مختصرة أولاً');return}
  try{
    await api('/profile/bio',{bio:v});
    profile={...profile,pendingBio:v,bioStatus:'pending'};
    ynToast('أُرسلت نبذتك للإدارة، وستظهر بعد موافقة الإدارة ✓');
    dashboard();
  }catch(e){console.error(e);ynToast('تعذر حفظ النبذة الآن ['+(e&&e.message||e)+'] — صوّر الرسالة دي وابعتها للإدارة')}
};
async function dashboard(){if(!user){location.hash='#/login';return}if(!profile)return completeProfile();if(['suspended','rejected','disabled'].includes(profile.status)&&profile.role!=='admin')return accountStatusScreen();referralInBackground();const role=profile.role;if(!['admin','student','teacher','parent','agent'].includes(role))return completeProfile();let body='';
if(role==='admin'){body=`<div class="uni-dhead"><a class="uni-brand" href="#/admin"><img src="assets/logo.png" alt="شعار أكاديمية يلا نتعلم" loading="eager" decoding="async"><span><small>أكاديمية</small><b>يلا نتعلم</b><em>نتعلم • نرتقي • نتميز</em></span></a><span style="flex:1"></span><a class="tcircle bell" href="#/notifications" aria-label="الإشعارات">🔔<i></i></a><button class="tlogout" onclick="logout()">خروج</button></div>
<section class="uni-adminhero"><img src="assets/adm-hero.jpg" alt="لوحة تحكم أكاديمية يلا نتعلم" loading="lazy" decoding="async"><div><h1>لوحة التحكم</h1><p>أهلاً بعودتك 👋<br>إليك ملخص نشاط الأكاديمية اليوم</p><a class="btn ghost sm" href="#/admin">عرض التقرير ‹</a></div></section>
<div class="uni-duo"><a class="uni-stat" href="#/admin"><img src="assets/adm-users.jpg" alt="أيقونة المستخدمين ثلاثية الأبعاد" loading="lazy" decoding="async"><div><small>المستخدمون والاعتمادات</small><b>جميع الصلاحيات</b></div></a><a class="uni-stat" href="#/admin"><img src="assets/adm-approvals.jpg" alt="أيقونة طلبات الموافقة ثلاثية الأبعاد" loading="lazy" decoding="async"><div><small>طلبات بانتظار الموافقة</small><b>تحتاج مراجعة</b></div></a><a class="uni-stat" href="#/admin"><img src="assets/adm-packages.jpg" alt="أيقونة الباقات ثلاثية الأبعاد" loading="lazy" decoding="async"><div><small>الباقات والعروض</small><b>أسعار وEasyKash</b></div></a><a class="uni-stat" href="#/community"><img src="assets/adm-community.jpg" alt="أيقونة المجتمع ثلاثية الأبعاد" loading="lazy" decoding="async"><div><small>أعضاء المجتمع</small><b>إشراف ونشر</b></div></a></div>
<div class="row uni-row"><h2>إدارة سريعة</h2><a href="#/admin">عرض الكل ‹</a></div>
<div class="uni-quick">${[['الموافقات','assets/adm-ic-approvals.jpg','#/admin'],['المستخدمون','assets/adm-ic-users.jpg','#/admin'],['الباقات','assets/adm-ic-packages.jpg','#/admin'],['المجتمع','assets/adm-ic-community.jpg','#/community'],['الإعدادات','assets/adm-ic-settings.jpg','#/admin']].map(t=>`<a href="${t[2]}"><img src="${t[1]}" alt="أيقونة ${t[0]} ثلاثية الأبعاد" loading="lazy" decoding="async"><b>${t[0]}</b></a>`).join('')}</div>
<a class="btn uni-btn" style="width:100%;text-align:center" href="#/admin">فتح لوحة الإدارة الكاملة</a>`}

else if(role==='student'){const sraw=String(profile?.name||profile?.fullName||profile?.displayName||[profile?.firstName,profile?.lastName].filter(Boolean).join(' ')||user?.displayName||'').trim();const sname=esc(sraw||'طالبنا');const snameMissing=!sraw;const sbio=profile?.bio||profile?.pendingBio||'أضف نبذة مختصرة عنك وعن أهدافك في التعلم، وستظهر بعد موافقة الإدارة.';const pct=profilePercent();body=`<div class="uni-dhead"><a class="uni-brand" href="#/dashboard"><img src="assets/logo.png" alt="شعار أكاديمية يلا نتعلم" loading="eager" decoding="async"><span><small>أكاديمية</small><b>يلا نتعلم</b><em>نتعلم .. نكبر .. نتميز</em></span></a><span style="flex:1"></span><a class="tcircle bell" href="#/notifications" aria-label="الإشعارات">🔔<i></i></a><button class="tlogout" onclick="logout()">خروج</button></div>
<h1 class="uni-greet">أهلاً، ${sname} 👋</h1><p class="muted">✨ جاهز تكمل رحلة التعلم اليوم؟</p>
<section class="uni-profile"><div class="uni-photo"><img src="${esc(profile?.pendingPhotoUrl||profile?.photoUrl||profile?.photoURL||'assets/student.jpg')}" alt="صورة الطالب" loading="lazy" decoding="async"><label class="plus" title="غيّر صورتك — تظهر بعد موافقة الإدارة">＋<input type="file" accept="image/*" hidden onchange="changeProfilePhoto(this)"></label></div><div><b>${sname}</b>${snameMissing?'<a class="tnamefix" href="#/profile">✎ أضف اسمك الكامل في ملفك ليظهر هنا</a>':''}<span class="uni-grade">🏆 ${esc(profile?.grade||'طالب يلا نتعلم')}</span><div class="progress"><i style="width:${pct}%"></i></div><small>اكتمال ملفك ${pct}%</small></div></section>
<section class="tbio tbio1 uni-bio"><b>📖 نبذة عني</b><p id="bioText">${esc(sbio)}</p><button class="editbio" onclick="editBio()">✎ تعديل النبذة</button><div id="bioEdit" hidden><textarea id="bioInput" rows="3" placeholder="اكتب نبذة مختصرة عنك...">${esc(profile?.pendingBio||profile?.bio||'')}</textarea><button class="btn sm" onclick="saveBio()">حفظ — بانتظار موافقة الإدارة</button></div><div class="pendrow">${profile?.photoStatus==='pending'?'<span class="pendnote">📷 الصورة بانتظار موافقة الإدارة</span>':''}${profile?.bioStatus==='pending'?'<span class="pendnote">✎ النبذة بانتظار موافقة الإدارة</span>':''}</div></section>
<div class="uni-duo"><a class="uni-points" href="#/achievements"><img src="assets/stu-points.jpg" alt="أيقونة نقاطي ثلاثية الأبعاد" loading="lazy" decoding="async"><div><small>نقاطي</small><b>${profile?.points??'—'} نقطة</b><span>اجمع المزيد ‹</span></div></a><div class="uni-code"><img src="assets/stu-gift.jpg" alt="أيقونة كودي ثلاثية الأبعاد" loading="lazy" decoding="async"><div><small>كودي</small><b>${esc(profile?.studentCode||'جارٍ تجهيز كودك…')}</b><button class="btn ghost sm" onclick="copyInvite()">نسخ الكود</button></div></div></div>
<div class="row uni-row"><h2>أقسام التعلم</h2><a href="#/services">عرض الكل ‹</a></div>
<div class="uni-tiles">${[['الدروس','دروسك وموادك','assets/stu-lessons.jpg','#/free-lessons'],['الواجبات','واجباتك وتسليمها','assets/stu-homework.jpg','#/homework'],['الاختبارات','اختباراتك ونتائجك','assets/stu-exams.jpg','#/exams'],['الألعاب','العب وتعلم','assets/stu-games.jpg','#/games'],['المكتبة','قصص وكتب وملازم','assets/stu-library.jpg','#/store'],['المجتمع','تفاعل مع زملائك','assets/stu-community.jpg','#/community']].map(t=>`<a href="${t[3]}"><img src="${t[2]}" alt="أيقونة ${t[0]} ثلاثية الأبعاد" loading="lazy" decoding="async"><b>${t[0]}</b><small>${t[1]}</small></a>`).join('')}</div>
<div class="row uni-row"><h2>متابعة التعلم</h2><a href="#/schedule">عرض الكل ‹</a></div>
<a class="uni-next" href="#/schedule"><span class="uni-next-ic orange" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span><div><b>حصصك القادمة</b><small>جدول حصصك ومواعيدك</small></div><span class="btn uni-btn sm">متابعة ‹</span></a>
<a class="uni-next" href="#/trial"><span class="uni-next-ic green" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg></span><div><b>احجز حصة تجريبية مجانية</b><small>اكتشف أسلوبنا في التعلم وابدأ الآن</small></div><span class="btn uni-btn sm">احجز الآن ‹</span></a>`}

else if(role==='teacher'){
const lessons=Number(profile?.completedLessons??profile?.lessonsGiven??profile?.lessonsCount??0);
const price=Number(profile?.lessonPrice??profile?.pricePerLesson??0);
const cur=profile?.currency||'ر.س'; const total=lessons*price;
const exp=Number(profile?.experienceYears??profile?.yearsExperience??0), rating=Number(profile?.rating??0);
let badge='معلم معتمد',badgeNote='اعتماد الإدارة لملفك';
if(exp>=10||lessons>=300){badge='معلم كبير';badgeNote='خبرة 10+ سنوات أو 300+ حصة'}
else if(exp>=5||lessons>=150){badge='معلم خبير';badgeNote='خبرة 5+ سنوات أو 150+ حصة'}
else if(exp>=3||lessons>=50){badge='معلم أول';badgeNote='خبرة 3+ سنوات أو 50+ حصة'}
const pct=Math.min(100,Math.round(lessons/8*100)), remain=Math.max(0,8-lessons);
const emailName=String(user?.email||'').split('@')[0].replace(/[._-]+/g,' ').replace(/\d+/g,'').trim();
const tname=String(profile?.name||profile?.fullName||profile?.displayName||profile?.teacherName||[profile?.firstName,profile?.lastName].filter(Boolean).join(' ')||user?.displayName||emailName||'معلم يلا نتعلم').replace(/^أستاذ\s+/,'').trim()||'معلم يلا نتعلم';
const tnameMissing=!profile?.name&&!profile?.fullName&&!profile?.displayName&&!profile?.teacherName&&!user?.displayName;
const photo=profile?.pendingPhotoUrl||profile?.photoUrl||profile?.photoURL||'assets/teacher.jpg';
const bio=profile?.bio||profile?.pendingBio||'أضف نبذة مختصرة عن خبرتك وأسلوبك في التدريس لتظهر لطلابك بعد موافقة الإدارة.';
const complete=profilePercent();
body=`<div class="thead1"><div class="tbrand1"><img src="assets/logo.png" alt="شعار أكاديمية يلا نتعلم" loading="eager" decoding="async"><div><b>أكاديمية</b><strong>يلا نتعلم</strong><small>نتعلم • نرتقي • نتميز</small></div></div><div class="thead-actions"><a class="tcircle" href="#/profile" aria-label="الإعدادات">⚙️</a><a class="tcircle bell" href="#/notifications" aria-label="الإشعارات">🔔<i></i></a><button class="tlogout" onclick="logout()">خروج</button></div></div>
<section class="tprofile tprofile1"><div class="tphoto tphoto1"><img src="${esc(photo)}" alt="صورة المعلم" loading="lazy" decoding="async"><span class="tcheck1" title="${badge}">✓</span><label class="plus" title="غيّر صورتك — تظهر بعد موافقة الإدارة">＋<input type="file" accept="image/*" hidden onchange="changeTeacherPhoto(this)"></label></div>
<div class="tmain tmain1"><h1><span class="tgreet1">أهلاً أستاذ /</span><span class="tname-orange">${esc(tname)}</span></h1><span class="tbadge tbadge1" title="${badgeNote}"><i>✓</i>${badge}</span>${tnameMissing?'<a class="tnamefix" href="#/profile">✎ أضف اسمك الكامل في ملفك ليظهر هنا</a>':''}</div><div class="tbio tbio1"><b>📖 نبذة</b><p id="bioText">${esc(bio)}</p><button class="editbio" onclick="editBio()">✎ تعديل النبذة</button><div id="bioEdit" hidden><textarea id="bioInput" rows="3">${esc(profile?.pendingBio||profile?.bio||'')}</textarea><button class="btn sm" onclick="saveBio()">حفظ — بانتظار موافقة الإدارة</button></div><div class="pendrow">${profile?.photoStatus==='pending'?'<span class="pendnote">📷 الصورة بانتظار موافقة الإدارة</span>':''}${profile?.bioStatus==='pending'?'<span class="pendnote">✎ النبذة بانتظار موافقة الإدارة</span>':''}</div></div></section>
<a class="tfree1" href="#/schedule"><img class="free3d" src="assets/icon3d-lesson.webp" alt="أيقونة إنشاء حصة مجانية ثلاثية الأبعاد" loading="lazy" decoding="async" width="320" height="320"><div><h2>إنشاء حصة مجانية</h2><p>ابدأ أول حصة لك الآن</p></div><span class="tchev1">‹</span></a>
<div class="tiles ttiles1">
<a class="tile ttile1 tt-community" href="#/community"><img class="tic3d" src="assets/icon3d-community.webp" alt="أيقونة المجتمع ثلاثية الأبعاد" loading="lazy" decoding="async" width="320" height="320"><b>المجتمع</b><p>تواصل وتفاعل</p></a>
<a class="tile ttile1 tt-schedule" href="#/schedule"><img class="tic3d" src="assets/icon3d-schedule.webp" alt="أيقونة الجداول والمجموعات ثلاثية الأبعاد" loading="lazy" decoding="async" width="320" height="320"><b>الجداول والمجموعات</b><p>تنظيم حصصك</p></a>
<a class="tile ttile1 tt-tools" href="#/teacher-tools"><img class="tic3d" src="assets/icon3d-tools.webp" alt="أيقونة أدواتي ثلاثية الأبعاد" loading="lazy" decoding="async" width="320" height="320"><b>أدواتي</b><p>أدوات تعليمية</p></a>
<a class="tile ttile1 tt-books" href="#/store"><img class="tic3d" src="assets/icon3d-books.webp" alt="أيقونة الملازم ثلاثية الأبعاد" loading="lazy" decoding="async" width="320" height="320"><b>الملازم</b><p>ملفات وملخصات</p></a>
<a class="tile ttile1 tt-wallet" href="#/commissions"><img class="tic3d" src="assets/icon3d-wallet.webp" alt="أيقونة المستحقات ثلاثية الأبعاد" loading="lazy" decoding="async" width="320" height="320"><b>المستحقات</b><p>أرباحك المالية</p><div class="earn">عدد الحصص ${lessons} × سعر الحصة ${price||'—'} ${cur} = <b>${price?total:'—'} ${cur}</b></div><div class="earnbar"><span>للسحب أكمل 8 حصص</span><b>${lessons} / 8</b></div><div class="progress"><i style="width:${pct}%" ></i></div><small>${remain?`✓ تبقّى ${remain} ${remain===1?'حصة':'حصص'} للسحب`:'✓ يمكنك طلب السحب الآن'}</small></a>
<a class="tile ttile1 tt-students" href="#/my-students"><img class="tic3d" src="assets/icon3d-students.webp" alt="أيقونة طلابي ثلاثية الأبعاد" loading="lazy" decoding="async" width="320" height="320"><b>طلابي</b><p>${profile?.activeStudents??profile?.studentsCount??'—'} طالب <i class="tdot"></i></p></a></div>
<div class="tstats"><div class="card tcomplete"><div class="ring" style="--p:${complete}"><b>${complete}%</b><small>مكتمل</small></div><div><b>ملفك مكتمل</b><p class="muted">أكمل ملفك لزيادة ثقة الطلاب وفرص ظهورك</p><a class="btn ghost sm" href="#/profile">أكمل ملفك ‹</a></div></div>
<div class="card tnum"><span class="tic t3d"><img src="assets/t3d-students-v1.jpg" alt="" loading="lazy" decoding="async" width="320" height="320"></span><b>${profile?.activeStudents??profile?.studentsCount??'—'}</b><p>الطلاب النشطون</p></div>
<div class="card tnum"><span class="tic t3d"><img src="assets/t3d-calendar-v1.jpg" alt="" loading="lazy" decoding="async" width="320" height="320"></span><b>${profile?.upcomingLessons??'—'}</b><p>حصص قادمة</p><small>هذا الأسبوع</small></div></div>
<div class="sechead"><h3>اختصارات أدوات المدرس</h3><a href="#/teacher-tools">عرض الكل ←</a></div>
<div class="shortcuts">${[['assets/t3d-settings-v1.jpg','الإعدادات','#/profile'],['assets/t3d-reports-v1.jpg','التقارير','#/services'],['assets/t3d-attendance-v1.jpg','متابعة الحضور','#/schedule'],['assets/t3d-exam-v1.jpg','إنشاء اختبار','#/exams'],['assets/t3d-addfile-v1.jpg','إضافة ملف','#/teacher-tools']].map(x=>`<a href="${x[2]}"><span><img src="${x[0]}" alt="" loading="lazy" decoding="async" width="320" height="320"></span>${x[1]}</a>`).join('')}</div>
<div class="grid"><div class="card invite-card"><b>🎁 بطاقة الدعوة</b><p class="muted">شارك رابطك وادعُ طلابك للانضمام إليك</p><div class="qrbox">${profile?.referralCode?qrSvg(inviteLink(),200):'—'}</div><p class="muted">كودك: <b>${esc(profile?.referralCode||'—')}</b></p><p class="muted">امسح الرمز للدعوة</p><button class="btn" onclick="copyInvite()">نسخ الرابط 🔗</button></div>
<div class="card"><b>شاراتي</b><div class="badges"><div>🏅<b>معلم معتمد</b></div><div>🏆<b>${badge}</b></div></div><p class="muted">المعتمد باعتماد الإدارة • أول: 3+ سنوات أو 50 حصة • خبير: 5+ سنوات أو 150 حصة • كبير: 10+ سنوات أو 300 حصة</p><a href="#/achievements">شهاداتك وإنجازاتك ‹</a></div></div>
<p><button class="btn ghost" onclick="logout()">⇄ تبديل الحساب</button></p>`;
app.innerHTML=`<main class="dash teacher1">${profile.status==='pending'?`<section class="card" style="background:#fff7ed;border:1px solid #fed7aa;text-align:center;margin:14px"><b>⏳ حسابك بانتظار اعتماد الإدارة</b><p class="muted">تقدر تكمل ملفك وصورتك ونبذتك من لوحتك الآن، وظهورك للطلاب يكون بعد موافقة الإدارة.</p></section>`:''}${body}</main>`+bottom([['🏠 الرئيسية','#/dashboard'],['📅 حصصي','#/schedule'],['＋','#/schedule'],['👥 طلابي','#/my-students'],['👤 حسابي','#/profile']]);loadOwnPhoto();return}
else if(role==='parent'){return openModule('parent',m=>m.renderParent(ctx()),'جارٍ فتح صفحة ولي الأمر…')}
else if(role==='agent'){body=dashHead('لوحة الوكيل التعليمي')+`<section class="banner orange"><h2>شارك رابط الإحالة واكسب عمولة</h2><p>تابع معلميك وعمولاتك</p></section><div class="tiles">${[['معلموني المحالون','حالة الاعتماد','🧑‍🏫','#/teachers'],['عمولاتي','الأرباح والسحب','💰','#/commissions'],['المجتمع','مجتمع الأكاديمية','👥','#/community'],['أدوات التسويق','روابط وQR','📣','#/agent-marketing']].map(t=>`<a class="tile" href="${t[3]}"><div style="font-size:42px">${t[2]}</div><b>${t[0]}</b><p>${t[1]}</p></a>`).join('')}</div>`}
body+=`<div class="card" style="margin:14px 0"><b>ملفك مكتمل ${profilePercent()}%</b><div class="progress"><i style="width:${profilePercent()}%"></i></div><p class="muted">المتبقي: صورة البروفايل • فيديو الشرح التعريفي</p><a class="btn" href="#/profile">استكمال الملف ←</a></div><div class="stats"><div class="stat"><span class="stat-ic orange" aria-hidden="true">🧑‍🏫</span><b>${profile?.teachersCount??'—'}</b>معلموني/طلابي</div><div class="stat"><span class="stat-ic green" aria-hidden="true">📅</span><b>—</b>حصص قادمة</div><div class="stat"><span class="stat-ic blue" aria-hidden="true">👥</span><b>—</b>مجموعاتي النشطة</div></div><section class="card" style="margin:14px 0;text-align:center"><img src="assets/upcoming.jpg" style="width:110px;border-radius:18px" alt="حصص قادمة في أكاديمية يلا نتعلم" loading="lazy" decoding="async" width="202" height="152"><h3>حصصك القادمة</h3><p class="muted">لا توجد حصص قادمة حالياً</p><a class="btn ghost" href="#/trial">احجز حصة</a></section><h3>اختصارات أدواتي</h3><div class="tools-grid">${[['الاختبارات','📝','#/exams','#fff1e6'],['ملفاتي','📁','#/services','#fff8db'],['نتائجي','📊','#/achievements','#e8f7ee'],['المحادثات','💬','#/community','#e9f2ff'],['الدعم','🎧','https://wa.me/201020423446','#f3eaff'],['الإعدادات','⚙️','#/profile','#ffeef3']].map(x=>`<a class="tool-tile" href="${x[2]}"><span class="tool-ic" style="background:${x[3]}">${x[1]}</span><b>${x[0]}</b></a>`).join('')}</div>`+invite();
app.innerHTML=`<main class="dash">${profile.status==='pending'?`<section class="card" style="background:#fff7ed;border:1px solid #fed7aa;text-align:center;margin:14px"><b>⏳ حسابك بانتظار اعتماد الإدارة</b><p class="muted">تقدر تكمل ملفك وصورتك ونبذتك من لوحتك الآن، وظهورك للطلاب يكون بعد موافقة الإدارة.</p></section>`:''}${body}</main>`+bottom([['🏠 الرئيسية','#/dashboard'],['📚 دروسي','#/free-lessons'],['👥 المجتمع','#/community'],['📝 واجباتي','#/homework'],['👤 حسابي','#/profile']]);loadOwnPhoto()}
async function community(){let posts=[];try{const s=await getDocs(query(collection(db,'announcements'),limit(20)));posts=s.docs.map(d=>d.data())}catch{}
app.innerHTML=header()+`<div class="commhead"><div class="wrap"><h1>مجتمع يلا نتعلم</h1><p>اسأل، شارك، وتعلّم مع زملائك ومعلميك</p>${['الرياضيات','الأحياء','الكيمياء','الفيزياء','العربية','الإنجليزية'].map(x=>`<span class="chip">${x}</span>`).join('')}</div></div><main class="wrap"><div class="card"><b>شارك سؤالاً أو منشوراً</b><textarea id="post" placeholder="اكتب منشورك..."></textarea><button class="btn" onclick="publishPost()">نشر</button> <span class="muted">منشورات غير الإدارة تُراجع قبل النشر لحماية الأطفال</span></div><div id="posts" style="margin-top:14px">${posts.length?posts.map(p=>`<article class="card" style="margin-bottom:12px"><b>${esc(p.title||p.authorName||'منشور')}</b><p>${esc(p.body||p.text||'')}</p><button class="btn ghost">❤️ إعجاب</button> <button class="btn ghost">💬 تعليق</button></article>`).join(''):'<div class="card">لا منشورات بعد — كن أول من يشارك بعد تسجيل الدخول.</div>'}</div></main>`+footer()}
window.publishPost=async()=>{if(!user){location.hash='#/login';return}const body=$('#post').value.trim();if(!body)return ynToast('اكتب منشورك أولاً');try{await api('/community/post',{body,kind:'post'});ynToast('أُرسل منشورك للمراجعة وسيظهر بعد اعتماد الإدارة')}catch(e){ynToast(e.message||'تعذر إرسال المنشور')}};
async function pricing(){let packs=[],locked=!user;try{const d=await publicGet('/public/packages');packs=d.packages||[];locked=d.priceLocked||!user}catch{}
const payReady=packs.some(x=>safeHttps(x.easykashUrl));app.innerHTML=header()+`<main class="wrap"><h1>الباقات والأسعار</h1><p class="muted">الأسعار تظهر بعد تسجيل الدخول 🔒 ${payReady?'الدفع الإلكتروني عبر EasyKash متاح على الباقات التي يظهر عليها زر «ادفع الآن».':'الدفع الإلكتروني عبر EasyKash غير مفعّل بعد — أي اشتراك يتم بالتنسيق مع الإدارة حتى يظهر رابط الدفع الرسمي على الباقة.'}</p>${packs.length?`<div class="grid">${packs.map(packageCard).join('')}</div>`:'<div class="card">لا باقات منشورة بعد — ستظهر هنا فور نشرها من الإدارة، واحجز في الوقت نفسه <a href="#/trial">حصة تجريبية مجانية</a>.</div>'}${profile?.role==='admin'?'<div class="card"><h3>إدارة الباقات</h3><p>أنشئ وعدّل الباقات والعروض والصور ورابط EasyKash من لوحة الإدارة.</p><a class="btn" href="#/admin">فتح لوحة الإدارة</a></div>':''}</main>`+footer()}
window.filterTeachers=q=>document.querySelectorAll('.teacher-card').forEach(c=>c.style.display=c.textContent.includes(q)?'':'none');
function chatPage(){app.innerHTML=header()+`<main class="wrap" style="max-width:760px"><h1>المحادثة</h1><div class="card"><p><b>المحادثة المباشرة لسه مش متاحة في الموقع.</b></p><p>بنشتغل عليها دلوقتي: هتقدر تتكلم من هنا مع معلمك أو مع إدارة الأكاديمية في نفس المكان، والرسائل هتفضل محفوظة في حسابك.</p><p class="muted">لحد ما تبقى جاهزة، تقدر تتواصل من:</p><p><a class="btn ghost" href="#/community">صفحة المجتمع</a> <a class="btn" href="https://wa.me/201020423446">واتساب الأكاديمية</a></p></div></main>`+footer()}
function simple(title,body){app.innerHTML=header()+`<main class="wrap"><h1>${title}</h1><div class="card">${body}</div></main>`+footer()}
function schedule(){simple('الجداول والمجموعات',`<h3>الحصص المجانية (المفتوحة)</h3><p>أنشئ حصة مجانية وشارك رابطها مع الطلاب وأولياء الأمور.</p><button class="btn" onclick="ynToast('سجّل دخولك كمعلم لإنشاء حصة')">＋ إنشاء حصة مجانية</button><p class="muted">لا توجد حصص مجانية حالياً.</p><h3>المجموعات والحصص الخاصة</h3><button class="btn ghost">فتح جدول الأسبوع</button> <button class="btn green">＋ حصة مجانية</button><p><button class="btn dark">＋ إضافة مجموعة أو برايفت</button></p><p><span class="chip">المجموعات (0)</span><span class="chip">البرايفت 1:1 (0)</span><span class="chip">الحصص المجانية (0)</span></p><input placeholder="ابحث باسم المجموعة أو الطالب..."><div class="card">لا توجد مجموعات مطابقة حالياً</div>`)}
function tools(){const t=['مولّد الامتحانات وأوراق العمل','مولّد خطة الحصة السريع','مكيّف المستويات (3 نسخ)','تقرير ولي الأمر للواتساب','مولّد الكويزات والبطاقات','مساعد التصحيح والملاحظات','مساعد المدرس الشخصي','استوديو التسويق وكارت QR','لوحة متابعة الطالب (الألوان)','منظّم المواعيد والتذكير','حاسبة الدخل والهدف الشهري','مكتبتي والمفضلة'];
app.innerHTML=header()+`<main class="wrap"><h1>أدوات المدرس</h1><section class="banner" style="background:#3d2110"><h2>السبورة الذكية للشرح المباشر</h2><p>افتح سبورة وشارك رابط الحصة مع طلابك</p><button class="btn ghost" onclick="ynToast('السبورة تفتح من داخل حصتك المجدولة')">▶ افتح للشرح الآن</button></section><input placeholder="ابحث عن أداة..." oninput="document.querySelectorAll('.tool').forEach(c=>c.style.display=c.textContent.includes(this.value)?'':'none')"><p><span class="chip">الكل (12)</span><span class="chip">الذكاء الاصطناعي</span><span class="chip">الإنتاجية</span><span class="chip">التسويق</span></p><div class="grid">${t.map((x,i)=>`<div class="card tool" style="background:${['#dbeafe','#ede9fe','#fce7f3','#dcfce7','#e0f2fe','#ffedd5','#ccfbf1','#fef3c7','#dbeafe','#e0e7ff','#fef9c3','#f5f3ff'][i]}"><b>${x}</b><p class="muted">أداة عملية للمعلم داخل الأكاديمية</p><button class="btn" onclick="ynToast('سجّل دخولك كمعلم لاستخدام الأداة')">فتح الأداة ←</button> ☆</div>`).join('')}</div></main>`+footer()}

async function notifications(){if(!user)return login();let list=[];try{const s=await getDocs(query(collection(db,'notifications'),where('userId','==',user.uid),limit(50)));list=s.docs.map(d=>({id:d.id,...d.data()}))}catch{}
app.innerHTML=header()+`<main class="wrap"><h1>🔔 الإشعارات</h1>${list.length?list.map(n=>`<div class="card mt"><b>${esc(n.title||'إشعار')}</b><p>${esc(n.body||n.text||'')}</p></div>`).join(''):'<div class="card">لا إشعارات بعد.</div>'}</main>`+footer()}
async function wallet(){if(!user)return login();app.innerHTML=header()+`<main class="wrap"><h1>💳 الدفع والمحفظة</h1><div class="grid"><div class="card"><b>رصيد الحصص</b><h2>${profile?.lessonCredit??'—'}</h2><p class="muted">تنبيه عند بقاء 3 حصص وتجديد بضغطة من الباقات</p><a class="btn" href="#/pricing">تجديد الباقة</a></div><div class="card"><b>نقاطي</b><h2>⭐ ${profile?.points??'—'}</h2><p class="muted">استبدل النقاط بخصم عند تفعيله من الإدارة</p></div><div class="card"><b>كوبون خصم</b><input id="coupon" placeholder="كود الكوبون"><button class="btn" onclick="applyCoupon()">تطبيق الكوبون</button><p id="cmsg"></p></div></div><div class="card mt"><b>طرق الدفع</b><p>روابط EasyKash تظهر على الباقة بعد إضافتها من الإدارة، والتحويل البنكي للباقات الكبيرة باعتماد الإدارة. لا نعرض وسائل غير مفعّلة.</p></div></main>`+footer()}
window.applyCoupon=async()=>{const code=$('#coupon').value.trim();if(!code){$('#cmsg').textContent='اكتب كود الكوبون أولاً.';return}try{await api('/data/create',{collection:'couponRequests',data:{code}});$('#cmsg').textContent='تم إرسال الكوبون لاعتماد الإدارة ✓'}catch(e){$('#cmsg').textContent=e.message||'تعذر تطبيق الكوبون الآن'}};
function placement(){app.innerHTML=header()+`<main class="wrap" style="max-width:720px"><h1>🎯 تحديد المستوى</h1><div class="card"><label>المادة<select id="ps"><option>الرياضيات</option><option>الأحياء</option><option>اللغة الإنجليزية</option><option>العلوم</option></select></label><label>الصف<input id="pg"></label><label>مستواك الحالي<select id="pl"><option>مبتدئ</option><option>متوسط</option><option>متقدم</option></select></label><label>هدفك<input id="pgoal" placeholder="تفوق / قدرات / تحصيلي"></label><button class="btn" onclick="submitPlacement()">اطلب تحديد مستوى</button><p id="pmsg" class="muted"></p></div></main>`+footer()}
window.submitPlacement=async()=>{const rec=$('#pl').value==='مبتدئ'?'حصة تجريبية لتحديد نقطة البداية':$('#pl').value==='متوسط'?'خطة متابعة + حصة تجريبية':'محاكاة اختبارات + حصة تجريبية';try{await api('/public/placement-request',{subject:$('#ps').value,grade:$('#pg').value,level:$('#pl').value,goal:$('#pgoal').value,recommendation:rec});$('#pmsg').textContent='توصيتنا المبدئية: '+rec+' — وصل طلبك للإدارة ✓'}catch(e){$('#pmsg').textContent=e.message||'تعذر إرسال الطلب الآن'}};
async function parentReport(){if(!user)return login();app.innerHTML=header()+`<main class="wrap"><h1>📈 تقرير ولي الأمر</h1><div class="grid">${['الحضور','الدرجات والواجبات','التقدم حسب المادة','آخر حصة'].map(x=>`<div class="card"><b>${x}</b><p class="muted">يظهر من بيانات أبنائك الحقيقية بعد ربطهم بكود الطالب.</p></div>`).join('')}</div><div class="card mt"><b>ربط ابن بكوده</b><input id="childCode" placeholder="كود الطالب"><button class="btn" onclick="linkChild()">ربط</button> <a class="btn green" href="https://wa.me/201020423446?text=${encodeURIComponent('أطلب تقرير تقدم ابني من أكاديمية يلا نتعلم')}">إرسال التقرير واتساب</a><p id="lmsg"></p></div></main>`+footer()}
window.linkChild=async()=>{const code=$('#childCode').value.trim();if(!code){$('#lmsg').textContent='اكتب كود الطالب أولاً.';return}try{await api('/data/create',{collection:'parentLinkRequests',data:{studentCode:code}});$('#lmsg').textContent='أُرسل طلب الربط للإدارة للتأكيد ✓'}catch(e){$('#lmsg').textContent=e.message||'تعذر إرسال الطلب'}};
const WAL_KINDS={instapay:['إنستاباي مصر','تحويل لحظي','◉','#5b3df0'],vodafone:['فودافون كاش','محفظة إلكترونية','◉','#e60000'],orange:['أورانج كاش','محفظة إلكترونية','◉','#ff7900'],etisalat:['اتصالات كاش','محفظة إلكترونية','◉','#00843d'],bank:['حساب بنكي','تحويل بنكي','🏦','#ea580c'],stcpay:['STC Pay','محفظة إلكترونية','◉','#4f008c'],other:['وسيلة أخرى','استلام مباشر','◉','#9a3412']};
let walData=null;
const walFmt=n=>Number(n||0).toLocaleString('ar-EG');
function walMethodCard(m){const k=WAL_KINDS[m.kind]||WAL_KINDS.other;return `<div class="wal-method${m.isDefault?' def':''}">
<div class="wal-mtop"><span class="wal-micon" style="color:${k[3]}">${k[2]}</span><b>${esc(m.label||k[0])}</b><span style="flex:1"></span>${m.isDefault?'':`<button class="wal-setdef" onclick="walMethodAction('default','${esc(m.id)}')">تعيين كافتراضية</button>`}</div>
<div class="wal-chips">${m.isDefault?'<span class="wal-chip dark">الافتراضية</span>':''}<span class="wal-chip">🇪🇬 ${k[1]}</span></div>
<div class="wal-mnum" dir="ltr">${esc(m.number)}</div>
<div class="wal-mholder">${esc(m.holder||'')}</div>
<button class="wal-del" onclick="walMethodAction('delete','${esc(m.id)}')">حذف</button></div>`}
const WAL_KINDS={instapay:['إنستاباي مصر','تحويل لحظي','◉','#5b3df0'],vodafone:['فودافون كاش','محفظة إلكترونية','◉','#e60000'],orange:['أورانج كاش','محفظة إلكترونية','◉','#ff7900'],etisalat:['اتصالات كاش','محفظة إلكترونية','◉','#00843d'],bank:['حساب بنكي','تحويل بنكي','🏦','#ea580c'],stcpay:['STC Pay','محفظة إلكترونية','◉','#4f008c'],other:['وسيلة أخرى','استلام مباشر','◉','#9a3412']};
let walData=null;
const walFmt=n=>Number(n||0).toLocaleString('ar-EG');
function walMethodCard(m){const k=WAL_KINDS[m.kind]||WAL_KINDS.other;return `<div class="wal-method${m.isDefault?' def':''}">
<div class="wal-mtop"><span class="wal-micon" style="color:${k[3]}">${k[2]}</span><b>${esc(m.label||k[0])}</b><span style="flex:1"></span>${m.isDefault?'':`<button class="wal-setdef" onclick="walMethodAction('default','${esc(m.id)}')">تعيين كافتراضية</button>`}</div>
<div class="wal-chips">${m.isDefault?'<span class="wal-chip dark">الافتراضية</span>':''}<span class="wal-chip">🇪🇬 ${k[1]}</span></div>
<div class="wal-mnum" dir="ltr">${esc(m.number)}</div>
<div class="wal-mholder">${esc(m.holder||'')}</div>
<button class="wal-del" onclick="walMethodAction('delete','${esc(m.id)}')">حذف</button></div>`}
const WAL_KINDS={instapay:['إنستاباي مصر','تحويل لحظي','◉','#5b3df0'],vodafone:['فودافون كاش','محفظة إلكترونية','◉','#e60000'],orange:['أورانج كاش','محفظة إلكترونية','◉','#ff7900'],etisalat:['اتصالات كاش','محفظة إلكترونية','◉','#00843d'],bank:['حساب بنكي','تحويل بنكي','🏦','#ea580c'],stcpay:['STC Pay','محفظة إلكترونية','◉','#4f008c'],other:['وسيلة أخرى','استلام مباشر','◉','#9a3412']};
let walData=null;
const walFmt=n=>Number(n||0).toLocaleString('ar-EG');
function walMethodCard(m){const k=WAL_KINDS[m.kind]||WAL_KINDS.other;return `<div class="wal-method${m.isDefault?' def':''}">
<div class="wal-mtop"><span class="wal-micon" style="color:${k[3]}">${k[2]}</span><b>${esc(m.label||k[0])}</b><span style="flex:1"></span>${m.isDefault?'':`<button class="wal-setdef" onclick="walMethodAction('default','${esc(m.id)}')">تعيين كافتراضية</button>`}</div>
<div class="wal-chips">${m.isDefault?'<span class="wal-chip dark">الافتراضية</span>':''}<span class="wal-chip">🇪🇬 ${k[1]}</span></div>
<div class="wal-mnum" dir="ltr">${esc(m.number)}</div>
<div class="wal-mholder">${esc(m.holder||'')}</div>
<button class="wal-del" onclick="walMethodAction('delete','${esc(m.id)}')">حذف</button></div>`}
async function commissions(){if(!user)return login();
app.innerHTML=header()+`<main class="wrap wal-wrap"><h1 class="wal-title">محفظتي والأرباح</h1><div class="card">جارٍ تحميل محفظتك…</div></main>`+footer();
let d=null;try{d=await api('/wallet/me',{})}catch(e){}
if(!d){const lessons=Number(profile?.completedLessons??profile?.lessonsGiven??profile?.lessonsCount??0),price=Number(profile?.lessonPrice??profile?.pricePerLesson??0),total=profile?.role==='teacher'?lessons*price:Number(profile?.earnings||0),rel=profile?.role!=='teacher'||lessons>=8;
d={role:profile?.role,currency:profile?.currency||'ر.س',lessons,price,total,released:rel?total:0,pendingBalance:rel?0:total,withdrawn:0,pendingRequests:0,available:rel?total:0,releasable:rel,methods:Array.isArray(profile?.payoutMethods)?profile.payoutMethods:[],requests:[]}}
walData=d;const cur=esc(d.currency||'ر.س'),isT=d.role==='teacher';
const canWithdraw=d.available>0&&d.releasable;
const statusAr={pending:'قيد المراجعة',approved:'معتمد',processing:'جارٍ التحويل',paid:'تم التحويل',completed:'تم التحويل',transferred:'تم التحويل',rejected:'مرفوض'};
app.innerHTML=header()+`<main class="wrap wal-wrap">
<h1 class="wal-title">محفظتي والأرباح</h1>
<p class="wal-sub">تابع أرباحك المعلّقة والمتاحة للسحب بكل شفافية.</p>
<button class="wal-reqbtn" ${canWithdraw?'':'disabled'} onclick="walWithdraw()">طلب سحب</button>
<p id="wmsg" class="wal-msg"></p>
<section class="wal-navy"><span>المتاح للسحب</span><b>${cur} ${walFmt(d.available)}</b><small>${isT?(d.releasable?'يمكنك طلب سحب مستحقاتك الآن':'للسحب أكمل 8 حصص — أكملت '+walFmt(d.lessons)+' من 8'):'طلبات السحب تراجعها الإدارة قبل التحويل'}</small></section>
<section class="wal-card"><span>الرصيد المعلّق</span><b>${cur} ${walFmt(d.pendingBalance)}</b><small>${isT?'يُحرَّر تلقائياً بعد إتمام الحصة الثامنة':'أرباح لم تُحرَّر بعد'}</small></section>
<section class="wal-card"><span>إجمالي الأرباح المحرَّرة</span><b class="green">${cur} ${walFmt(d.released)}</b><small>${isT?('مجموع المستحقات المكتملة: '+walFmt(d.lessons)+' حصة × '+(d.price?walFmt(d.price)+' '+cur:'سعر الحصة لم يُحدد من الإدارة بعد')):'مجموع العمولات المكتملة'}</small></section>
<section class="wal-card"><span>إجمالي المسحوب</span><b>${cur} ${walFmt(d.withdrawn)}</b><small>ما تم تحويله لحسابك بالفعل${d.pendingRequests?' — وطلبات قيد المراجعة: '+cur+' '+walFmt(d.pendingRequests):''}</small></section>
<section class="wal-card wal-methods"><h2>وسائل استلام الأرباح (البنوك والمحافظ)</h2>
<p>احفظ حسابك البنكي أو محفظتك الإلكترونية (فودافون كاش، إنستاباي، STC Pay وغيرها) ليتم تحويل مستحقاتك عليها مباشرة.</p>
<button class="wal-addbtn" onclick="document.getElementById('walForm').hidden=!document.getElementById('walForm').hidden">＋ إضافة وسيلة استلام</button>
<form id="walForm" hidden onsubmit="return walAddMethod(event)">
<label>وسيلة الاستلام<select id="walKind">${Object.entries(WAL_KINDS).map(([v,k])=>`<option value="${v}">${k[0]}</option>`).join('')}</select></label>
<label>رقم المحفظة / الحساب<input id="walNumber" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx" required></label>
<label>اسم صاحب الحساب<input id="walHolder" placeholder="الاسم كما هو مسجل" required></label>
<button class="wal-addbtn" type="submit">حفظ وسيلة الاستلام</button>
<p id="walFormMsg" class="wal-msg"></p></form>
<div id="walMethods">${d.methods.length?d.methods.map(walMethodCard).join(''):'<p class="wal-empty">لا توجد وسائل استلام محفوظة بعد. أضف وسيلتك الأولى لتستلم مستحقاتك عليها.</p>'}</div></section>
<section class="wal-card wal-statement"><div class="wal-tabs"><span class="on">كشف الحساب التفصيلي (${d.requests.length})</span><span>طلبات السحب (${d.requests.length})</span></div>
${d.requests.length?d.requests.map(r=>`<div class="wal-row"><div><b>طلب سحب ${cur} ${walFmt(r.amount)}</b><small>${esc(r.methodLabel||'')} ${r.createdAt?esc(String(r.createdAt).slice(0,10)):''}</small></div><span class="wal-status">${statusAr[r.status]||esc(r.status)}</span></div>`).join(''):'<p class="wal-empty">لا توجد حركات مالية مسجلة حتى الآن.</p>'}
</section></main>`+footer()}
window.walWithdraw=async()=>{const m=$('#wmsg');if(!walData?.methods?.length){m.textContent='أضف وسيلة استلام أولاً من قسم «وسائل استلام الأرباح» تحت، عشان نحوّل مستحقاتك عليها.';document.querySelector('.wal-methods')?.scrollIntoView({behavior:'smooth'});return}
try{m.textContent='جارٍ إرسال طلب السحب…';const def=walData.methods.find(x=>x.isDefault)||walData.methods[0];
await api('/data/create',{collection:'payoutRequests',data:{amount:Number(walData.available),methodId:def.id}});
m.textContent='أُرسل طلب سحب مستحقاتك للإدارة ✓';setTimeout(()=>commissions(),900)}catch(e){m.textContent=e.message||'تعذر إرسال الطلب'}};
window.walAddMethod=async ev=>{ev.preventDefault();const m=$('#walFormMsg');
try{await api('/wallet/methods',{action:'add',kind:$('#walKind').value,number:$('#walNumber').value,holder:$('#walHolder').value});
m.textContent='اتحفظت وسيلة الاستلام ✓';setTimeout(()=>commissions(),700)}catch(e){m.textContent=e.message||'تعذر حفظ وسيلة الاستلام'}return false};
window.walMethodAction=async(action,id)=>{try{await api('/wallet/methods',{action,id});commissions()}catch(e){const m=$('#wmsg');if(m)m.textContent=e.message||'تعذر تنفيذ الإجراء'}};
window.withdrawTeacher=async()=>{location.hash='#/commissions'};
window.withdraw=async()=>{location.hash='#/commissions'};
async function agentMarketing(){if(!user)return login();if(!profile)return completeProfile();await ensureReferral();const link=inviteLink();app.innerHTML=header()+`<main class="wrap"><h1>📣 أدوات التسويق للوكيل</h1><div class="grid"><div class="card" style="text-align:center"><b>بطاقة الدعوة وQR</b><p class="muted">كودك: <b>${esc(profile.referralCode||'—')}</b></p>${profile.referralCode?qrSvg(link,220):''}<p><input readonly value="${esc(link)}" style="width:100%"></p><button class="btn" onclick="copyInvite()">نسخ رابط الإحالة</button> <a class="btn green" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('انضم لأكاديمية يلا نتعلم من رابطي: '+link)}">مشاركة واتساب</a></div><div class="card"><b>عمولاتي</b><p class="muted">تابع عمولاتك واطلب سحبها من صفحتها الخاصة.</p><a class="btn" href="#/commissions">فتح عمولاتي</a><hr><b>إعلان ممول</b><p class="muted">اطلب إعلاناً داخل الأكاديمية يظهر بعد موافقة الإدارة.</p><a class="btn ghost" href="#/services">طلب إعلان من الخدمات</a></div></div></main>`+footer()}
// ===== المرحلة 2: بروفايل معلم حقيقي + محتوى الإدارة + حجز تجريبي + قانوني =====
const WA='201020423446';
const safeHttps=u=>/^https:\/\/[^\s]+$/i.test(String(u||''))?String(u):'';
const money=(price,currency)=>price===null||price===undefined?'':`${esc(price)} ${esc(currency||'')}`;
const starsText=r=>r?`⭐ ${esc(r)}`:'لا تقييمات بعد';
const publicCache=new Map();
async function publicGet(path){const key=(user?.uid||'guest')+'|'+path;const hit=publicCache.get(key);const now=Date.now();
const load=async()=>{const send=async force=>{const h={};if(user){try{h.Authorization='Bearer '+await user.getIdToken(!!force)}catch{}}return fetch(WORKER+path,{headers:h})};let r=await send(false);if(r.status===401&&user)r=await send(true);let d={};try{d=await r.json()}catch{}if(!r.ok)throw new Error(d.message||d.error||('HTTP '+r.status));publicCache.set(key,{at:Date.now(),data:d});return d};
if(hit&&now-hit.at<20000)return hit.data;
if(hit){load().catch(()=>{});return hit.data}
return load()}
function packageCard(p){const locked=p.priceLocked||!user;const img=safeHttps(p.imageUrl)||(String(p.imageUrl||'').startsWith('/public/package-image/')?WORKER+p.imageUrl:'');return `<div class="card">${img?`<img src="${esc(img)}" style="width:100%;max-height:180px;object-fit:cover;border-radius:16px" alt="صورة ${esc(p.title||'باقة')} في أكاديمية يلا نتعلم" loading="lazy" decoding="async">`:''}<h3>${esc(p.title||'باقة')}</h3>${p.badge?`<span class="badge">${esc(p.badge)}</span>`:''}<p>${esc(p.description||'')}</p><p class="muted">${p.subject?esc(p.subject)+' • ':''}${p.grade?esc(p.grade)+' • ':''}${(p.sessionsCount||p.sessions)?esc(p.sessionsCount||p.sessions)+' حصة':''}${p.durationDays?' • '+esc(p.durationDays)+' يوم':''}</p>${locked?`<p><b>السعر يظهر بعد تسجيل الدخول 🔒</b></p><a class="btn" href="#/login">سجل دخولك لعرض السعر</a>`:`<p><b style="font-size:22px">${money(p.price,p.currency)}</b>${p.compareAtPrice?` <s class="muted">${money(p.compareAtPrice,p.currency)}</s>`:''}</p>${safeHttps(p.easykashUrl)?`<a class="btn" href="${esc(p.easykashUrl)}" target="_blank" rel="noopener">ادفع الآن</a>`:'<p class="muted">الدفع الإلكتروني غير مفعّل لهذه الباقة بعد — تواصل مع الإدارة واتساب لإتمام الاشتراك.</p>'}`}</div>`}
async function teachers(){let list=[];try{const d=await publicGet('/public/teachers');list=d.teachers||[]}catch{try{const s=await getDocs(query(collection(db,'publicProfiles'),limit(50)));list=s.docs.map(d=>({id:d.id,...d.data()})).filter(t=>t.role==='teacher'&&['active','approved'].includes(t.status||'active'))}catch{}}
app.innerHTML=header()+`<main class="wrap"><h1>المعلمون المعتمدون</h1><p class="muted">لا يظهر هنا إلا معلم اعتمدته الإدارة، وببياناته الحقيقية فقط. الأسعار تظهر بعد تسجيل الدخول 🔒</p><input placeholder="ابحث عن معلم أو مادة..." oninput="filterTeachers(this.value)"><div class="grid" id="tgrid">${list.length?list.map(t=>`<a class="card teacher-card" href="#/teacher/${esc(t.id)}">${safeHttps(t.photoUrl||t.photoURL)?`<img src="${esc(t.photoUrl||t.photoURL)}" style="width:110px;height:110px;object-fit:cover;border-radius:50%" alt="صورة ${esc(t.name||'المعلم')}" loading="lazy" decoding="async">`:'<div style="font-size:56px">🧑‍🏫</div>'}<h3>${esc(t.name||'معلم')}</h3><span class="badge">معلم معتمد ✓</span><p>${esc((t.subjects&&t.subjects.join(' • '))||t.subject||'')}</p><p>${starsText(t.rating)}${t.ratingCount?` (${esc(t.ratingCount)} تقييم)`:''}</p><p class="muted">${user?'افتح البروفايل لعرض الباقات والأسعار':'الأسعار تظهر بعد تسجيل الدخول 🔒'}</p></a>`).join(''):'<div class="card">لا معلمون معتمدون منشورون بعد — سيظهر المعلم هنا فور اعتماد الإدارة له ونشر بروفايله.</div>'}</div></main>`+footer()}
function videoEmbed(url){const u=safeHttps(url);if(!u)return '';const yt=u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);if(yt)return `<div style="aspect-ratio:16/9;max-width:720px"><iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}" style="width:100%;height:100%;border:0;border-radius:18px" allowfullscreen loading="lazy" title="فيديو تعريف المعلم"></iframe></div>`;return `<p><a class="btn ghost" href="${esc(u)}" target="_blank" rel="noopener">▶ شاهد فيديو تعريف المعلم</a></p>`}
let currentTeacher=null;
async function teacherProfile(id){app.innerHTML=header()+`<main class="wrap"><div class="card">جارٍ تحميل بروفايل المعلم…</div></main>`+footer();let t=null;try{const d=await publicGet('/public/teacher?id='+encodeURIComponent(id));t=d.teacher}catch(e){app.innerHTML=header()+`<main class="wrap"><h1>بروفايل المعلم</h1><div class="card"><p>${esc(e.message||'هذا المعلم غير منشور أو غير معتمد حالياً.')}</p><a class="btn" href="#/teachers">عرض المعلمين المعتمدين</a></div></main>`+footer();return}
currentTeacher=t;const trialHref=`#/trial?teacher=${encodeURIComponent(t.id)}${t.subject?'&subject='+encodeURIComponent(t.subject):''}`;
app.innerHTML=header()+`<main class="wrap">
<section class="card" style="text-align:center">${safeHttps(t.photoUrl)?`<img src="${esc(t.photoUrl)}" style="width:150px;height:150px;object-fit:cover;border-radius:50%;border:4px solid #d9b36c" alt="صورة ${esc(t.name)}" loading="lazy" decoding="async">`:'<div style="font-size:72px">🧑‍🏫</div>'}<h1>${esc(t.name)}</h1><span class="badge">معلم معتمد ✓</span>${(t.badges||[]).map(b=>` <span class="badge">🏅 ${esc(b)}</span>`).join('')}
<p>${starsText(t.rating)}${t.ratingCount?` • ${esc(t.ratingCount)} تقييم موثّق`:' • كن أول من يقيّم بعد حصتك معه'}</p>
<p class="muted">${(t.subjects||[]).map(esc).join(' • ')}${t.country?' • '+esc(t.country):''}${t.experienceYears?' • خبرة '+esc(t.experienceYears)+' سنة':''}</p>
<p><a class="btn" href="${trialHref}">احجز حصة تجريبية مجانية</a> <a class="btn ghost" href="#/pricing">احجز / اشترك في باقة</a> <button class="btn ghost" id="followBtn" onclick="toggleFollow('${esc(t.id)}')">${user?'متابعة المعلم':'سجل دخولك لمتابعة المعلم'}</button></p>
<p class="muted" id="followMsg">${t.followerCount?esc(t.followerCount)+' متابع':''}</p></section>
${t.extraPhotos&&t.extraPhotos.length?`<section class="sec"><h2>صور المعلم</h2><div class="grid">${t.extraPhotos.map(u=>`<img src="${esc(u)}" style="width:100%;height:200px;object-fit:cover;border-radius:18px" alt="صورة إضافية للمعلم" loading="lazy" decoding="async">`).join('')}</div></section>`:''}
<section class="sec"><h2>نبذة المعلم</h2><div class="card">${t.bio?`<p>${esc(t.bio)}</p>`:'<p class="muted">لم ينشر المعلم نبذته التعريفية بعد.</p>'}${t.qualifications?`<p><b>المؤهلات:</b> ${esc(t.qualifications)}</p>`:''}${(t.grades||[]).length?`<p><b>المراحل:</b> ${t.grades.map(esc).join(' • ')}</p>`:''}${(t.curricula||[]).length?`<p><b>المناهج:</b> ${t.curricula.map(esc).join(' • ')}</p>`:''}</div></section>
<section class="sec"><h2>فيديو التعريف</h2>${t.videoUrl?videoEmbed(t.videoUrl):'<div class="card muted">لا فيديو تعريفي منشور بعد — يظهر هنا بعد رفعه واعتماد الإدارة له.</div>'}</section>
<section class="sec"><h2>جدول المعلم</h2>${t.scheduleText?`<div class="card"><p>${esc(t.scheduleText)}</p></div>`:''}${t.schedule&&t.schedule.length?`<div class="grid">${t.schedule.map(s=>`<div class="card"><b>${esc(s.title||s.subject||'حصة')}</b><p class="muted">${s.subject?esc(s.subject)+' • ':''}${s.grade?esc(s.grade)+' • ':''}${s.day?esc(s.day)+' ':''}${s.time?esc(s.time):''}${s.startsAt?esc(new Date(s.startsAt).toLocaleString('ar-EG-u-nu-latn')):''}${s.timezone?' ('+esc(s.timezone)+')':''}</p></div>`).join('')}</div>`:(t.scheduleText?'':'<div class="card muted">لا مواعيد منشورة في جدول المعلم بعد — احجز حصة تجريبية وستنسّق الإدارة الموعد معك حسب توقيت دولتك.</div>')}</section>
<section class="sec"><h2>باقات هذا المعلم</h2>${t.packages&&t.packages.length?`<div class="grid">${t.packages.map(packageCard).join('')}</div>`:'<div class="card"><p class="muted">لا باقات خاصة بهذا المعلم منشورة بعد.</p><a class="btn ghost" href="#/pricing">عرض باقات الأكاديمية</a></div>'}</section>
<section class="sec"><h2>تقييمات وآراء الطلاب وأولياء الأمور</h2>${t.reviews&&t.reviews.length?`<div class="grid">${t.reviews.map(r=>`<div class="card"><b>${'⭐'.repeat(r.stars)}</b>${r.comment?`<p>${esc(r.comment)}</p>`:'<p class="muted">تقييم بلا تعليق مكتوب.</p>'}<p class="muted">تقييم موثّق من طالب مرتبط بالمعلم${r.createdAt?' • '+esc(String(r.createdAt).slice(0,10)):''}</p></div>`).join('')}</div>`:'<div class="card muted">لا تقييمات منشورة بعد لهذا المعلم.</div>'}
${user&&profile?.role==='student'?`<div class="card mt"><b>قيّم معلمك</b><label>النجوم<select id="rateStars"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></label><label>تعليقك<textarea id="rateComment" rows="2" placeholder="رأيك في الحصة والمعلم"></textarea></label><button class="btn" onclick="rateTeacher('${esc(t.id)}')">إرسال التقييم</button><p id="rateMsg" class="muted">يُقبل التقييم من الطالب المرتبط بالمعلم أو الذي حضر معه فقط.</p></div>`:''}</section>
<p style="text-align:center"><a class="btn" href="${trialHref}">احجز حصة تجريبية مع ${esc(t.name)}</a></p>
</main>`+footer();
if(user&&user.uid!==t.id){try{const d=await api('/social/follows',{userId:t.id});const b=$('#followBtn');if(b)b.textContent=d.isFollowing?'✓ تتابع هذا المعلم — اضغط لإلغاء المتابعة':'متابعة المعلم';const m=$('#followMsg');if(m&&d.followerCount!==undefined)m.textContent=d.followerCount?d.followerCount+' متابع':''}catch{}}}
window.toggleFollow=async id=>{if(!user){location.hash='#/login';return}const b=$('#followBtn');if(b)b.disabled=true;try{const d=await api('/social/follow',{targetId:id});if(b)b.textContent=d.following?'✓ تتابع هذا المعلم — اضغط لإلغاء المتابعة':'متابعة المعلم';const m=$('#followMsg');if(m)m.textContent=d.followerCount?d.followerCount+' متابع':'';toast(d.following?'أنت الآن تتابع هذا المعلم ✓':'أُلغيت المتابعة')}catch(e){toast(e.message||'تعذر تنفيذ المتابعة الآن')}finally{if(b)b.disabled=false}};
window.rateTeacher=async id=>{try{await api('/academy/rating',{teacherId:id,stars:Number($('#rateStars').value),comment:$('#rateComment').value.trim()});$('#rateMsg').textContent='شكراً! سُجّل تقييمك ✓ حدّث الصفحة لتراه.'}catch(e){$('#rateMsg').textContent=e.message||'تعذر إرسال التقييم الآن'}};
async function contentPage(type,title,emptyText,cta){app.innerHTML=header()+`<main class="wrap"><h1>${title}</h1><div class="card">جارٍ التحميل…</div></main>`+footer();let items=[];try{const d=await publicGet('/public/content?type='+encodeURIComponent(type));items=d.items||[]}catch{}
app.innerHTML=header()+`<main class="wrap"><h1>${title}</h1>${items.length?`<div class="grid">${items.map(it=>{const locked=it.priceLocked||!user;const waText=encodeURIComponent(`أريد الاستفسار عن «${it.title}» من متجر أكاديمية يلا نتعلم`);return `<div class="card">${safeHttps(it.imageUrl)?`<img src="${esc(it.imageUrl)}" style="width:100%;max-height:200px;object-fit:cover;border-radius:16px" alt="صورة في أكاديمية يلا نتعلم" loading="lazy" decoding="async">`:`<div style="font-size:52px">${type==='game'?'🎮':type==='store'?'📖':'🎬'}</div>`}<h3>${esc(it.title)}</h3>${it.description?`<p>${esc(it.description)}</p>`:''}<p class="muted">${it.subject?esc(it.subject)+' • ':''}${it.grade?esc(it.grade)+' • ':''}${it.teacherName?'مع '+esc(it.teacherName):''}</p>${it.scheduleText?`<p>🕐 ${esc(it.scheduleText)}${it.timezone?' ('+esc(it.timezone)+')':''}</p>`:''}${it.startsAt?`<p>🕐 ${esc(new Date(it.startsAt).toLocaleString('ar-EG-u-nu-latn'))}${it.timezone?' ('+esc(it.timezone)+')':''}</p>`:''}${type==='store'?(locked?'<p><b>السعر يظهر بعد تسجيل الدخول 🔒</b></p>':(it.price!==undefined?`<p><b style="font-size:20px">${money(it.price,it.currency)}</b></p>`:'')):''}<p>${safeHttps(it.url)?`<a class="btn" href="${esc(it.url)}" target="_blank" rel="noopener">${cta}</a>`:''} ${type==='store'?`<a class="btn green" href="https://wa.me/${WA}?text=${waText}" target="_blank" rel="noopener">اطلب واتساب</a>`:''}</p></div>`}).join('')}</div>`:`<div class="card"><p>${emptyText}</p><p><a class="btn" href="#/trial">احجز حصة تجريبية مجانية</a> <a class="btn ghost" href="https://wa.me/${WA}">اسأل الإدارة واتساب</a></p></div>`}</main>`+footer()}
const GULF_TZ=[['السعودية','Asia/Riyadh'],['قطر','Asia/Qatar'],['الإمارات','Asia/Dubai'],['الكويت','Asia/Kuwait'],['عُمان','Asia/Muscat'],['البحرين','Asia/Bahrain'],['مصر','Africa/Cairo']];
async function trial(){const q=new URLSearchParams(location.hash.split('?')[1]||'');const countryCode={SA:'السعودية',QA:'قطر',AE:'الإمارات',KW:'الكويت',OM:'عُمان',BH:'البحرين',EG:'مصر'}[q.get('country')||'']||'';
let teacherOpts='<option value="">تختار الإدارة المعلم المناسب</option>';try{const d=await publicGet('/public/teachers');teacherOpts+=(d.teachers||[]).map(t=>`<option value="${esc(t.id)}" ${q.get('teacher')===t.id?'selected':''}>${esc(t.name)}${t.subject?' — '+esc(t.subject):''}</option>`).join('')}catch{}
const minDate=new Date(Date.now()+3600000).toISOString().slice(0,16);
app.innerHTML=header()+`<main class="wrap" style="max-width:760px"><h1>احجز حصة تجريبية مجانية 🎓</h1><p class="muted">املأ البيانات وسيصل طلبك لإدارة الأكاديمية، ثم أكّد الحجز برسالة واتساب جاهزة. الحصة التجريبية مجانية ولا يلزم دفع أي مبلغ لحجزها.</p>
<div class="card"><label>اسم ولي الأمر *<input id="tr-parent" value="${esc(profile?.role==='parent'?profile?.name||'':'')}" autocomplete="name"></label>
<label>اسم الطالب *<input id="tr-student" value="${esc(profile?.role==='student'?profile?.name||'':'')}"></label>
<label>رقم واتساب ولي الأمر (مع كود الدولة) *<input id="tr-phone" inputmode="tel" placeholder="+9665xxxxxxxx" value="${esc(profile?.phone||'')}"></label>
<label>الدولة *<select id="tr-country">${GULF_TZ.map(([c,tz])=>`<option value="${c}" data-tz="${tz}" ${countryCode===c?'selected':''}>${c}</option>`).join('')}</select></label>
<label>المنطقة الزمنية *<select id="tr-tz">${GULF_TZ.map(([c,tz])=>`<option value="${tz}">${c} (${tz})</option>`).join('')}</select></label>
<label>المادة *<input id="tr-subject" value="${esc(q.get('subject')||'')}" placeholder="مثال: الرياضيات / الأحياء / اللغة الإنجليزية"></label>
<label>الصف أو المرحلة *<input id="tr-grade" placeholder="مثال: الصف السادس / ثالث ثانوي"></label>
<label>المعلم (اختياري)<select id="tr-teacher">${teacherOpts}</select></label>
<label>الموعد المناسب (بتوقيت دولتك) *<input id="tr-when" type="datetime-local" min="${minDate}"></label>
<label>أو اكتب الموعد المناسب نصاً<input id="tr-when-text" placeholder="مثال: أي يوم بعد المغرب بتوقيت الرياض"></label>
<label>ملاحظات (اختياري)<textarea id="tr-note" rows="2" placeholder="مستوى الطالب أو هدفه أو أي تفاصيل تساعدنا"></textarea></label>
<input id="tr-website" style="display:none" tabindex="-1" autocomplete="off">
<label style="display:flex;gap:8px;align-items:flex-start"><input id="tr-consent" type="checkbox" style="width:auto;margin-top:6px"> أنا ولي الأمر أو بموافقته، وأوافق على تواصل إدارة أكاديمية يلا نتعلم معي على واتساب لتنسيق الحصة التجريبية. *</label>
<button class="btn" style="width:100%" onclick="submitTrial()">إرسال طلب الحصة التجريبية</button>
<p id="tr-msg" class="muted"></p><div id="tr-wa"></div></div></main>`+footer();
const syncTz=()=>{const sel=$('#tr-country');const tz=sel.selectedOptions[0]?.dataset.tz;if(tz)$('#tr-tz').value=tz};$('#tr-country').addEventListener('change',syncTz);syncTz()}
window.submitTrial=async()=>{const v=id=>$(id).value.trim();const msg=$('#tr-msg');const data={parentName:v('#tr-parent'),studentName:v('#tr-student'),phone:v('#tr-phone'),country:v('#tr-country'),timezone:v('#tr-tz'),subject:v('#tr-subject'),grade:v('#tr-grade'),teacherId:v('#tr-teacher'),preferredText:v('#tr-when-text'),note:v('#tr-note'),consent:$('#tr-consent').checked,website:v('#tr-website'),source:'website-trial'};
const when=v('#tr-when');if(when){const m=when.match(/^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/);if(m){const guess=Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5]);const parts=new Intl.DateTimeFormat('en-US',{timeZone:data.timezone,hour12:false,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(new Date(guess));const o={};parts.forEach(x=>o[x.type]=x.value);const asUtc=Date.UTC(+o.year,+o.month-1,+o.day,+o.hour%24,+o.minute,+o.second);data.preferredAt=new Date(guess-(asUtc-guess)).toISOString()}}
if(data.parentName.length<2||data.studentName.length<2)return msg.textContent='اكتب اسم ولي الأمر واسم الطالب.';
if(!/^\+?[0-9\s-]{8,18}$/.test(data.phone))return msg.textContent='اكتب رقم واتساب صحيحاً مع كود الدولة.';
if(!data.subject||!data.grade)return msg.textContent='اكتب المادة والصف أو المرحلة.';
if(!data.preferredAt&&!data.preferredText)return msg.textContent='اختر الموعد المناسب أو اكتبه نصاً.';
if(!data.consent)return msg.textContent='يلزم تأكيد موافقة ولي الأمر على التواصل.';
msg.textContent='جارٍ إرسال طلبك…';
try{const d=await api('/public/trial-request',data);const teacherName=$('#tr-teacher').selectedOptions[0]?.textContent||'';
const lines=['طلب حصة تجريبية مجانية — أكاديمية يلا نتعلم',`ولي الأمر: ${data.parentName}`,`الطالب: ${data.studentName}`,`واتساب: ${data.phone}`,`الدولة: ${data.country} (${data.timezone})`,`المادة: ${data.subject}`,`الصف: ${data.grade}`];
if(data.teacherId)lines.push(`المعلم المطلوب: ${teacherName}`);
lines.push(`الموعد المناسب: ${data.preferredAt?new Date(data.preferredAt).toLocaleString('ar-EG-u-nu-latn',{timeZone:data.timezone})+' بتوقيت '+data.country:data.preferredText}`);
if(data.note)lines.push(`ملاحظات: ${data.note}`);
if(d.trialId)lines.push(`رقم الطلب: ${d.trialId}`);
try{window.ynTrack&&window.ynTrack('trial_request',{})}catch(e){} msg.innerHTML='✅ وصل طلبك لإدارة الأكاديمية. اضغط الزر الأخضر لتأكيد الحجز واتساب حتى نرد عليك أسرع.';
$('#tr-wa').innerHTML=`<a class="btn green" style="width:100%;text-align:center" target="_blank" rel="noopener" href="https://wa.me/${WA}?text=${encodeURIComponent(lines.join('\n'))}">تأكيد الحجز عبر واتساب +201020423446</a>`}
catch(e){msg.textContent=e.message||'تعذر إرسال الطلب الآن، حاول مرة أخرى أو تواصل واتساب.'}};
function legalPage(title,sections){app.innerHTML=header()+`<main class="wrap" style="max-width:860px"><h1>${title}</h1><p class="muted">أكاديمية يلا نتعلم — أكاديمية للتعليم عن بعد. آخر تحديث: 2 يناير 2027. للتواصل: واتساب <a href="https://wa.me/${WA}">+201020423446</a></p>${sections.map(([h,b])=>`<section class="card" style="margin:14px 0"><h2>${h}</h2>${b}</section>`).join('')}<nav class="card" aria-label="روابط السياسات"><b>سياسات الأكاديمية:</b> <a href="#/privacy">سياسة الخصوصية</a> • <a href="#/login-policy">سياسة تسجيل الدخول والأمان</a> • <a href="#/terms">الشروط والأحكام</a> • <a href="#/delete-account">حذف الحساب والبيانات</a></nav></main>`+footer()}
function terms(){legalPage('الشروط والأحكام',[
['1) طبيعة الخدمة','<p>تقدّم أكاديمية يلا نتعلم دروساً وحصصاً تعليمية عن بعد عبر الإنترنت في مواد ومناهج مختلفة، مع تركيز خاص على طلاب دول الخليج العربي. تُقدَّم الحصص في المواعيد المتفق عليها مع الإدارة أو المعلم، وقد تتغير المواعيد بالتنسيق المسبق عند الحاجة.</p>'],
['2) الحسابات وموافقة ولي الأمر','<p>ينشئ الطالب البالغ حسابه بنفسه، أما الطالب أقل من 16 سنة فيسجّل له ولي أمره ويتابع حسابه وتقدمه. بتسجيلك تؤكد صحة بياناتك ومسؤوليتك عن الحفاظ على سرية كلمة السر وعدم مشاركة حسابك مع غيرك. يحق للإدارة إيقاف أي حساب يُساء استخدامه أو تُقدَّم فيه بيانات مضللة.</p>'],
['3) الحصة التجريبية','<p>الحصة التجريبية مجانية لحجزها وتجربتها، ولا يلزمك بعدها الاشتراك في أي باقة. تُنسَّق مواعيدها مع الإدارة حسب توقيت دولة الطالب وتوفر المعلم المناسب.</p>'],
['4) الباقات والأسعار والدفع','<p>تظهر أسعار الباقات بعد تسجيل الدخول. الدفع الإلكتروني عبر EasyKash لا يُعد معتمداً إلا إذا نشرته إدارة الأكاديمية بنفسها داخل صفحة الباقة في هذا الموقع وظهر زر «ادفع الآن» عليها. إن لم يظهر الزر، يتم أي اشتراك بالتنسيق المباشر مع الإدارة عبر واتساب، ويُثبَّت الاشتراك بعد تأكيد الإدارة استلام المقابل المتفق عليه. لا ترسل أي مبلغ لأي جهة أو رقم غير معلن من الإدارة داخل الموقع.</p>'],
['5) الإلغاء والاسترداد','<p>إذا رغبت في إلغاء اشتراك أو طلب استرداد، تواصل مع الإدارة واتساب على الرقم المعلن في هذه الصفحة مع إثبات الدفع إن وجد. تراجع الإدارة الطلب حسب الحصص المستهلكة فعلاً وسبب الإلغاء، وترد عليك بما يمكن تنفيذه. لا يوجد استرداد تلقائي من داخل الموقع لأن الدفع الإلكتروني غير مفعّل بعد.</p>'],
['6) قواعد الحضور والسلوك','<p>يلتزم الطالب وولي الأمر باحترام المعلمين وبقية الطلاب، وعدم تسجيل الحصص أو نشرها أو مشاركة روابطها أو موادها التعليمية خارج الأكاديمية دون إذن الإدارة. المحتوى التعليمي والملازم المقدمة للاستخدام الشخصي للطالب المشترك فقط.</p>'],
['7) المجتمع والسلامة','<p>يخضع مجتمع الأكاديمية لإشراف الإدارة، وقد تُراجع المنشورات قبل ظهورها حمايةً للأطفال. يُمنع نشر أرقام الهواتف أو الروابط الخارجية أو أي بيانات شخصية داخل المجتمع، ويحق للإدارة حذف أي محتوى مخالف وإيقاف صاحبه.</p>'],
['8) حدود المسؤولية والتعديلات','<p>تبذل الأكاديمية جهدها لاستمرار الخدمة وجودتها، لكنها لا تضمن عدم حدوث أعطال تقنية خارجة عن إرادتها، وتُعوَّض الحصة المتأثرة بموعد بديل بالتنسيق مع الإدارة. قد تُحدَّث هذه الشروط، ويُنشر أي تحديث في هذه الصفحة بتاريخه.</p>'],
['9) التواصل','<p>لأي سؤال عن هذه الشروط أو عن اشتراكك، تواصل مع إدارة الأكاديمية واتساب: <a href="https://wa.me/201020423446">+201020423446</a>.</p>']])}
function privacy(){legalPage('سياسة الخصوصية',[
['1) البيانات التي نجمعها','<p>نجمع البيانات اللازمة لتشغيل الأكاديمية فقط، مثل: الاسم، وصفة الحساب (طالب/ولي أمر/معلم/وكيل)، والدولة والصف أو المادة، ورقم واتساب، والبريد الإلكتروني المستخدم في تسجيل الدخول، وبيانات التعلم مثل الحصص والواجبات والدرجات والتقارير، وطلبات الحصة التجريبية. من المعلمين والوكلاء قد نطلب صورة شخصية وفيديو تعريفياً وبطاقة هوية للتحقق، وبطاقة الهوية للإدارة فقط ولا تُنشر أبداً.</p>'],
['2) كيف نستخدم البيانات','<p>نستخدم بياناتك لإنشاء حسابك وتشغيل الحصص والمتابعة والتقارير، والتواصل معك بشأن الحجز والمواعيد والاشتراك، وحماية الأطفال وسلامة المجتمع، وتحسين الخدمة. لا نبيع بيانات الطلاب أو أولياء الأمور، ولا نستخدمها في إعلانات موجهة للأطفال.</p>'],
['3) بيانات الأطفال وموافقة ولي الأمر','<p>الطالب أقل من 16 سنة يسجّل له ولي أمره بموافقته ويتابع تقدمه. لا نطلب من الطفل بيانات لا تحتاجها العملية التعليمية، ويحق لولي الأمر طلب الاطلاع على بيانات ابنه أو تصحيحها أو حذفها بالتواصل مع الإدارة.</p>'],
['4) من يرى بياناتك','<p>ترى إدارة الأكاديمية البيانات اللازمة للإشراف والتشغيل. يرى المعلم بيانات طلابه المرتبطين به اللازمة للتدريس والمتابعة، ويرى ولي الأمر تقارير أبنائه المرتبطين به. تظهر للزوار فقط بيانات المعلم المعتمد المنشورة في بروفايله العام (كالاسم والمادة والنبذة والصورة المعتمدة)، ولا تظهر أرقام الهواتف أو البريد أو بطاقة الهوية أبداً.</p>'],
['5) الخدمات التقنية','<p>يعمل الموقع والتطبيق على خدمات تقنية لاستضافة الموقع وقاعدة البيانات وتسجيل الدخول، وتُحفظ البيانات لدى مقدمي هذه الخدمات بغرض التشغيل فقط. قد تُحفظ على جهازك بيانات محلية بسيطة مثل حالة تسجيل الدخول وتثبيت التطبيق.</p>'],
['قياس الزيارات ورصد الأخطاء','<p>إذا فعّلت إدارة الأكاديمية أدوات قياس الزيارات (Google Analytics أو Meta Pixel) فلن تُحمّل إلا بعد موافقتك من شريط الموافقة، ويمكنك الرفض وسيعمل الموقع كاملاً. تُرسل أحداث عامة فقط مثل زيارة صفحة أو الضغط على واتساب أو طلب حصة تجريبية، دون اسمك أو رقمك أو بريدك. كما قد تُرسل رسائل أخطاء تقنية مختصرة من متصفحك إلى إدارة الأكاديمية لإصلاح الأعطال، بعد حذف البريد وأرقام الهواتف والرموز منها، ودون محتوى حسابك أو واجباتك.</p>'],
['6) الدفع','<p>لا نجمع بيانات بطاقات دفع داخل الموقع. عند ظهور زر دفع EasyKash على باقة نشره إدارة الأكاديمية، يتم الدفع عبر صفحة مزود الدفع نفسه لا داخل موقعنا.</p>'],
['7) الاحتفاظ بالبيانات وحذفها','<p>نحتفظ ببياناتك طوال فترة استخدامك للخدمة وبما يلزم للتشغيل والسجلات التعليمية والمالية وسلامة الأطفال. يمكنك طلب حذف حسابك وبياناتك من صفحة <a href="#/delete-account">حذف الحساب</a> أو واتساب، وتراجع الإدارة الطلب وتتحقق من هويتك قبل التنفيذ، وقد تبقى سجلات محدودة يلزم الاحتفاظ بها لأسباب مالية أو أمنية.</p>'],
['8) ملفات الجهاز والتخزين المحلي','<p>قد يحفظ الموقع على جهازك بيانات تقنية لازمة لاستمرار تسجيل الدخول وتفضيلاتك وحالة الموافقة على قياس الزيارات ومسودة التسجيل وبيانات الإحالة المؤقتة وإعدادات الإشعارات. لا نستخدم هذا التخزين لبيع بياناتك. يمكنك مسحه من إعدادات المتصفح، لكن قد تحتاج بعدها لتسجيل الدخول أو ضبط تفضيلاتك من جديد.</p>'],
['9) تسجيل الدخول بجوجل والخدمات الخارجية','<p>إذا اخترت «المتابعة بحساب جوجل» نستقبل من جوجل بيانات حسابك الأساسية اللازمة لإنشاء حسابك أو دخولك، مثل الاسم والبريد وصورة الحساب إن توفرت، ولا نستقبل كلمة سر جوجل. يعمل الموقع على خدمات استضافة وقاعدة بيانات وتسجيل دخول وتشغيل تقني، وتُعالج البيانات لدى مقدميها بغرض تشغيل الخدمة وحمايتها فقط. عند استخدام واتساب أو بوابة دفع خارجية تنطبق أيضاً سياسات تلك الجهات على تعاملك المباشر معها.</p>'],
['10) أمان البيانات','<p>نقيّد الوصول إلى البيانات حسب صفة الحساب، ونراجع صور المعلمين والوكلاء قبل نشرها، وبطاقة الهوية للإدارة فقط. مع ذلك لا توجد وسيلة نقل أو تخزين إلكتروني آمنة بنسبة مطلقة، فحافظ على كلمة سرك ولا تشاركها، وأبلغ الإدارة فوراً إذا اشتبهت في دخول غير مصرح به لحسابك.</p>'],
['11) تحديثات هذه السياسة','<p>قد نحدّث سياسة الخصوصية عند تغير الخدمة أو أدواتها، وننشر النسخة الجديدة هنا بتاريخ تحديثها. استمرارك في استخدام الحساب بعد النشر يعني علمك بالتحديث، ويمكنك التواصل مع الإدارة لأي استفسار أو اعتراض.</p>'],
['12) حقوقك والتواصل','<p>يمكنك طلب الاطلاع على بياناتك أو تصحيحها أو حذفها، أو الاعتراض على أي استخدام، بالتواصل مع إدارة الأكاديمية واتساب: <a href="https://wa.me/201020423446">+201020423446</a>. قد نطلب ما يثبت أنك صاحب الحساب أو ولي أمر الطالب قبل تنفيذ الطلب حمايةً لبياناتك.</p>']])}
function loginPolicy(){legalPage('سياسة تسجيل الدخول والأمان',[
['1) من يمكنه إنشاء حساب وتسجيل الدخول','<p>يمكن إنشاء حساب كطالب أو ولي أمر أو معلم أو وكيل تعليمي. لكل حساب صفة واحدة ولوحة وصلاحيات خاصة بصفته، ولا يفتح تسجيل الدخول صلاحيات صفة أخرى. حساب الإدارة خاص بإدارة الأكاديمية فقط ولا يظهر ضمن اختيارات التسجيل العام.</p>'],
['2) طرق تسجيل الدخول المتاحة','<p>يمكنك الدخول بالبريد الإلكتروني وكلمة السر، أو اختيار «المتابعة بحساب جوجل» إذا كانت الخدمة مفعّلة على نطاق الموقع. عند إنشاء حساب جديد بجوجل تختار صفتك وتكمل بيانات ملفك المطلوبة قبل فتح لوحتك. لا توجد طريقة دخول مباشرة بكود واتساب داخل الموقع حالياً؛ رابط واتساب يرسل طلب تأكيد هوية للإدارة ولا يعني إرسال كود دخول تلقائي.</p>'],
['3) بيانات صحيحة وحساب واحد','<p>اكتب اسمك وبيانات تواصلك صحيحة وحدّثها عند تغيرها. لا تنشئ حساباً باسم شخص آخر، ولا تستخدم حساب طالب أو معلم أو ولي أمر غيرك. إذا اخترت صفة لا تطابق حسابك المسجل فلن يفتح الموقع لوحة الصفة الأخرى، وسيطلب منك اختيار صفتك الصحيحة.</p>'],
['4) الأطفال وولي الأمر','<p>الطالب أقل من 16 سنة يسجّل له ولي أمره ويربطه بحسابه ويتابع تقدمه. لا يشارك الطالب كلمة سره مع زملائه أو أي شخص خارج أسرته وإدارة الأكاديمية عند الحاجة للتحقق، ولا تنشر بيانات الدخول في المجتمع أو الحصص.</p>'],
['5) كلمة السر ومسؤوليتك عن الحساب','<p>اختر كلمة سر قوية لا تستخدمها في حسابات مهمة أخرى، ولا ترسلها لأي شخص. إدارة الأكاديمية لا تطلب كلمة سرك أو كود تحققك أو بيانات بطاقتك عبر واتساب أو المجتمع. أنت مسؤول عن النشاط الذي يتم من حسابك بعد دخولك، فاخرج من الحساب عند استخدام جهاز مشترك.</p>'],
['6) نسيان كلمة السر واستعادة الحساب','<p>استخدم رابط «نسيت كلمة السر؟» في صفحة الدخول لتصلك رسالة إعادة التعيين على بريدك المسجل. إذا لم تستطع الوصول إلى بريدك، تواصل مع الإدارة واتساب من الرقم المسجل في حسابك، وقد تطلب الإدارة ما يثبت هويتك أو صلتك بالطالب قبل مساعدتك، حمايةً لحسابك من انتحال الغير.</p>'],
['7) اعتماد المعلم والوكيل وحالات الحساب','<p>قد يبقى حساب المعلم أو الوكيل بانتظار اعتماد الإدارة قبل ظهوره للطلاب أو فتح كامل صلاحياته. الصور والنبذات والمنشورات قد تحتاج مراجعة قبل النشر. يحق للإدارة إيقاف أو رفض أو تعطيل أي حساب يقدم بيانات مضللة أو يسيء استخدام المنصة أو يهدد سلامة الأطفال، مع إمكانية التواصل لطلب مراجعة القرار.</p>'],
['8) جلسة الدخول والجهاز','<p>قد تبقى جلستك مسجلة على جهازك لتسهيل عودتك، لذلك احمِ هاتفك وحاسوبك بقفل شاشة، وسجّل الخروج من الأجهزة المشتركة. إذا فقدت جهازك أو اشتبهت في دخول غير مصرح به، غيّر كلمة السر فوراً وتواصل مع الإدارة.</p>'],
['9) محاولات الدخول غير المصرح بها','<p>يُمنع تخمين كلمات سر الغير أو استخدام بيانات مسربة أو أدوات آلية لاختراق الحسابات أو تجاوز الصلاحيات. قد تُقيّد محاولات الدخول المتكررة أو تُوقف الحسابات المشتبه بها مؤقتاً لحماية المستخدمين، وقد تُراجع سجلات الأمان التقنية عند وجود بلاغ.</p>'],
['10) الخصوصية وحذف الحساب','<p>تُعالج بيانات حسابك وفق <a href="#/privacy">سياسة الخصوصية</a>. يمكنك طلب حذف حسابك وبياناتك من <a href="#/delete-account">صفحة حذف الحساب</a> أو عبر واتساب، وستتحقق الإدارة من هويتك قبل التنفيذ.</p>'],
['11) تحديث السياسة والتواصل','<p>قد تُحدّث هذه السياسة عند إضافة طريقة دخول أو تغيير إجراءات الأمان، وتُنشر النسخة الجديدة هنا بتاريخها. للمساعدة في الدخول أو الإبلاغ عن مشكلة أمنية تواصل واتساب: <a href="https://wa.me/201020423446">+201020423446</a>، ولا ترسل كلمة سرك في رسالتك.</p>']])}
function deleteAccount(){legalPage('حذف الحساب والبيانات',[
['ماذا يحدث عند حذف حسابك؟','<p>بعد مراجعة الإدارة طلبك والتحقق من هويتك وتنفيذه، يُحذف ملف حسابك وبروفايلك العام وبياناتك الشخصية من أنظمة الأكاديمية، ولن تتمكن من الدخول بهذا الحساب أو استرجاع تقدمك وواجباتك وتقاريرك. قد تبقى سجلات محدودة يلزم الاحتفاظ بها لأسباب مالية أو أمنية أو لحماية الأطفال، دون استخدامها في التسويق.</p>'],
['إذا كنت مسجلاً دخولك الآن',user?`<p>أنت مسجل دخولك${profile?.name?' باسم '+esc(profile.name):''}. اكتب سبب الحذف (اختياري) وأكّد الطلب، وسيصل لقائمة إدارة الأكاديمية لمراجعته والتواصل معك قبل التنفيذ.</p><label>سبب الحذف (اختياري)<textarea id="del-reason" rows="2"></textarea></label><label style="display:flex;gap:8px;align-items:flex-start"><input id="del-confirm" type="checkbox" style="width:auto;margin-top:6px"> أؤكد أنني أريد حذف حسابي وبياناتي من أكاديمية يلا نتعلم.</label><button class="btn red" onclick="submitDelete()">إرسال طلب حذف الحساب</button><p id="del-msg" class="muted"></p>`:'<p>سجّل دخولك أولاً ثم عد لهذه الصفحة لإرسال طلب الحذف من حسابك مباشرة.</p><p><a class="btn" href="#/login">تسجيل الدخول</a></p>'],
['إذا لم تستطع تسجيل الدخول','<p>تواصل مع إدارة الأكاديمية واتساب على <a href="https://wa.me/201020423446?text='+encodeURIComponent('أطلب حذف حسابي وبياناتي من أكاديمية يلا نتعلم')+'">+201020423446</a> واذكر اسمك والبريد أو رقم الواتساب المسجل به الحساب. ستتحقق الإدارة من هويتك (أو من أنك ولي أمر الطالب) قبل تنفيذ الحذف، حمايةً لحسابك من طلبات الغير.</p>'],
['أولياء الأمور والأطفال','<p>يحق لولي الأمر طلب حذف حساب ابنه وبياناته بنفس الطرق أعلاه، مع ما يثبت صلته بالطالب المسجل لدينا.</p>']])}
window.submitDelete=async()=>{const m=$('#del-msg');if(!$('#del-confirm')?.checked){m.textContent='أكّد أولاً أنك تريد حذف حسابك وبياناتك.';return}try{const d=await api('/account/delete-request',{confirm:true,reason:$('#del-reason').value.trim()});m.innerHTML=d.alreadyRequested?'✅ طلب حذف حسابك مسجل بالفعل وبانتظار مراجعة الإدارة.':'✅ وصل طلب حذف حسابك لإدارة الأكاديمية، وستتواصل معك للتحقق قبل التنفيذ.'}catch(e){m.textContent=e.message||'تعذر إرسال الطلب الآن، تواصل واتساب مع الإدارة.'}};

function roleGuard(allowed,title){if(!user){location.hash='#/login';return false}if(!profile){completeProfile();return false}if(profile.role==='admin'||allowed.includes(profile.role))return true;app.innerHTML=header()+`<main class="wrap"><section class="card" style="text-align:center;padding:36px 20px"><div style="font-size:44px">🚫</div><h1>هذه الصفحة ليست لحسابك</h1><p class="muted">صفحة «${title}» متاحة لحساب: <b>${allowed.map(r=>roles[r]?.[0]||r).join(' أو ')}</b>، وحسابك الحالي: <b>${roles[profile.role]?.[0]||profile.role}</b>.</p><p><a class="btn" href="#/dashboard">العودة للوحتي</a></p></section></main>`+footer();return false}
async function myStudents(){if(!roleGuard(['teacher'],'طلابي'))return;let list=[];try{const s=await getDocs(query(collection(db,'enrollments'),where('teacherId','==',user.uid),limit(100)));list=s.docs.map(d=>({id:d.id,...d.data()}))}catch{}try{const s=await getDocs(query(collection(db,'users'),where('referredBy','==',user.uid),limit(100)));s.docs.forEach(d=>{const x={id:d.id,...d.data()};if(x.role==='student'&&!list.some(y=>y.uid===x.id||y.id===x.id))list.push(x)})}catch{}
app.innerHTML=header()+`<main class="wrap"><h1>👥 طلابي</h1><p class="muted">الطلاب المشتركون معك والمنضمون برابط دعوتك في مادتك. بياناتهم التفصيلية خاصة ولا تظهر للعامة.</p>${list.length?`<div class="grid">${list.map(s=>`<div class="card"><b>${esc(s.name||s.studentName||'طالب')}</b><p class="muted">${esc(s.subject||s.targetTitle||profile?.subject||'')} ${s.grade?'• '+esc(s.grade):''} ${s.country?'• '+esc(s.country):''}</p><p>الحالة: <b>${esc(s.status||'نشط')}</b></p><p><a class="btn ghost" href="#/schedule">جدول الحصص</a> <a class="btn ghost" href="#/homework">الواجبات</a></p></div>`).join('')}</div>`:`<div class="card"><p>لا طلاب مرتبطون بحسابك بعد. شارك رابط دعوتك لينضم طلابك تحت حسابك في مادتك.</p><p class="muted">كودك: <b>${esc(profile?.referralCode||'—')}</b></p><button class="btn" onclick="copyInvite()">نسخ رابط الدعوة</button> <a class="btn ghost" href="#/community">المجتمع</a></div>`}</main>`+footer()}
function loadFail(name){app.innerHTML=header()+`<main class="wrap"><section class="card" style="text-align:center;padding:36px 20px"><div style="font-size:44px">⚠️</div><h1>تعذّر تحميل ${name}</h1><p class="muted">تحقق من اتصالك بالإنترنت ثم حدّث الصفحة. لو تكرر الخطأ تواصل مع إدارة الأكاديمية واتساب.</p><p><button class="btn" onclick="location.reload()">تحديث الصفحة</button> <a class="btn ghost" href="https://wa.me/201020423446">واتساب الإدارة</a></p></section></main>`+footer()}
function route(force=false){if(!authReady){if(window.__ynBootHold&&!bootDone)bootSkeleton();return}let h=location.hash||'#/';let p=h.split('?')[0];if(user&&profile&&(p==='#/'||p==='#'||p.startsWith('#/login')&&!p.startsWith('#/login-policy')||p.startsWith('#/register')||p.startsWith('#/complete-profile'))){history.replaceState(null,'','#/dashboard');h='#/dashboard';p=h}else if(user&&!profile&&(p==='#/'||p==='#'||p.startsWith('#/login')&&!p.startsWith('#/login-policy')||p.startsWith('#/register'))){history.replaceState(null,'','#/complete-profile');h='#/complete-profile';p=h}bootDone=true;window.__ynBooted=true;document.documentElement.classList.remove('yn-boot-hold');
const sig=[h,user?.uid||'',profile?.role||'',profile?.status||''].join('|');
if(!force&&sig===lastRouteSig)return;lastRouteSig=sig;navSeq++;scrollMemory.set(currentHash,scrollY);currentHash=h;
document.body.classList.add('yn-navigating');const hashChanged=window.__ynLastScrolledHash!==h;window.__ynLastScrolledHash=h;if(hashChanged)requestAnimationFrame(()=>{const y=restoreScroll?(scrollMemory.get(h)||0):0;restoreScroll=false;scrollTo({top:y,behavior:'instant'})});setTimeout(()=>document.body.classList.remove('yn-navigating'),180);
if(user&&profile&&profile.role!=='admin'&&['suspended','rejected','disabled'].includes(profile.status)&&!p.startsWith('#/profile')&&!p.startsWith('#/delete-account')&&!p.startsWith('#/terms')&&!p.startsWith('#/privacy')&&!p.startsWith('#/login-policy'))return accountStatusScreen();
if(p==='#/'||p==='#')return user?dashboard():landing();
if(p.startsWith('#/login-policy'))return loginPolicy();if(p.startsWith('#/login'))return login();if(p.startsWith('#/register'))return register();
if(p.startsWith('#/complete-profile'))return completeProfile();
if(p.startsWith('#/agent-marketing'))return roleGuard(['agent'],'أدوات التسويق للوكيل')&&agentMarketing();
if(p.startsWith('#/my-students'))return myStudents();
if(p.startsWith('#/dashboard'))return dashboard();if(p.startsWith('#/community'))return openModule('community',m=>m.renderCommunity(ctx()),'جارٍ فتح المجتمع…',()=>community());
if(p.startsWith('#/chat'))return chatPage();if(p.startsWith('#/pricing'))return pricing();if(p.startsWith('#/teachers'))return teachers();
if(p.startsWith('#/teacher/'))return teacherProfile(decodeURIComponent(p.slice('#/teacher/'.length)));
if(p.startsWith('#/admin'))return profile?.role==='admin'?openModule('admin',m=>m.renderAdmin(ctx()),'جارٍ فتح الإدارة…',()=>loadFail('صفحة الإدارة')):simple('الإدارة','هذه الصفحة للإدارة فقط.');
if(p.startsWith('#/schedule'))return openModule('services',m=>m.renderSchedule(ctx()),'جارٍ فتح الجداول…',()=>schedule());
if(p.startsWith('#/teacher-tools'))return openModule('services',m=>m.renderTools(ctx()),'جارٍ فتح أدواتي…',()=>tools());
if(p.startsWith('#/homework'))return openModule('services',m=>m.renderHomework(ctx()),'جارٍ فتح الواجبات…',()=>loadFail('الواجبات'));
if(p.startsWith('#/exams'))return openModule('services',m=>m.renderExams(ctx()),'جارٍ فتح الامتحانات…',()=>loadFail('الامتحانات'));
if(p.startsWith('#/notifications'))return notifications();
if(p.startsWith('#/wallet'))return wallet();
if(p.startsWith('#/placement'))return placement();
if(p.startsWith('#/country/'))return openModule('dev',m=>m.renderCountry(ctx(),p.slice('#/country/'.length)||'sa'),'جارٍ فتح صفحة الدولة…',()=>loadFail('صفحة الدولة'));
if(p.startsWith('#/push'))return openModule('dev',m=>m.renderPush(ctx()),'جارٍ فتح الإشعارات…',()=>loadFail('الإشعارات'));
if(p.startsWith('#/parent-reports'))return roleGuard(['parent'],'تقارير أبنائي')&&openModule('dev',m=>m.renderParentReports(ctx()),'جارٍ فتح التقارير…',()=>loadFail('تقارير ولي الأمر'));
if(p.startsWith('#/test-center'))return openModule('dev',m=>m.renderTestCenter(ctx()),'جارٍ فتح مركز الاختبار…',()=>loadFail('مركز الاختبار'));
if(p.startsWith('#/parent-report')){location.hash='#/parent-reports';return}
if(p.startsWith('#/commissions'))return roleGuard(['teacher','agent'],'المستحقات والعمولات')&&commissions();
if(p.startsWith('#/free-lessons'))return contentPage('freeLesson','دروس مجانية 🎬','لا دروس مجانية منشورة بعد — ستظهر هنا فور إضافتها من الإدارة بمواعيدها وروابطها.','▶ شاهد الدرس / انضم');
if(p.startsWith('#/games'))return contentPage('game','الألعاب التعليمية 🎮','لا ألعاب منشورة بعد — ستظهر هنا فور إضافتها من الإدارة.','🎮 العب الآن');
if(p.startsWith('#/store'))return contentPage('store','متجر الملازم 📖','لا ملازم منشورة بعد — ستظهر هنا فور إضافتها من الإدارة بصورها وأسعارها بعد تسجيل الدخول.','فتح الملزمة');
if(p.startsWith('#/trial'))return trial();
if(p.startsWith('#/profile'))return openModule('services',m=>m.renderProfile(ctx()),'جارٍ فتح ملفي…',()=>simple('ملفي','صورتك وبطاقتك وبياناتك تُرفع من حسابك وتظهر للطلاب بعد موافقة الإدارة. بطاقة الهوية للإدارة فقط ولا تُنشر أبداً.'));
if(p.startsWith('#/services'))return openModule('services',m=>m.renderServices(ctx()),'جارٍ فتح الخدمات…',()=>simple('خدمات الأكاديمية','الفصل الافتراضي والسبورة والواجبات والمكتبة وبنك الأسئلة والمساعد الذكي وكل خدمات يلا نتعلم من حسابك بعد تسجيل الدخول.'));
if(p.startsWith('#/assistant'))return assistant();
if(p.startsWith('#/achievements')){if(!user)return login();const b=Array.isArray(profile?.badges)?profile.badges:[];app.innerHTML=header()+`<main class="wrap"><h1>🏅 الشارات والإنجازات</h1><div class="stats"><div class="stat"><b>${profile?.points??'—'}</b>نقاطي</div><div class="stat"><b>${b.length||'—'}</b>شاراتي</div><div class="stat"><b>${profile?.certificatesCount??'—'}</b>شهاداتي</div></div><div class="card mt">${b.length?b.map(x=>`<p>🏆 <b>${esc(x.name||x)}</b> ${x.date?esc(x.date):''}</p>`).join(''):'<p>لا شارات بعد — أكمل حصصك وواجباتك وتحديات المجتمع لتكسب أول شارة.</p>'}<p><a class="btn" href="#/community">تحديات المجتمع</a> <a class="btn ghost" href="#/dashboard">لوحتي</a></p></div></main>`+footer();return}
if(p.startsWith('#/trust'))return simple('الثقة والسلامة','مجتمع مراقب، روابط غير الإدارة مرفوضة، بطاقة هوية المعلم للإدارة فقط، ولا إعلانات موجهة للأطفال ولا بيع لبيانات الطلاب.');
if(p.startsWith('#/about'))return simple('عن أكاديمية يلا نتعلم','أكاديمية للتعليم عن بعد تدرّس جميع المواد والمناهج لجميع الفئات العمرية مع تركيز خاص على دول الخليج العربي.');
if(p.startsWith('#/terms'))return terms();
if(p.startsWith('#/privacy'))return privacy();
if(p.startsWith('#/login-policy'))return loginPolicy();
if(p.startsWith('#/delete-account'))return deleteAccount();
app.innerHTML=header()+`<main class="wrap"><section class="card" style="text-align:center;padding:36px 20px"><div style="font-size:44px">🧭</div><h1>الصفحة غير موجودة</h1><p class="muted">الرابط اللي فتحته مش موجود أو اتنقل. ارجع للرئيسية أو تواصل معنا واتساب.</p><p><a class="btn" href="#/">الصفحة الرئيسية</a> <a class="btn ghost" href="https://wa.me/201020423446">واتساب الإدارة</a></p></section></main>`+footer()}
addEventListener('popstate',()=>{restoreScroll=true});
addEventListener('hashchange',()=>route(true));
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href^="#/"]');if(a&&a.getAttribute('href')===(location.hash||'#/')){e.preventDefault();scrollTo({top:0,behavior:'smooth'})}});
loadSettings().catch(()=>{});
const idlePrefetch=()=>{if(navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||''))return;if(user){loadModule('services').catch(()=>{});loadModule('community').catch(()=>{});if(profile?.role==='admin')loadModule('admin').catch(()=>{});if(profile?.role==='parent')loadModule('parent').catch(()=>{})}};
if('requestIdleCallback'in window)requestIdleCallback(idlePrefetch,{timeout:3500});else setTimeout(idlePrefetch,2500);
let authSeq=0;onAuthStateChanged(auth,async u=>{if(authBusy)return;const seq=++authSeq;user=u;if(readGoogleIntent()){try{if(await handleGoogleRedirect())return}catch{}}if(seq!==authSeq)return;await loadProfile(u);if(seq!==authSeq||authBusy)return;if(u){setHint('in');if(profile)cacheProfile()}else{setHint('out');clearProfileCache()}authReady=true;route(true);if(u&&profile)referralInBackground()});
const isInstalled=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true||localStorage.getItem('yn-installed')==='1';
addEventListener('appinstalled',()=>{try{localStorage.setItem('yn-installed','1')}catch{};window.__deferredInstall=null;$('#installPopup')?.classList.add('hidden')});
function hideInstall(){const p=$('#installPopup');if(p)p.classList.add('hidden');document.body.classList.remove('yn-install-open')}
window.closeInstall=()=>hideInstall();
async function showInstallOnce(){hideInstall();return}
window.installApp=async()=>{if(isInstalled())return hideInstall();if(window.__deferredInstall){const ev=window.__deferredInstall;window.__deferredInstall=null;ev.prompt();const choice=await ev.userChoice;if(choice?.outcome==='accepted'){try{localStorage.setItem('yn-installed','1')}catch{}}hideInstall()}else ynToast('اضغط «تثبيت التطبيق» وسيظهر تأكيد التثبيت من جهازك مباشرة.')};
setTimeout(showInstallOnce,3000);
route();
