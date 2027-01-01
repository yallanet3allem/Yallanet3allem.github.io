import{initializeApp}from'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import{getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,GoogleAuthProvider,signInWithPopup,signOut,sendPasswordResetEmail}from'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import{getFirestore,doc,getDoc,collection,getDocs,query,where,orderBy,limit}from'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import{qrSvg}from'./qr.js?v=20270101-phase1';
const VERSION='20270101-phase1';
const firebaseConfig={"apiKey": "AIzaSyAJsTpMH66oeC2Yf2DkUkX3szYW2PFttCc", "authDomain": "yalla-net3allem-app.firebaseapp.com", "projectId": "yalla-net3allem-app", "storageBucket": "yalla-net3allem-app.firebasestorage.app", "messagingSenderId": "742810902275", "appId": "1:742810902275:android:8d9f6edc07a9ba6227d336"};
const fb=initializeApp(firebaseConfig),auth=getAuth(fb),db=getFirestore(fb);
const WORKER='https://yalla-netaalam-api.yalla-net3allem-app.workers.dev';
const $=s=>document.querySelector(s),app=$('#app');
let user=null,profile=null,roleSel='student',siteSet=null;
const feat=k=>siteSet?.features?.[k]!==false;
async function loadSettings(){try{const d=await getDoc(doc(db,'siteSettings','main'));if(d.exists())siteSet=d.data()}catch{} if(siteSet?.bannerText&&!document.querySelector('.sitebanner')){const b=document.createElement('div');b.className='sitebanner';b.style.cssText='background:#8a5a12;color:#fff;text-align:center;padding:10px;font-weight:700';b.textContent=siteSet.bannerText;document.body.prepend(b)} if(!feat('installPopup')){const p=document.querySelector('#installPopup');if(p)p.remove()}}
const roles={student:['طالب','أتعلم وأطوّر مهاراتي','assets/student.jpg'],teacher:['معلم','أعلّم وألهم الطلاب','assets/teacher.jpg'],parent:['ولي أمر','أتابع تقدم أبنائي','assets/parent.jpg'],agent:['وكيل تعليمي','أساعد الطلاب على التعلم','assets/agent.jpg']};
async function api(path,body){let method=body?'POST':'GET',payload=body;
if(body&&typeof body==='object'&&('method'in body||'body'in body)){method=body.method||method;payload=body.body}
const h={'Content-Type':'application/json'};if(user){try{h.Authorization='Bearer '+await user.getIdToken(true)}catch{}}
const r=await fetch(WORKER+path,{method,headers:h,body:payload?JSON.stringify(payload):undefined});
let d={};try{d=await r.json()}catch{}if(!r.ok)throw Object.assign(new Error(d.message||d.error||('HTTP '+r.status)),{code:d.error,status:r.status});return d}
const ctx=()=>({app,header,footer,user,profile,db,auth,WORKER,esc,api,roles,VERSION,profilePercent,qrSvg});
const toast=m=>{const t=document.createElement('div');t.className='toast';t.textContent=m;document.body.append(t);setTimeout(()=>t.remove(),3500)};
window.toast=toast;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function profilePercent(p=profile){if(!p)return 0;const checks=[p.name,p.phone,p.country,(p.subject||p.grade),(p.photoUrl||p.photoURL||p.photoFileId),p.bio];if(['teacher','agent'].includes(p.role))checks.push(p.videoUrl,(p.idFrontPrivate&&p.idBackPrivate));return Math.round(checks.filter(Boolean).length/checks.length*100)}
const inviteLink=()=>location.origin+location.pathname+'#/register?ref='+encodeURIComponent(profile?.referralCode||'');
async function ensureReferral(){if(!user||!profile||profile.referralCode)return;try{const d=await api('/auth/ensure-referral',{});if(d.referralCode)profile={...profile,referralCode:d.referralCode}}catch{}}
function header(){return `<header class="top"><a class="logo" href="#/"><img src="assets/logo.png"> أكاديمية <span>يلا نتعلم</span></a><nav>${[['teachers','#/teachers','المعلمون'],['freeLessons','#/free-lessons','دروس مجانية'],['games','#/games','الألعاب'],['store','#/store','متجر الملازم'],['community','#/community','المجتمع'],['pricing','#/pricing','الباقات']].filter(x=>feat(x[0])).map(x=>`<a href="${x[1]}">${x[2]}</a>`).join('')}</nav><span style="flex:1"></span>${user?`<a class="btn" href="#/dashboard">حسابي</a>`:`<a class="btn ghost" href="#/login">تسجيل الدخول</a><a class="btn" href="#/register">إنشاء حساب</a>`}</header>`}
function footer(){return `<footer><div class="cols"><div><b>أكاديمية يلا نتعلم</b><p>أكاديمية للتعليم عن بعد • جميع المواد والمناهج ودول الخليج</p><p>واتساب +201020423446</p></div><div><b>الأكاديمية</b><p><a href="#/about">من نحن</a><br><a href="#/teachers">المعلمون</a><br><a href="#/pricing">الباقات</a><br><a href="#/trial">حصة تجريبية</a></p></div><div><b>خدماتنا</b><p><a href="#/free-lessons">دروس مجانية</a><br><a href="#/games">الألعاب</a><br><a href="#/store">متجر الملازم</a><br><a href="#/community">المجتمع</a></p></div><div><b>الدعم والقانون</b><p><a href="https://wa.me/201020423446">تواصل واتساب</a><br><a href="#/terms">الشروط والأحكام</a><br><a href="#/privacy">سياسة الخصوصية</a></p></div></div></footer>`}
function landing(){const portals=[['المجتمع','👥','#/community'],['الدفع','💳','#/pricing'],['ملفي','👤','#/profile'],['تعليمي','📚','#/free-lessons'],['المعلمون','🧑‍🏫','#/teachers'],['الباقات','🎁','#/pricing'],['المكتبة','📖','#/store'],['الألعاب','🎮','#/games'],['الامتحانات','📝','#/exams'],['الخدمات','🛠️','#/services']];
const subs=[['الرياضيات','من الصف الأول للثانوي','÷×','design8-math'],['اللغة العربية','نحو • بلاغة • قراءة','📖','design8-arabic'],['اللغة الإنجليزية','محادثة • قواعد • كتابة','Aa','design8-english'],['العلوم','أحياء • كيمياء • فيزياء','⚗️','design8-science'],['القرآن الكريم','تلاوة • حفظ • تجويد','🕌','design8-quran'],['الحاسب والمهارات','برمجة • تفكير • إبداع','</>','design8-computer']];
app.innerHTML=header()+`<main class="wrap d8"><section class="d8hero"><div class="d8txt"><span class="d8pill">⭐ منهج خليجي معتمد</span><div class="muted">نتعلم بثقة .. لنتميز</div><h1>نتعلم اليوم...<br><span>نبني مستقبلهم</span></h1><p>دروس تفاعلية أونلاين لجميع المراحل من رياض الأطفال حتى الثانوية، بمتابعة فردية ونتائج ملموسة.</p><p><a class="btn d8gold" href="#/register">سجل الآن ←</a></p><p><a class="btn ghost" href="#/free-lessons">▶ شاهد كيف نتعلم</a> <a class="btn ghost" href="#/login">تسجيل الدخول</a></p><p class="muted">من الصف الأول حتى الثانوية • السعودية وقطر والإمارات والكويت والبحرين وعُمان</p></div><div class="d8arch"><img src="assets/design8-hero.jpg" alt="أم وطالب يلا نتعلم"><div class="d8float">✅<b>حصص مباشرة</b><small>تفاعلية وممتعة</small></div></div></section>
<section class="d8why"><h2>ليه تختارنا؟</h2><p class="muted">لأننا نهتم بكل تفصيلة في رحلة التعلم</p><div class="d8whygrid">${[['🎓','معلمون متميزون','بأدوات حديثة وممتعة'],['👨‍👩‍👧','متابعة فردية','خطة مخصصة لكل طالب'],['📊','تقارير لأولياء الأمور','متابعة دورية للتقدم'],['💻','حصص تفاعلية','نخبة من المعلمين المعتمدين'],['🕐','مرونة في المواعيد','حسب توقيت دولتك'],['💰','أسعار مناسبة','تظهر بعد التسجيل'],['🎯','خطة لكل طالب','حسب مستواه وهدفه'],['🛡️','مجتمع آمن','إشراف وحماية للأطفال']].map(x=>`<div class="d8whyitem"><div class="d8ic">${x[0]}</div><b>${x[1]}</b><p class="muted">${x[2]}</p></div>`).join('')}</div></section>
<section class="sec"><div class="row" style="justify-content:space-between"><div><h2>موادنا الدراسية</h2><p class="muted">اختر المادة وابدأ رحلة التعلم</p></div><a href="#/teachers">عرض الكل ←</a></div><div class="d8subs">${subs.map(x=>`<a class="d8sub" href="#/teachers"><img src="assets/${x[3]}.jpg"><span class="d8badge">${x[2]}</span><b>${x[0]}</b><p class="muted">${x[1]}</p><span class="btn sm d8gold">ابدأ الآن ←</span></a>`).join('')}</div></section>
<section class="sec"><h2>إزاي بنشتغل؟</h2><div class="grid">${['سجّل الآن','اختر المادة والمنهج','احضر الحصص','تابع وتفوّق'].map((x,i)=>`<div class="card"><div class="d8ic">${i+1}</div><b>${x}</b></div>`).join('')}</div></section>
<section class="sec"><h2>بوابات الأكاديمية</h2><div class="grid">${portals.filter(p=>feat({'#/community':'community','#/pricing':'pricing','#/teachers':'teachers','#/store':'store','#/games':'games','#/services':'assistant'}[p[2]]||'x')).map(p=>`<a class="portal d8portal" href="${p[2]}"><span class="ic">${p[1]}</span>${p[0]}</a>`).join('')}</div></section>
<section class="sec"><h2>إنجازات طلابنا</h2><div class="grid">${[['🏆','مسابقات شهرية'],['🎖️','شهادات إنجاز بتحقق QR'],['⭐','نقاط وشارات'],['📈','تقارير تقدم']].map(x=>`<div class="card"><div class="d8ic">${x[0]}</div><b>${x[1]}</b></div>`).join('')}</div></section>
<section class="sec"><div class="grid">${[['🎮','الألعاب التعليمية','#/games'],['👥','مجتمع يلا نتعلم','#/community'],['🎬','دروس مجانية','#/free-lessons'],['🏅','الشارات والإنجازات','#/achievements'],['📖','متجر الملازم','#/store'],['🤖','المساعد الذكي','#/assistant']].map(x=>`<a class="card" href="${x[2]}"><div class="d8ic">${x[0]}</div><b>${x[1]}</b><p><span class="btn sm d8gold">اكتشف الآن</span></p></a>`).join('')}</div></section>
<section class="sec"><h2>أدوات لكل صفة</h2><div class="grid">${[['🎓','للطالب','دروس وواجبات ونقاط وشارات'],['👨‍👩‍👧','لولي الأمر','تقارير وحضور ومتابعة'],['📚','للمعلم','جداول وأدوات ذكية ومستحقات'],['🤝','للوكيل','إحالات وعمولات وتسويق']].map(x=>`<div class="card"><div class="d8ic">${x[0]}</div><b>${x[1]}</b><p class="muted">${x[2]}</p></div>`).join('')}</div></section>
<section class="d8cta"><img src="assets/design8-cta.jpg"><div><h2>جاهز يبدأ طفلك رحلة التفوق؟</h2><p>احجز حصتك التجريبية المجانية الآن</p><a class="btn d8gold" href="#/register">سجل الآن ←</a> <a class="btn ghost" href="https://wa.me/201020423446">واتساب +201020423446</a></div></section></main>
<nav class="bottomnav d8nav"><a href="#/">🏠 الرئيسية</a><a href="#/teachers">📖 المواد</a><a href="#/teachers">👥 المعلمون</a><a href="https://wa.me/201020423446">💬 تواصل معنا</a><a href="#/dashboard">👤 حسابي</a></nav>`+footer()}
let regRef='',regDraft={},authBusy=false;
const authMsg=t=>{const m=$('#msg');if(m)m.textContent=t};
const validPhone=v=>/^\+?[0-9\s-]{7,18}$/.test(String(v||'').trim());
const validEmail=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v||'').trim());
function loginForm(){return `<div class="card" style="margin-top:14px"><label>الإيميل<input id="email" type="email" placeholder="الإيميل"></label><label>كلمة السر<input id="pass" type="password" placeholder="كلمة السر"></label><button class="btn" style="width:100%" onclick="doLogin()">دخول</button><p style="text-align:center">أو</p><button class="btn ghost" style="width:100%" onclick="doGoogle('login')">المتابعة بحساب جوجل</button><p><a href="#" onclick="forgot(event)">نسيت كلمة السر؟</a> • ليس لديك حساب؟ <a href="#/register">إنشاء حساب جديد</a></p><p>أو ادخل برقم واتساب: <a href="https://wa.me/201020423446">طلب تأكيد الهوية من الإدارة</a></p><p id="msg" class="muted"></p></div>`}
function login(){app.innerHTML=header()+`<main class="wrap" style="max-width:760px"><h1>تسجيل الدخول</h1><p>مرحباً بعودتك! اختر نوع حسابك وسجل دخولك لمتابعة التعلم</p><h3 style="color:#b8860b">اختر نوع الحساب</h3><div class="roles">${Object.entries(roles).map(([k,v])=>`<div class="role ${roleSel===k?'sel':''}" onclick="pickRole('${k}')"><img src="${v[2]}"><b>${v[0]} ${roleSel===k?'✓':''}</b><div class="muted">${v[1]}</div></div>`).join('')}</div>${loginForm()}</main>`}
window.pickRole=k=>{roleSel=k;login()};
async function loadProfile(u){profile=null;if(!u)return null;try{const s=await getDoc(doc(db,'users',u.uid));if(s.exists())profile=s.data()}catch{}return profile}
async function afterAuth(u,expectedRole){
  user=u;await loadProfile(u);
  if(!profile){location.hash='#/complete-profile';route();return}
  if(expectedRole&&profile.role!=='admin'&&profile.role!==expectedRole){
    const actual=roles[profile.role]?.[0]||profile.role;
    await signOut(auth);user=null;profile=null;
    login();authMsg(`هذا الحساب مسجل كـ«${actual}» وليس «${roles[expectedRole][0]}». اختر صفة حسابك الصحيحة وحاول مرة أخرى.`);
    return;
  }
  await ensureReferral();
  location.hash='#/dashboard';route();
}
window.doLogin=async()=>{
  const email=$('#email').value.trim(),pass=$('#pass').value;
  if(!validEmail(email))return authMsg('اكتب إيميلاً صحيحاً.');
  if(pass.length<6)return authMsg('كلمة السر 6 أحرف على الأقل.');
  authBusy=true;
  try{const c=await signInWithEmailAndPassword(auth,email,pass);await afterAuth(c.user,roleSel)}
  catch(e){authMsg('تعذر الدخول، تأكد من الإيميل وكلمة السر.')}
  finally{authBusy=false}
};
window.doGoogle=async mode=>{
  if(mode==='register'){
    saveRegDraft();
    if(roleSel==='student'&&regDraft.age==='under16')return authMsg('الطالب أقل من 16 سنة يسجّل له ولي الأمر بحساب ولي أمر، ثم يربطه بكوده.');
    if(!validPhone(regDraft.phone))return authMsg('اكتب رقم واتساب صحيحاً قبل المتابعة بجوجل حتى نكمل ملفك.');
  }
  authBusy=true;
  try{
    const c=await signInWithPopup(auth,new GoogleAuthProvider());user=c.user;
    await loadProfile(c.user);
    if(profile){await afterAuth(c.user,mode==='login'?roleSel:null);return}
    if(mode==='register'){
      const d=await api('/auth/register-profile',{name:regDraft.name||c.user.displayName||'',role:roleSel,country:regDraft.country,grade:regDraft.grade,phone:regDraft.phone,referralCode:regRef,under16:regDraft.age==='under16'});
      profile=d.profile;location.hash='#/dashboard';route();return;
    }
    location.hash='#/complete-profile';route();
  }catch(e){authMsg(e.message&&/[؀-ۿ]/.test(e.message)?e.message:'تعذر الدخول بجوجل، حاول مرة أخرى.')}
  finally{authBusy=false}
};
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
  app.innerHTML=header()+`<main class="wrap" style="max-width:760px"><h1>إنشاء حساب</h1>${banner}<div class="roles">${Object.entries(roles).map(([k,v])=>`<div class="role ${roleSel===k?'sel':''}" onclick="pickReg('${k}')"><img src="${v[2]}"><b>${v[0]}</b><div class="muted">${v[1]}</div></div>`).join('')}</div>
<div class="card" style="margin-top:14px"><b>خطوات التسجيل: ① الصفة والعمر ② البيانات ③ الحساب</b>${roleSel==='student'?`<label>العمر<select id="age"><option value="16plus" ${d.age!=='under16'?'selected':''}>16 سنة أو أكثر — أسجل بنفسي</option><option value="under16" ${d.age==='under16'?'selected':''}>أقل من 16 — يسجل ولي الأمر</option></select></label>`:'<input type="hidden" id="age" value="16plus">'}<label>الاسم الكامل<input id="name" value="${esc(d.name||'')}"></label><label>الدولة<select id="country">${['السعودية','قطر','الإمارات','الكويت','عُمان','البحرين','مصر'].map(c=>`<option ${d.country===c?'selected':''}>${c}</option>`).join('')}</select></label><label>${roleSel==='teacher'?'المادة':'الصف'}<input id="grade" value="${esc(d.grade||'')}"></label><label>الإيميل<input id="email" type="email" value="${esc(d.email||'')}"></label><label>كلمة السر<input id="pass" type="password"></label><label>رقم واتساب<input id="phone" inputmode="tel" placeholder="+9665xxxxxxxx" value="${esc(d.phone||'')}"></label><button class="btn" style="width:100%" onclick="doRegister()">إنشاء الحساب</button> <button class="btn ghost" style="width:100%;margin-top:8px" onclick="doGoogle('register')">المتابعة بحساب جوجل</button><p class="muted">بالتسجيل توافق على <a href="#/terms">الشروط</a> و<a href="#/privacy">الخصوصية</a>${(roleSel==='teacher'||roleSel==='agent')?' — حسابك يظهر للطلاب بعد اعتماد الإدارة.':''}</p><p id="msg"></p></div></main>`}
window.pickReg=k=>{saveRegDraft();roleSel=k;register()};
function validateReg(){
  saveRegDraft();
  if(roleSel==='student'&&regDraft.age==='under16')return 'الطالب أقل من 16 سنة يسجّل له ولي الأمر بحساب ولي أمر، ثم يربطه بكوده. اختر «ولي أمر» من الأعلى.';
  if(String(regDraft.name||'').trim().length<2)return 'اكتب الاسم الكامل.';
  if(!validPhone(regDraft.phone))return 'اكتب رقم واتساب صحيحاً بأرقام فقط مع كود الدولة.';
  return '';
}
window.doRegister=async()=>{
  const err=validateReg();if(err)return authMsg(err);
  const email=$('#email').value.trim(),pass=$('#pass').value;
  if(!validEmail(email))return authMsg('اكتب إيميلاً صحيحاً.');
  if(pass.length<6)return authMsg('كلمة السر 6 أحرف على الأقل.');
  authBusy=true;
  try{
    const c=await createUserWithEmailAndPassword(auth,email,pass);user=c.user;
    const d=await api('/auth/register-profile',{name:regDraft.name.trim(),role:roleSel,country:regDraft.country,grade:roleSel==='teacher'?'':regDraft.grade,subject:roleSel==='teacher'?regDraft.grade:'',phone:regDraft.phone.trim(),referralCode:regRef,under16:regDraft.age==='under16'});
    profile=d.profile;try{sessionStorage.removeItem('yn-ref')}catch{}
    location.hash='#/dashboard';route();
  }catch(e){authMsg(e.message&&/[؀-ۿ]/.test(e.message)?e.message:'تعذر إنشاء الحساب، تأكد من البيانات وحاول مرة أخرى.')}
  finally{authBusy=false}
};
function completeProfile(){
  if(!user)return login();
  app.innerHTML=header()+`<main class="wrap" style="max-width:760px"><h1>استكمال بيانات الحساب</h1><div class="card"><p>حسابك مسجل للدخول لكن ملفك في الأكاديمية غير مكتمل. اختر صفتك وأكمل بياناتك حتى نفتح لوحتك — لن نخمّن صفتك.</p><div class="roles">${Object.entries(roles).map(([k,v])=>`<div class="role ${roleSel===k?'sel':''}" onclick="pickComplete('${k}')"><img src="${v[2]}"><b>${v[0]}</b><div class="muted">${v[1]}</div></div>`).join('')}</div><label>الاسم الكامل<input id="name" value="${esc(user.displayName||'')}"></label><label>الدولة<select id="country">${['السعودية','قطر','الإمارات','الكويت','عُمان','البحرين','مصر'].map(c=>`<option>${c}</option>`).join('')}</select></label><label>${roleSel==='teacher'?'المادة':'الصف'}<input id="grade"></label><label>رقم واتساب<input id="phone" inputmode="tel" placeholder="+9665xxxxxxxx"></label>${roleSel==='student'?'<label>العمر<select id="age"><option value="16plus">16 سنة أو أكثر</option><option value="under16">أقل من 16 — يسجل ولي الأمر</option></select></label>':'<input type="hidden" id="age" value="16plus">'}<button class="btn" style="width:100%" onclick="doComplete()">حفظ واستكمال</button> <button class="btn ghost" style="width:100%;margin-top:8px" onclick="logout()">تسجيل الخروج</button><p id="msg"></p></div></main>`}
window.pickComplete=k=>{roleSel=k;completeProfile()};
window.doComplete=async()=>{
  const name=$('#name').value.trim(),phone=$('#phone').value.trim();
  if(name.length<2)return authMsg('اكتب الاسم الكامل.');
  if(!validPhone(phone))return authMsg('اكتب رقم واتساب صحيحاً بأرقام فقط مع كود الدولة.');
  if(roleSel==='student'&&$('#age').value==='under16')return authMsg('الطالب أقل من 16 سنة يسجّل له ولي الأمر بحساب ولي أمر.');
  authBusy=true;
  try{
    const d=await api('/auth/register-profile',{name,role:roleSel,country:$('#country').value,grade:roleSel==='teacher'?'':$('#grade').value,subject:roleSel==='teacher'?$('#grade').value:'',phone,referralCode:regRef,under16:$('#age').value==='under16'});
    profile=d.profile;location.hash='#/dashboard';route();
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
function dashHead(title){return `<div class="dhead"><img src="assets/logo.png"><div><b>أكاديمية يلا نتعلم</b><div class="muted">منصة تعليمية</div></div><span style="flex:1"></span><a href="#/community">🔔</a><button class="btn ghost" onclick="logout()">خروج</button></div><h1>أهلاً ${esc(profile?.name||user?.displayName||'')} 👋</h1><p class="muted">${title}</p>`}
window.logout=async()=>{await signOut(auth);location.hash='#/'};
function bottom(items){return `<nav class="bottomnav">${items.map(i=>`<a href="${i[1]}">${i[0]}</a>`).join('')}</nav>`}
function invite(){return `<div class="grid"><div class="card"><b>بطاقة الدعوة</b><p class="muted">شارك كودك: <b>${esc(profile?.referralCode||'—')}</b></p><div id="qr">${profile?.referralCode?qrSvg(inviteLink(),200):''}</div><button class="btn" onclick="copyInvite()">نسخ الرابط</button></div><div class="card" style="background:#f5f3ff"><b>شاراتي 🏅</b><p>${Array.isArray(profile?.badges)&&profile.badges.length?profile.badges.map(b=>esc(b.title||b)).join(' • '):'—'}</p><p class="muted">الشارات المكتسبة تظهر من حسابك الحقيقي</p></div></div><p><button class="btn ghost" onclick="logout()">⇄ تبديل الحساب</button></p>`}
window.copyInvite=async()=>{await ensureReferral();await navigator.clipboard?.writeText(inviteLink());alert('نُسخ رابط الدعوة ✓')};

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
  if(!/^image\//.test(f.type)){alert('اختر ملف صورة من فضلك');return}
  try{
    const blob=await compressPhoto(f);
    const preview=URL.createObjectURL(blob);
    const img=document.querySelector('.tphoto img');if(img)img.src=preview;
    // الرفع الرسمي عبر Worker: يحفظ الملف ويربطه معلّقاً بانتظار اعتماد الإدارة
    const form=new FormData();
    form.append('file',blob,'profile.jpg');form.append('fileName','profile.jpg');
    form.append('contentType','image/jpeg');form.append('purpose','profile');
    const token=await user.getIdToken(true);
    const r=await fetch(WORKER+'/files/upload',{method:'POST',headers:{Authorization:'Bearer '+token},body:form});
    const d=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(d.error||('HTTP '+r.status));
    profile={...profile,pendingPhotoFileId:d.metadata?.fileId||d.fileId||null,pendingPhotoUrl:preview,photoStatus:'pending'};
    alert('أُرسلت صورتك للإدارة، وستظهر للطلاب بعد الموافقة ✓');
    dashboard();
  }catch(e){console.error(e);alert('تعذر رفع الصورة الآن ['+(e&&e.message||e)+'] — صوّر الرسالة دي وابعتها للإدارة')}
};
// المعاينة تبقى بعد تحديث الصفحة: تنزيل الصورة المعلّقة/المعتمدة من Worker
async function loadOwnPhoto(){
  const fileId=profile?.pendingPhotoFileId||profile?.photoFileId;
  const img=document.querySelector('.tphoto img');
  if(!fileId||!img||profile?.pendingPhotoUrl?.startsWith('blob:'))return;
  try{
    const token=await user.getIdToken(true);
    const r=await fetch(WORKER+'/files/download',{method:'POST',
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({fileId})});
    if(r.ok)img.src=URL.createObjectURL(await r.blob());
  }catch{}
}
window.editBio=()=>{$('#bioEdit').hidden=false;$('#bioInput').focus()};
window.saveBio=async()=>{
  const v=$('#bioInput').value.trim();
  if(!v){alert('اكتب نبذة مختصرة أولاً');return}
  try{
    await api('/profile/bio',{bio:v});
    profile={...profile,pendingBio:v,bioStatus:'pending'};
    alert('أُرسلت نبذتك للإدارة، وستظهر للطلاب بعد الموافقة ✓');
    dashboard();
  }catch(e){console.error(e);alert('تعذر حفظ النبذة الآن ['+(e&&e.message||e)+'] — صوّر الرسالة دي وابعتها للإدارة')}
};
async function dashboard(){if(!user){location.hash='#/login';return}if(!profile)return completeProfile();if(profile.status&&profile.status!=='active'&&profile.role!=='admin')return accountStatusScreen();await ensureReferral();const role=profile.role;let body='';
if(role==='admin'){body=dashHead('لوحة الإدارة — جميع الصلاحيات')+`<section class="banner" style="background:#3d2110"><h2>إدارة أكاديمية يلا نتعلم</h2><p>المستخدمون والاعتمادات والباقات والمحتوى والأرقام والنسخ الاحتياطي</p><a class="btn" href="#/admin">فتح لوحة الإدارة الكاملة</a></section><div class="tiles">${[['👥 المستخدمون والاعتمادات','معلمون ووكلاء وصور ومنشورات','#/admin'],['🎁 الباقات والعروض','أسعار وصور وEasyKash وكوبونات','#/admin'],['👥 المجتمع','إشراف ونشر وإعلانات ممولة','#/community'],['📊 الأرقام والتقارير','أرقام حقيقية ونسخ احتياطي','#/admin']].map(t=>`<a class="tile" href="${t[2]}"><div style="font-size:42px">${t[0].split(' ')[0]}</div><b>${t[0]}</b><p>${t[1]}</p></a>`).join('')}</div>`}
else if(role==='student'){body=dashHead('جاهز نكمل رحلة التعلم اليوم؟')+`<div class="card"><b>طالب</b> • كودي: ${esc(profile?.studentCode||'يظهر بعد التفعيل')} • ⭐ نقاطي ${profile?.points??'—'}</div><section class="banner orange"><small>⭐ ابدأ رحلة التعلم ✈️</small><h2>احجز حصة تجريبية مجانية</h2><p>اكتشف أسلوبنا في التعلم وابدأ الآن</p><a class="btn ghost" href="#/trial">احجز الآن ←</a><img src="assets/banner.jpg" style="width:150px;border-radius:18px;float:left"></section><div class="tiles">${[['دروسي','دروسك وموادك التعليمية','assets/lessons.jpg','#/free-lessons'],['معلموني','معلموك المتابعون','assets/teachers.jpg','#/teachers'],['جدول حصصي','مواعيد الحصص القادمة','assets/schedule.jpg','#/schedule'],['المجتمع','تواصل وشارك مع زملائك','assets/community.jpg','#/community']].map(t=>`<a class="tile" href="${t[3]}"><img src="${t[2]}"><b>${t[0]}</b><p>${t[1]}</p></a>`).join('')}</div><a class="wide" href="#/services"><img src="assets/homework.jpg"><div><b style="font-size:22px">واجباتي</b><p>الواجبات والتسليم والتصحيح</p></div><span class="btn">عرض الكل</span></a>`}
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
const photo=profile?.pendingPhotoUrl||profile?.photoUrl||profile?.photoURL||'assets/teacher.jpg';
const bio=profile?.bio||profile?.pendingBio||'أضف نبذة مختصرة عن خبرتك وأسلوبك في التدريس لتظهر لطلابك بعد موافقة الإدارة.';
const complete=profilePercent();
body=`<div class="dhead"><img src="assets/logo.png"><div><b>يلا نتعلم</b><div class="muted">أكاديمية للتعليم عن بعد</div></div><span style="flex:1"></span><a class="iconbtn" href="#/notifications">🔔</a><button class="btn ghost" onclick="logout()">خروج ⎋</button></div>
<section class="tprofile"><div class="tphoto"><img src="${esc(photo)}" alt="صورة المعلم"><label class="plus" title="غيّر صورتك — تظهر بعد موافقة الإدارة">＋<input type="file" accept="image/*" hidden onchange="changeTeacherPhoto(this)"></label></div>
<div class="tmain"><h1>أهلاً أستاذ ${esc(profile?.name||user?.displayName||'')} 👋</h1><div class="tbadge" title="${badgeNote}">🏅 شارة ${badge}</div>
<div class="tbio"><b>نبذة مختصرة</b><p id="bioText">${esc(bio)}</p><button class="editbio" onclick="editBio()">✎ تعديل النبذة</button><div id="bioEdit" hidden><textarea id="bioInput" rows="3">${esc(profile?.pendingBio||profile?.bio||'')}</textarea><button class="btn sm" onclick="saveBio()">حفظ — بانتظار موافقة الإدارة</button></div>${profile?.photoStatus==='pending'?'<p class="muted">📷 صورتك الجديدة بانتظار موافقة الإدارة</p>':''}${profile?.bioStatus==='pending'?'<p class="muted">✎ نبذتك الجديدة بانتظار موافقة الإدارة</p>':''}</div></div></section>
<section class="banner lightorange"><div><h2>＋ إنشاء حصة مجانية</h2><p>ادعُ طلابك لتجربة حصة تعريفية وابدأ رحلة تعليمية مميزة</p><a class="btn ghost" href="#/schedule">ابدأ الآن ←</a></div><div class="bannerart">💻📓✏️</div></section>
<div class="tiles">
<a class="tile" href="#/schedule"><span class="tic gold">📅</span><b>الجداول والمجموعات</b><p>تنظيم حصصك ومجموعاتك</p><small>● ${profile?.activeGroups??'—'} مجموعة نشطة</small></a>
<a class="tile" href="#/community"><span class="tic gold">👥</span><b>المجتمع</b><p>تواصل مع المعلمين والطلاب</p><small>● أجب عن أسئلة الطلاب</small></a>
<a class="tile" href="#/commissions"><span class="tic mint">💵</span><b>مستحقاتي</b><p>تابع أرباحك وعمولاتك</p><div class="earn">عدد الحصص ${lessons} × سعر الحصة ${price||'—'} ${cur} = <b>${price?total:'—'} ${cur}</b></div><div class="earnbar"><span>للسحب أكمل 8 حصص</span><b>${lessons} / 8</b></div><div class="progress"><i style="width:${pct}%"></i></div><small>${remain?`✓ تبقّى ${remain} ${remain===1?'حصة':'حصص'} للسحب`:'✓ يمكنك طلب السحب الآن'}</small></a>
<a class="tile" href="#/teacher-tools"><span class="tic lav">🗂️</span><b>أدواتي والملازم</b><p>ملفاتك ووسائلك التعليمية</p><small>الأدوات الذكية ورفع الملازم</small></a></div>
<div class="tstats"><div class="card tcomplete"><div class="ring" style="--p:${complete}"><b>${complete}%</b><small>مكتمل</small></div><div><b>ملفك مكتمل</b><p class="muted">أكمل ملفك لزيادة ثقة الطلاب وفرص ظهورك</p><a class="btn ghost sm" href="#/profile">أكمل ملفك ‹</a></div></div>
<div class="card tnum"><span class="tic gold">👥</span><b>${profile?.activeStudents??profile?.studentsCount??'—'}</b><p>الطلاب النشطون</p></div>
<div class="card tnum"><span class="tic mint">📅</span><b>${profile?.upcomingLessons??'—'}</b><p>حصص قادمة</p><small>هذا الأسبوع</small></div></div>
<div class="sechead"><h3>اختصارات أدوات المدرس</h3><a href="#/teacher-tools">عرض الكل ←</a></div>
<div class="shortcuts">${[['⚙️','الإعدادات','#/profile'],['📊','التقارير','#/services'],['✅','متابعة الحضور','#/schedule'],['📋','إنشاء اختبار','#/exams'],['📄','إضافة ملف','#/teacher-tools']].map(x=>`<a href="${x[2]}"><span>${x[0]}</span>${x[1]}</a>`).join('')}</div>
<div class="grid"><div class="card invite-card"><b>🎁 بطاقة الدعوة</b><p class="muted">شارك رابطك وادعُ طلابك للانضمام إليك</p><div class="qrbox">${profile?.referralCode?qrSvg(inviteLink(),200):'—'}</div><p class="muted">كودك: <b>${esc(profile?.referralCode||'—')}</b></p><p class="muted">امسح الرمز للدعوة</p><button class="btn" onclick="copyInvite()">نسخ الرابط 🔗</button></div>
<div class="card"><b>شاراتي</b><div class="badges"><div>🏅<b>معلم معتمد</b></div><div>🏆<b>${badge}</b></div></div><p class="muted">المعتمد باعتماد الإدارة • أول: 3+ سنوات أو 50 حصة • خبير: 5+ سنوات أو 150 حصة • كبير: 10+ سنوات أو 300 حصة</p><a href="#/achievements">شهاداتك وإنجازاتك ‹</a></div></div>
<p><button class="btn ghost" onclick="logout()">⇄ تبديل الحساب</button></p>`;
app.innerHTML=`<main class="dash">${body}</main>`+bottom([['🏠 الرئيسية','#/dashboard'],['📅 الحصص','#/schedule'],['＋','#/schedule'],['👥 الطلاب','#/community'],['👤 حسابي','#/profile']]);loadOwnPhoto();return}
else if(role==='parent'){return import('./parent.js?v=20270101-phase1').then(m=>m.renderParent(ctx()))}
else{body=dashHead('لوحة الوكيل التعليمي')+`<section class="banner orange"><h2>شارك رابط الإحالة واكسب عمولة</h2><p>تابع معلميك وعمولاتك</p></section><div class="tiles">${[['معلموني المحالون','حالة الاعتماد','🧑‍🏫','#/teachers'],['عمولاتي','الأرباح والسحب','💰','#/commissions'],['المجتمع','مجتمع الأكاديمية','👥','#/community'],['أدوات التسويق','روابط وQR','📣','#/agent-marketing']].map(t=>`<a class="tile" href="${t[3]}"><div style="font-size:42px">${t[2]}</div><b>${t[0]}</b><p>${t[1]}</p></a>`).join('')}</div>`}
body+=`<div class="card" style="margin:14px 0"><b>ملفك مكتمل ${profilePercent()}%</b><div class="progress"><i style="width:${profilePercent()}%"></i></div><p class="muted">المتبقي: صورة البروفايل • فيديو الشرح التعريفي</p><a class="btn" href="#/profile">استكمال الملف ←</a></div><div class="stats"><div class="stat"><b>${profile?.teachersCount??'—'}</b>معلموني/طلابي</div><div class="stat"><b>—</b>حصص قادمة</div><div class="stat"><b>—</b>مجموعاتي النشطة</div></div><section class="card" style="margin:14px 0;text-align:center"><img src="assets/upcoming.jpg" style="width:110px;border-radius:18px"><h3>حصصك القادمة</h3><p class="muted">لا توجد حصص قادمة حالياً</p><a class="btn ghost" href="#/trial">احجز حصة</a></section><h3>اختصارات أدواتي</h3><div class="grid">${[['الاختبارات 📝','#/exams'],['ملفاتي 📁','#/services'],['نتائجي 📊','#/achievements'],['المحادثات 💬','#/community'],['الدعم 🎧','https://wa.me/201020423446'],['الإعدادات ⚙️','#/profile']].map(x=>`<a class="card" href="${x[1]}" style="text-align:center"><b>${x[0]}</b></a>`).join('')}</div>`+invite();
app.innerHTML=`<main class="dash">${body}</main>`+bottom([['🏠 الرئيسية','#/dashboard'],['📚 دروسي','#/free-lessons'],['👥 المجتمع','#/community'],['📝 واجباتي','#/services'],['👤 حسابي','#/profile']])}
async function community(){let posts=[];try{const s=await getDocs(query(collection(db,'announcements'),limit(20)));posts=s.docs.map(d=>d.data())}catch{}
app.innerHTML=header()+`<div class="commhead"><div class="wrap"><h1>مجتمع يلا نتعلم</h1><p>اسأل، شارك، وتعلّم مع زملائك ومعلميك</p>${['الرياضيات','الأحياء','الكيمياء','الفيزياء','العربية','الإنجليزية'].map(x=>`<span class="chip">${x}</span>`).join('')}</div></div><main class="wrap"><div class="card"><b>شارك سؤالاً أو منشوراً</b><textarea id="post" placeholder="اكتب منشورك..."></textarea><button class="btn" onclick="publishPost()">نشر</button> <span class="muted">منشورات غير الإدارة تُراجع قبل النشر لحماية الأطفال</span></div><div id="posts" style="margin-top:14px">${posts.length?posts.map(p=>`<article class="card" style="margin-bottom:12px"><b>${esc(p.title||p.authorName||'منشور')}</b><p>${esc(p.body||p.text||'')}</p><button class="btn ghost">❤️ إعجاب</button> <button class="btn ghost">💬 تعليق</button></article>`).join(''):'<div class="card">لا منشورات بعد — كن أول من يشارك بعد تسجيل الدخول.</div>'}</div></main>`+footer()}
window.publishPost=async()=>{if(!user){location.hash='#/login';return}const body=$('#post').value.trim();if(!body)return alert('اكتب منشورك أولاً');try{await api('/community/post',{body,kind:'post'});alert('أُرسل منشورك للمراجعة وسيظهر بعد اعتماد الإدارة')}catch(e){alert(e.message||'تعذر إرسال المنشور')}};
async function pricing(){let packs=[];try{const r=await fetch(WORKER+'/public/packages');const d=await r.json();packs=d.packages||[]}catch{}
app.innerHTML=header()+`<main class="wrap"><h1>الباقات والأسعار</h1>${packs.length?`<div class="grid">${packs.map(p=>`<div class="card">${p.imageUrl?`<img src="${esc(p.imageUrl)}" style="width:100%;border-radius:16px">`:''}<h3>${esc(p.title)}</h3><p>${esc(p.description||'')}</p><b>${esc(p.price)} ${esc(p.currency||'')}</b>${p.compareAtPrice?` <s>${esc(p.compareAtPrice)}</s>`:''}<p>${p.sessions?esc(p.sessions)+' حصة':''}</p>${p.easykashUrl?`<a class="btn" href="${esc(p.easykashUrl)}">ادفع الآن</a>`:'<p class="muted">الدفع يُفعّل من الإدارة قريباً</p>'}</div>`).join('')}</div>`:'<div class="card">لا باقات منشورة بعد — ستظهر هنا فور نشرها من الإدارة.</div>'}${profile?.role==='admin'?'<div class="card"><h3>إدارة الباقات</h3><p>أنشئ وعدّل الباقات والعروض والصور ورابط EasyKash من لوحة الإدارة.</p></div>':''}</main>`+footer()}
async function teachers(){let list=[];try{const s=await getDocs(query(collection(db,'publicProfiles'),limit(50)));list=s.docs.map(d=>({id:d.id,...d.data()})).filter(t=>t.role==='teacher'&&['active','approved'].includes(t.status||'active'))}catch{}
app.innerHTML=header()+`<main class="wrap"><h1>المعلمون</h1><input placeholder="ابحث عن معلم أو مادة..." oninput="filterTeachers(this.value)"><div class="grid" id="tgrid">${list.length?list.map(t=>`<a class="card teacher-card" href="#/teacher/${t.id}"><b>${esc(t.name||'معلم')}</b><p>${esc(t.subject||'')} ${t.rating?'⭐ '+esc(t.rating):''}</p><p class="muted">${user?'عرض الباقات والأسعار':'الأسعار تظهر بعد تسجيل الدخول 🔒'}</p></a>`).join(''):'<div class="card">لا معلمون معتمدون منشورون بعد.</div>'}</div></main>`+footer()}
window.filterTeachers=q=>document.querySelectorAll('.teacher-card').forEach(c=>c.style.display=c.textContent.includes(q)?'':'none');
function simple(title,body){app.innerHTML=header()+`<main class="wrap"><h1>${title}</h1><div class="card">${body}</div></main>`+footer()}
function schedule(){simple('الجداول والمجموعات',`<h3>الحصص المجانية (المفتوحة)</h3><p>أنشئ حصة مجانية وشارك رابطها مع الطلاب وأولياء الأمور.</p><button class="btn" onclick="alert('سجّل دخولك كمعلم لإنشاء حصة')">＋ إنشاء حصة مجانية</button><p class="muted">لا توجد حصص مجانية حالياً.</p><h3>المجموعات والحصص الخاصة</h3><button class="btn ghost">فتح جدول الأسبوع</button> <button class="btn green">＋ حصة مجانية</button><p><button class="btn dark">＋ إضافة مجموعة أو برايفت</button></p><p><span class="chip">المجموعات (0)</span><span class="chip">البرايفت 1:1 (0)</span><span class="chip">الحصص المجانية (0)</span></p><input placeholder="ابحث باسم المجموعة أو الطالب..."><div class="card">لا توجد مجموعات مطابقة حالياً</div>`)}
function tools(){const t=['مولّد الامتحانات وأوراق العمل','مولّد خطة الحصة السريع','مكيّف المستويات (3 نسخ)','تقرير ولي الأمر للواتساب','مولّد الكويزات والبطاقات','مساعد التصحيح والملاحظات','مساعد المدرس الشخصي','استوديو التسويق وكارت QR','لوحة متابعة الطالب (الألوان)','منظّم المواعيد والتذكير','حاسبة الدخل والهدف الشهري','مكتبتي والمفضلة'];
app.innerHTML=header()+`<main class="wrap"><h1>أدوات المدرس</h1><section class="banner" style="background:#3d2110"><h2>السبورة الذكية للشرح المباشر</h2><p>افتح سبورة وشارك رابط الحصة مع طلابك</p><button class="btn ghost" onclick="alert('السبورة تفتح من داخل حصتك المجدولة')">▶ افتح للشرح الآن</button></section><input placeholder="ابحث عن أداة..." oninput="document.querySelectorAll('.tool').forEach(c=>c.style.display=c.textContent.includes(this.value)?'':'none')"><p><span class="chip">الكل (12)</span><span class="chip">الذكاء الاصطناعي</span><span class="chip">الإنتاجية</span><span class="chip">التسويق</span></p><div class="grid">${t.map((x,i)=>`<div class="card tool" style="background:${['#dbeafe','#ede9fe','#fce7f3','#dcfce7','#e0f2fe','#ffedd5','#ccfbf1','#fef3c7','#dbeafe','#e0e7ff','#fef9c3','#f5f3ff'][i]}"><b>${x}</b><p class="muted">أداة عملية للمعلم داخل الأكاديمية</p><button class="btn" onclick="alert('سجّل دخولك كمعلم لاستخدام الأداة')">فتح الأداة ←</button> ☆</div>`).join('')}</div></main>`+footer()}

async function notifications(){if(!user)return login();let list=[];try{const s=await getDocs(query(collection(db,'notifications'),where('userId','==',user.uid),limit(50)));list=s.docs.map(d=>({id:d.id,...d.data()}))}catch{}
app.innerHTML=header()+`<main class="wrap"><h1>🔔 الإشعارات</h1>${list.length?list.map(n=>`<div class="card mt"><b>${esc(n.title||'إشعار')}</b><p>${esc(n.body||n.text||'')}</p></div>`).join(''):'<div class="card">لا إشعارات بعد.</div>'}</main>`+footer()}
async function wallet(){if(!user)return login();app.innerHTML=header()+`<main class="wrap"><h1>💳 الدفع والمحفظة</h1><div class="grid"><div class="card"><b>رصيد الحصص</b><h2>${profile?.lessonCredit??'—'}</h2><p class="muted">تنبيه عند بقاء 3 حصص وتجديد بضغطة من الباقات</p><a class="btn" href="#/pricing">تجديد الباقة</a></div><div class="card"><b>نقاطي</b><h2>⭐ ${profile?.points??'—'}</h2><p class="muted">استبدل النقاط بخصم عند تفعيله من الإدارة</p></div><div class="card"><b>كوبون خصم</b><input id="coupon" placeholder="كود الكوبون"><button class="btn" onclick="applyCoupon()">تطبيق الكوبون</button><p id="cmsg"></p></div></div><div class="card mt"><b>طرق الدفع</b><p>روابط EasyKash تظهر على الباقة بعد إضافتها من الإدارة، والتحويل البنكي للباقات الكبيرة باعتماد الإدارة. لا نعرض وسائل غير مفعّلة.</p></div></main>`+footer()}
window.applyCoupon=async()=>{const code=$('#coupon').value.trim();if(!code){$('#cmsg').textContent='اكتب كود الكوبون أولاً.';return}try{await api('/data/create',{collection:'couponRequests',data:{code}});$('#cmsg').textContent='تم إرسال الكوبون لاعتماد الإدارة ✓'}catch(e){$('#cmsg').textContent=e.message||'تعذر تطبيق الكوبون الآن'}};
function placement(){app.innerHTML=header()+`<main class="wrap" style="max-width:720px"><h1>🎯 تحديد المستوى</h1><div class="card"><label>المادة<select id="ps"><option>الرياضيات</option><option>الأحياء</option><option>اللغة الإنجليزية</option><option>العلوم</option></select></label><label>الصف<input id="pg"></label><label>مستواك الحالي<select id="pl"><option>مبتدئ</option><option>متوسط</option><option>متقدم</option></select></label><label>هدفك<input id="pgoal" placeholder="تفوق / قدرات / تحصيلي"></label><button class="btn" onclick="submitPlacement()">اطلب تحديد مستوى</button><p id="pmsg" class="muted"></p></div></main>`+footer()}
window.submitPlacement=async()=>{const rec=$('#pl').value==='مبتدئ'?'حصة تجريبية لتحديد نقطة البداية':$('#pl').value==='متوسط'?'خطة متابعة + حصة تجريبية':'محاكاة اختبارات + حصة تجريبية';try{await api('/public/placement-request',{subject:$('#ps').value,grade:$('#pg').value,level:$('#pl').value,goal:$('#pgoal').value,recommendation:rec});$('#pmsg').textContent='توصيتنا المبدئية: '+rec+' — وصل طلبك للإدارة ✓'}catch(e){$('#pmsg').textContent=e.message||'تعذر إرسال الطلب الآن'}};
async function parentReport(){if(!user)return login();app.innerHTML=header()+`<main class="wrap"><h1>📈 تقرير ولي الأمر</h1><div class="grid">${['الحضور','الدرجات والواجبات','التقدم حسب المادة','آخر حصة'].map(x=>`<div class="card"><b>${x}</b><p class="muted">يظهر من بيانات أبنائك الحقيقية بعد ربطهم بكود الطالب.</p></div>`).join('')}</div><div class="card mt"><b>ربط ابن بكوده</b><input id="childCode" placeholder="كود الطالب"><button class="btn" onclick="linkChild()">ربط</button> <a class="btn green" href="https://wa.me/201020423446?text=${encodeURIComponent('أطلب تقرير تقدم ابني من أكاديمية يلا نتعلم')}">إرسال التقرير واتساب</a><p id="lmsg"></p></div></main>`+footer()}
window.linkChild=async()=>{const code=$('#childCode').value.trim();if(!code){$('#lmsg').textContent='اكتب كود الطالب أولاً.';return}try{await api('/data/create',{collection:'parentLinkRequests',data:{studentCode:code}});$('#lmsg').textContent='أُرسل طلب الربط للإدارة للتأكيد ✓'}catch(e){$('#lmsg').textContent=e.message||'تعذر إرسال الطلب'}};
async function commissions(){if(!user)return login();if(profile?.role==='teacher'){const lessons=Number(profile?.completedLessons??profile?.lessonsGiven??profile?.lessonsCount??0),price=Number(profile?.lessonPrice??profile?.pricePerLesson??0),cur=profile?.currency||'ر.س',total=lessons*price,remain=Math.max(0,8-lessons);app.innerHTML=header()+`<main class="wrap"><h1>💵 مستحقاتي</h1><div class="card"><div class="earn">عدد الحصص التي أعطيتها ${lessons} × سعر الحصة ${price||'—'} ${cur} = <b>${price?total:'—'} ${cur}</b></div><div class="earnbar"><span>للسحب أكمل 8 حصص</span><b>${lessons} / 8</b></div><div class="progress"><i style="width:${Math.min(100,lessons/8*100)}%"></i></div><p>${remain?`تبقّى ${remain} حصص قبل إمكانية السحب`:'يمكنك طلب السحب الآن ✓'}</p><button class="btn" ${remain?'disabled style="opacity:.5"':''} onclick="withdrawTeacher(${total})">طلب سحب المستحقات</button><p id="wmsg" class="muted"></p></div></main>`+footer();return}app.innerHTML=header()+`<main class="wrap"><h1>💰 عمولاتي ومستحقاتي</h1><div class="stats"><div class="stat"><b>${profile?.earnings??'—'}</b>الأرباح</div><div class="stat"><b>${profile?.referralsCount??'—'}</b>الإحالات</div><div class="stat"><b>${profile?.pendingPayout??'—'}</b>طلبات سحب معلقة</div></div><div class="card mt"><b>طلب سحب</b><input id="amt" type="number" placeholder="المبلغ"><button class="btn" onclick="withdraw()">طلب سحب</button><p id="wmsg" class="muted"></p></div></main>`+footer()}
window.withdrawTeacher=async total=>{try{await api('/data/create',{collection:'payoutRequests',data:{amount:Number(total)}});$('#wmsg').textContent='أُرسل طلب سحب مستحقاتك للإدارة ✓'}catch(e){$('#wmsg').textContent=e.message||'تعذر إرسال الطلب'}};
window.withdraw=async()=>{const amount=Number($('#amt').value);if(!amount||amount<=0){$('#wmsg').textContent='اكتب مبلغ سحب صحيحاً أكبر من صفر.';return}try{await api('/data/create',{collection:'payoutRequests',data:{amount}});$('#wmsg').textContent='أُرسل طلب السحب للإدارة ✓'}catch(e){$('#wmsg').textContent=e.message||'تعذر إرسال الطلب'}};

function assistant(){app.innerHTML=header()+`<main class="wrap" style="max-width:760px"><h1>🤖 المساعد الذكي</h1><div class="card"><div id="chatlog"><p class="muted">اسأل عن درس أو خطة مذاكرة أو أي سؤال تعليمي.</p></div><textarea id="q" placeholder="اكتب سؤالك..."></textarea><button class="btn" onclick="askAI()">اسأل</button></div></main>`+footer()}
window.askAI=async()=>{const q=$('#q').value;$('#chatlog').innerHTML+=`<p><b>أنت:</b> ${esc(q)}</p><p id="ans" class="muted">جارٍ التفكير...</p>`;try{const d=await api('/ai/help',{message:q,prompt:q});$('#ans').textContent=d.answer||d.reply||d.text||'المساعد الذكي غير مفعّل بعد من الإدارة.'}catch{$('#ans').textContent='المساعد الذكي يحتاج مفتاح مزود من الإدارة لتفعيل الردود.'}};
async function agentMarketing(){if(!user)return login();if(!profile)return completeProfile();await ensureReferral();const link=inviteLink();app.innerHTML=header()+`<main class="wrap"><h1>📣 أدوات التسويق للوكيل</h1><div class="grid"><div class="card" style="text-align:center"><b>بطاقة الدعوة وQR</b><p class="muted">كودك: <b>${esc(profile.referralCode||'—')}</b></p>${profile.referralCode?qrSvg(link,220):''}<p><input readonly value="${esc(link)}" style="width:100%"></p><button class="btn" onclick="copyInvite()">نسخ رابط الإحالة</button> <a class="btn green" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('انضم لأكاديمية يلا نتعلم من رابطي: '+link)}">مشاركة واتساب</a></div><div class="card"><b>عمولاتي</b><p class="muted">تابع عمولاتك واطلب سحبها من صفحتها الخاصة.</p><a class="btn" href="#/commissions">فتح عمولاتي</a><hr><b>إعلان ممول</b><p class="muted">اطلب إعلاناً داخل الأكاديمية يظهر بعد موافقة الإدارة.</p><a class="btn ghost" href="#/services">طلب إعلان من الخدمات</a></div></div></main>`+footer()}
function route(){const h=location.hash||'#/';const p=h.split('?')[0];
if(user&&profile&&profile.role!=='admin'&&profile.status&&profile.status!=='active'&&!p.startsWith('#/profile'))return accountStatusScreen();
if(p==='#/'||p==='#')return user?dashboard():landing();
if(p.startsWith('#/login'))return login();if(p.startsWith('#/register'))return register();
if(p.startsWith('#/complete-profile'))return completeProfile();
if(p.startsWith('#/agent-marketing'))return agentMarketing();
if(p.startsWith('#/dashboard'))return dashboard();if(p.startsWith('#/community'))return import('./community.js?v=20270101-phase1').then(m=>m.renderCommunity(ctx())).catch(()=>community());
if(p.startsWith('#/pricing'))return pricing();if(p.startsWith('#/teachers'))return teachers();
if(p.startsWith('#/teacher/'))return simple('بروفايل المعلم','<p>معلم معتمد ✓ — التخصصات وفيديو التعريف والجدول والباقات وتقييمات أولياء الأمور تظهر من بياناته الحقيقية بعد الاعتماد.</p><a class="btn" href="#/trial">احجز حصة تجريبية</a>');
if(p.startsWith('#/admin'))return profile?.role==='admin'?import('./admin.js?v=20270101-phase1').then(m=>m.renderAdmin(ctx())):simple('الإدارة','هذه الصفحة للإدارة فقط.');
if(p.startsWith('#/schedule'))return import('./services.js?v=20270101-phase1').then(m=>m.renderSchedule(ctx())).catch(()=>schedule());
if(p.startsWith('#/teacher-tools'))return import('./services.js?v=20270101-phase1').then(m=>m.renderTools(ctx())).catch(()=>tools());
if(p.startsWith('#/homework'))return import('./services.js?v=20270101-phase1').then(m=>m.renderHomework(ctx()));
if(p.startsWith('#/exams'))return import('./services.js?v=20270101-phase1').then(m=>m.renderExams(ctx()));
if(p.startsWith('#/notifications'))return notifications();
if(p.startsWith('#/wallet'))return wallet();
if(p.startsWith('#/placement'))return placement();
if(p.startsWith('#/parent-report'))return parentReport();
if(p.startsWith('#/commissions'))return commissions();
if(p.startsWith('#/free-lessons'))return simple('دروس مجانية','لا دروس مجانية منشورة بعد — ستظهر هنا فور إضافتها من الإدارة.');
if(p.startsWith('#/games'))return simple('الألعاب التعليمية','لا ألعاب منشورة بعد — ستظهر هنا فور إضافتها من الإدارة.');
if(p.startsWith('#/store'))return simple('متجر الملازم','لا ملازم منشورة بعد — ستظهر هنا فور إضافتها من الإدارة.');
if(p.startsWith('#/trial'))return simple('حصة تجريبية','<label>المادة<input id="ts"></label><label>الصف<input id="tg"></label><label>الدولة<select><option>السعودية</option><option>قطر</option><option>الإمارات</option><option>الكويت</option><option>عُمان</option><option>البحرين</option></select></label><a class="btn" href="https://wa.me/201020423446">تأكيد عبر واتساب</a>');
if(p.startsWith('#/profile'))return import('./services.js?v=20270101-phase1').then(m=>m.renderProfile(ctx())).catch(()=>simple('ملفي','صورتك وبطاقتك وبياناتك تُرفع من حسابك وتظهر للطلاب بعد موافقة الإدارة. بطاقة الهوية للإدارة فقط ولا تُنشر أبداً.'));
if(p.startsWith('#/services'))return import('./services.js?v=20270101-phase1').then(m=>m.renderServices(ctx())).catch(()=>simple('خدمات الأكاديمية','الفصل الافتراضي والسبورة والواجبات والمكتبة وبنك الأسئلة والمساعد الذكي وكل خدمات يلا نتعلم من حسابك بعد تسجيل الدخول.'));
if(p.startsWith('#/assistant'))return assistant();
if(p.startsWith('#/achievements'))return simple('الشارات والإنجازات','نقاط وشارات ومسابقات شهرية وشهادات بتحقق QR تظهر من حسابك الحقيقي بعد تسجيل الدخول.');
if(p.startsWith('#/trust'))return simple('الثقة والسلامة','مجتمع مراقب، روابط غير الإدارة مرفوضة، بطاقة هوية المعلم للإدارة فقط، ولا إعلانات موجهة للأطفال ولا بيع لبيانات الطلاب.');
if(p.startsWith('#/about'))return simple('عن أكاديمية يلا نتعلم','أكاديمية للتعليم عن بعد تدرّس جميع المواد والمناهج لجميع الفئات العمرية مع تركيز خاص على دول الخليج العربي.');
if(p.startsWith('#/terms'))return simple('الشروط والأحكام','باستخدامك المنصة توافق على قواعد الحضور والدفع وحماية الأطفال وعدم مشاركة بيانات الدخول.');
if(p.startsWith('#/privacy'))return simple('سياسة الخصوصية','نحفظ بيانات الحساب والتعلم لتشغيل المنصة فقط، ولا نبيع بيانات الطلاب، وبطاقة هوية المعلم للإدارة فقط.');
landing()}
addEventListener('hashchange',route);
loadSettings().then(()=>route());
onAuthStateChanged(auth,async u=>{if(authBusy)return;user=u;await loadProfile(u);if(u&&profile)await ensureReferral();route()});
const isInstalled=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true||localStorage.getItem('yn-installed')==='1';
addEventListener('appinstalled',()=>{try{localStorage.setItem('yn-installed','1')}catch{};window.__deferredInstall=null;$('#installPopup')?.classList.add('hidden')});
window.closeInstall=()=>{$('#installPopup').classList.add('hidden')};
function showInstall(){if(isInstalled()){$('#installPopup')?.classList.add('hidden');return}$('#installPopup')?.classList.remove('hidden')}
window.installApp=async()=>{if(isInstalled())return closeInstall();if(window.__deferredInstall){window.__deferredInstall.prompt();const choice=await window.__deferredInstall.userChoice;window.__deferredInstall=null;if(choice?.outcome==='accepted'){try{localStorage.setItem('yn-installed','1')}catch{}}closeInstall()}else alert('للتثبيت المباشر: افتح قائمة المتصفح (⋮) واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية» — سيظهر بأيقونة أكاديمية يلا نتعلم.')};
setTimeout(showInstall,4000);
setInterval(showInstall,5*60*1000);
route();
