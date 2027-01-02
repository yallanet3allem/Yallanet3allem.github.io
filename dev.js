// أكاديمية يلا نتعلم — تطويرات: دول الخليج، إشعارات، تقارير ولي الأمر، مركز اختبار
export const COUNTRIES={sa:['السعودية','Asia/Riyadh','🇸🇦','المنهج السعودي'],qa:['قطر','Asia/Qatar','🇶🇦','المنهج القطري'],ae:['الإمارات','Asia/Dubai','🇦🇪','المنهج الإماراتي'],kw:['الكويت','Asia/Kuwait','🇰🇼','المنهج الكويتي'],om:['عُمان','Asia/Muscat','🇴🇲','المنهج العُماني'],bh:['البحرين','Asia/Bahrain','🇧🇭','المنهج البحريني']};
const SUBJECTS=['الرياضيات','الأحياء','الكيمياء','الفيزياء','اللغة العربية','اللغة الإنجليزية','القرآن الكريم','القدرات','التحصيلي'];
export function captureUtm(){try{const q=new URLSearchParams(location.hash.split('?')[1]||'');const u={};for(const k of['utm_source','utm_medium','utm_campaign','utm_content','utm_term'])if(q.get(k))u[k]=q.get(k).slice(0,80);if(Object.keys(u).length)localStorage.setItem('yn-utm',JSON.stringify({...JSON.parse(localStorage.getItem('yn-utm')||'{}'),...u,at:new Date().toISOString()}))}catch{}}
export const utm=()=>{try{return JSON.parse(localStorage.getItem('yn-utm')||'{}')}catch{return{}}};
const utmQs=()=>{const u=utm();const s=new URLSearchParams();for(const k in u)if(k.startsWith('utm_'))s.set(k,u[k]);return s.toString()?'&'+s.toString():''};
export async function renderCountry(ctx,code){const{app,header,footer,esc,api}=ctx;captureUtm();const c=COUNTRIES[code]||COUNTRIES.sa;const name=c[0];
const testiP=fetch(ctx.WORKER+'/public/content?type=testimonial').then(r=>r.json()).then(d=>(d.items||[]).filter(t=>!t.country||t.country===name)).catch(()=>[]);
const wa=sub=>`https://wa.me/201020423446?text=${encodeURIComponent(`أهلاً أكاديمية يلا نتعلم، أنا من ${name} وأريد الاستفسار عن ${sub||'الحصص'} وحجز حصة تجريبية مجانية.`)}`;
app.innerHTML=header()+`<main class="wrap d8"><section class="d8hero"><div class="d8txt"><span class="d8pill">${c[2]} ${name} • ${c[3]}</span><h1>أكاديمية يلا نتعلم<br><span>لطلاب ${name}</span></h1><p>حصص مباشرة تفاعلية في جميع المواد والمناهج لجميع المراحل، بمواعيد تناسب توقيت ${name}، ومتابعة فردية وتقارير دورية لولي الأمر.</p>
<label>اختر المادة<select id="ct-sub">${SUBJECTS.map(s=>`<option>${s}</option>`).join('')}</select></label>
<p><a class="btn d8gold" href="#/trial?country=${code.toUpperCase()}${utmQs()}">احجز حصة تجريبية مجانية ←</a> <a class="btn green" id="ct-wa" target="_blank" rel="noopener" href="${wa('')}">💬 واتساب برسالة جاهزة</a></p>
<p><a class="btn ghost" href="#/register?country=${code.toUpperCase()}${utmQs()}">سجل الآن</a> <a class="btn ghost" href="#/teachers">المعلمون</a> <a class="btn ghost" href="#/free-lessons">دروس مجانية</a></p></div>
<div class="d8arch"><img src="assets/design8-hero.jpg" alt="طالب من ${name} يتعلم عن بعد" loading="eager" decoding="async"><div class="d8float">🕐<b>بتوقيت ${name}</b><small>${c[1]}</small></div></div></section>
<section class="sec"><h2>موادنا لطلاب ${name}</h2><div class="grid">${SUBJECTS.map(s=>`<a class="card" href="#/trial?country=${code.toUpperCase()}&subject=${encodeURIComponent(s)}${utmQs()}"><b>${s}</b><p class="muted">حصص مباشرة ومتابعة وتقارير</p><span class="btn sm d8gold">ابدأ الآن</span></a>`).join('')}</div></section>
<section class="sec"><h2>آراء أولياء الأمور</h2><div id=\"ct-testi\"><div class=\"card muted\">جارٍ تحميل آراء أولياء الأمور المعتمدة…</div></div></section>
<section class="sec"><h2>دول الخليج</h2><div class="grid">${Object.entries(COUNTRIES).map(([k,v])=>`<a class="portal d8portal" href="#/country/${k}"><span class="ic">${v[2]}</span>${v[0]}</a>`).join('')}</div></section></main>`+footer();
document.querySelector('#ct-sub')?.addEventListener('change',e=>{document.querySelector('#ct-wa').href=wa(e.target.value)});
testiP.then(testi=>{const el=document.querySelector('#ct-testi');if(!el)return;el.innerHTML=testi.length?`<div class="grid">${testi.map(t=>`<div class="card"><b>${esc(t.title)}</b><p>${esc(t.description||'')}</p><p class="muted">${esc(t.teacherName||'ولي أمر')} ${t.country?'• '+esc(t.country):''}</p></div>`).join('')}</div>`:'<div class="card muted">آراء أولياء أمور حقيقية ستظهر هنا فور إضافتها واعتمادها من إدارة الأكاديمية — لا ننشر آراء غير حقيقية.</div>'});}
async function pushRegistration(){if(!('serviceWorker'in navigator))throw new Error('المتصفح لا يدعم إشعارات الدفع.');const reg=await Promise.race([navigator.serviceWorker.register('push-sw.js'),new Promise((_,rej)=>setTimeout(()=>rej(new Error('تعذر تجهيز إشعارات الجهاز الآن.')),4000))]);await Promise.race([navigator.serviceWorker.ready,new Promise((_,rej)=>setTimeout(()=>rej(new Error('تعذر تجهيز إشعارات الجهاز الآن.')),4000))]);return reg}
function vapidKeyBytes(value){const text=String(value||'').replace(/-/g,'+').replace(/_/g,'/');const padded=text.padEnd(Math.ceil(text.length/4)*4,'=');return Uint8Array.from(atob(padded),ch=>ch.charCodeAt(0))}
function sameKey(a,b){if(!a||!b||a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true}
async function pushConfig(ctx){try{return await (await fetch(ctx.WORKER+'/public/push-config')).json()}catch{return{pushConfigured:false}}}
export async function renderPush(ctx){const{app,header,footer,user,api}=ctx;if(!user){location.hash='#/login';return}
const perm=('Notification'in window)?Notification.permission:'unsupported';
const config=await pushConfig(ctx);
let subscribed=false;
try{if(perm==='granted'&&'serviceWorker'in navigator){const reg=await pushRegistration();subscribed=Boolean(await reg.pushManager?.getSubscription())}}catch{}
app.innerHTML=header()+`<main class="wrap" style="max-width:760px"><h1>🔔 إشعارات الأكاديمية</h1><div class="card">
<p>حالة إذن الإشعارات في متصفحك: <b>${{granted:'مفعّلة ✅',denied:'مرفوضة من المتصفح — فعّلها من إعدادات الموقع',default:'لم تُفعّل بعد',unsupported:'غير مدعومة في هذا المتصفح'}[perm]}</b></p>
<p>إرسال الخادم لإشعارات المتصفح: <b>${config.pushConfigured?'مفعّل ✅':'غير مفعّل بعد على الخادم'}</b></p>
<p>هذا الجهاز: <b id="push-device-state">${subscribed?'مسجل لاستقبال الإشعارات ✅':'غير مسجل بعد'}</b></p>
<p class="muted">تصلك تنبيهات الحصص والواجبات واعتماد المنشورات وتقارير ولي الأمر. على آيفون قد تحتاج إضافة الموقع للشاشة الرئيسية أولاً حسب دعم Safari.</p>
<p><button class="btn" onclick="ynEnablePush()">تفعيل إشعارات هذا الجهاز</button> <button class="btn ghost" onclick="ynServerTestPush()">إرسال إشعار تجريبي من الخادم</button> <button class="btn ghost" onclick="ynDisablePush()">إيقاف إشعارات هذا الجهاز</button></p>
<p><a class="btn ghost" href="#/notifications">إشعارات حسابي</a></p><p id="push-msg" class="muted" role="status"></p></div></main>`+footer();
window.ynEnablePush=async()=>{const m=document.querySelector('#push-msg');try{
if(!('Notification'in window)||!('serviceWorker'in navigator)||!('PushManager'in window)){m.textContent='هذا المتصفح لا يدعم إشعارات الدفع.';return}
const p=await Notification.requestPermission();if(p!=='granted'){m.textContent='لم يُمنح الإذن — يمكنك تفعيله من إعدادات الموقع في المتصفح.';return}
const cfg=await pushConfig(ctx);if(!cfg.pushConfigured||!cfg.vapidPublicKey){m.textContent='إذن المتصفح جاهز، لكن إرسال الخادم غير مفعّل بعد.';return}
const reg=await pushRegistration();const key=vapidKeyBytes(cfg.vapidPublicKey);let sub=await reg.pushManager.getSubscription();
if(sub&&!sameKey(new Uint8Array(sub.options?.applicationServerKey||[]),key)){await api('/notifications/web-push/unsubscribe',{endpoint:sub.endpoint}).catch(()=>{});await sub.unsubscribe().catch(()=>{});sub=null}
if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
await api('/notifications/web-push/subscribe',{subscription:sub.toJSON()});
document.querySelector('#push-device-state').textContent='مسجل لاستقبال الإشعارات ✅';
m.textContent='✅ فُعّلت إشعارات الدفع وسُجّل هذا الجهاز على الخادم.'}catch(e){m.textContent='تعذر التفعيل: '+(e.message||e)}};
window.ynServerTestPush=async()=>{const m=document.querySelector('#push-msg');try{const d=await api('/notifications/web-push/test',{});m.textContent=d.web?.sent?'✅ أرسل الخادم إشعاراً تجريبياً لهذا الجهاز.':'أرسل الخادم الطلب ولم يؤكد التسليم لهذا الجهاز.'}catch(e){m.textContent=e.code==='no_web_push_subscription'?'فعّل إشعارات هذا الجهاز أولاً.':'تعذر الإشعار التجريبي من الخادم: '+(e.message||e)}};
window.ynDisablePush=async()=>{const m=document.querySelector('#push-msg');try{const reg=await pushRegistration();const sub=await reg.pushManager?.getSubscription();if(sub){await api('/notifications/web-push/unsubscribe',{endpoint:sub.endpoint}).catch(()=>{});await sub.unsubscribe()}document.querySelector('#push-device-state').textContent='غير مسجل بعد';m.textContent='أُوقفت إشعارات هذا الجهاز.'}catch(e){m.textContent='تعذر الإيقاف: '+(e.message||e)}};}
export function parentReportData(profile){const children=Array.isArray(profile?.children)?profile.children:[];return children.map(c=>({name:c.name||'ابني',grade:c.grade||'',attendance:c.attendanceRate??null,average:c.averageScore??null,lessonsWeek:c.lessonsThisWeek??null,homework:c.homeworkRate??null,lastLesson:c.lastLesson||null,subjects:Array.isArray(c.subjectScores)?c.subjectScores:[],drops:[]}))}
const REPORT_KINDS={weekly:'📈 التقرير الأسبوعي',after_lesson:'📚 تقرير بعد الحصة',level_drop:'⚠️ تنبيه انخفاض مستوى',manual:'📈 تقرير عند الطلب'};
function reportText(r){return['📈 تقرير أكاديمية يلا نتعلم',`الطالب: ${r.childName||'ابني'}${r.grade?' — '+r.grade:''}`,REPORT_KINDS[r.kind]||'تقرير تقدم',r.attendanceRate!=null?`الحضور: ${r.attendanceRate}%`:'',r.averageScore!=null?`متوسط الدرجات المنشورة: ${r.averageScore}%`:'',r.lessonsCount!=null?`حصص مسجلة في الفترة: ${r.lessonsCount}`:'',r.homeworkSubmitted!=null?`واجبات مسلمة: ${r.homeworkSubmitted} (مصححة: ${r.homeworkGraded??0})`:'',r.lastLesson?`آخر حصة: ${r.lastLesson}`:'',...(r.levelDrops||[]).map(d=>`⚠️ انخفاض في ${d.subject}: من ${d.from}% إلى ${d.to}% — ${d.plan||''}`)].filter(Boolean).join('\n')}
export async function renderParentReports(ctx){const{app,header,footer,user,esc,api}=ctx;if(!user){location.hash='#/login';return}
let data={children:[],reports:[]},loadError='';
try{data=await api('/parent/reports',{})}catch(e){loadError=e.message||'تعذر تحميل التقارير'}
const children=data.children||[],reports=data.reports||[];
const byStudent=new Map();for(const r of reports){const rows=byStudent.get(r.studentId)||[];rows.push(r);byStudent.set(r.studentId,rows)}
const when=v=>v?new Date(v).toLocaleString('ar-EG-u-nu-latn'):'';
const reportCard=r=>`<article class="card" style="margin:12px 0;background:#fffaf3"><h3>${REPORT_KINDS[r.kind]||'📈 تقرير تقدم'}</h3><p class="muted">${esc(when(r.createdAt))}${r.periodStart&&r.periodEnd?' • من '+esc(when(r.periodStart))+' إلى '+esc(when(r.periodEnd)):''}</p>
<div class="grid">${[['الحضور',r.attendanceRate!=null?r.attendanceRate+'%':'—'],['متوسط الدرجات',r.averageScore!=null?r.averageScore+'%':'—'],['حصص الفترة',r.lessonsCount??'—'],['واجبات مسلمة / مصححة',`${r.homeworkSubmitted??'—'} / ${r.homeworkGraded??'—'}`]].map(x=>`<div class="card"><b>${esc(x[1])}</b><p class="muted">${x[0]}</p></div>`).join('')}</div>
${r.attendanceNote?`<p class="muted">${esc(r.attendanceNote)}</p>`:''}
${r.lastLesson?`<p><b>آخر حصة:</b> ${esc(r.lastLesson)}${r.attendanceStatus?' • الحضور: '+esc({present:'حاضر',absent:'غائب',late:'متأخر',excused:'بعذر'}[r.attendanceStatus]||r.attendanceStatus):''}</p>`:''}
${r.subjectScores?.length?`<h4>التقدم حسب المادة</h4>${r.subjectScores.map(s=>`<p>${esc(s.subject)}: <b>${esc(s.score)}%</b> <span class="muted">(${esc(s.exams)} اختبار منشور)</span></p>`).join('')}`:'<p class="muted">لا درجات منشورة في هذه الفترة بعد.</p>'}
${r.levelDrops?.length?r.levelDrops.map(d=>`<div class="card" style="background:#fff7ed"><b>⚠️ ${esc(d.subject)}: من ${esc(d.from)}% إلى ${esc(d.to)}%</b><p>${esc(d.plan||'')}</p></div>`).join(''):'<p>✅ لا انخفاض مستوى مرصود في هذا التقرير.</p>'}
<p><a class="btn green" target="_blank" rel="noopener" href="https://wa.me/201020423446?text=${encodeURIComponent(reportText(r))}">إرسال هذا التقرير واتساب</a></p></article>`;
app.innerHTML=header()+`<main class="wrap"><h1>📈 تقارير أبنائي</h1>
<p class="muted">تُنشأ التقارير تلقائياً من البيانات الحقيقية: أسبوعياً مساء الخميس بتوقيت السعودية وقطر، وبعد تسجيل حضور الحصة، وعند انخفاض درجة منشورة 10 نقاط أو أكثر.</p>
${loadError?`<div class="card">تعذر تحميل التقارير الآن: ${esc(loadError)}</div>`:''}
${children.length?children.map(c=>{const rows=byStudent.get(c.studentId)||[];return `<section class="card" style="margin:14px 0"><h2>${esc(c.name||'ابني')}${c.grade?' • '+esc(c.grade):''}</h2>
<p><button class="btn" onclick="ynGenReport('${esc(c.studentId)}')">توليد تقرير الآن</button></p>
${rows.length?rows.map(reportCard).join(''):'<p class="muted">لا تقارير محفوظة بعد — سيظهر أول تقرير تلقائياً عند توفر حضور أو درجات منشورة، أو ولّد تقريراً الآن.</p>'}</section>`}).join(''):'<div class="card">لا ابن مرتبط ومعتمد بحسابك بعد. اربط ابنك بكوده الشخصي من صفحتك، وستعتمد الإدارة الربط ثم تصلك تقاريره تلقائياً.<p><a class="btn" href="#/dashboard">صفحتي وربط ابني</a></p></div>'}
<p id="rep-msg" class="muted" role="status"></p></main>`+footer();
window.ynGenReport=async studentId=>{const m=document.querySelector('#rep-msg');try{const d=await api('/parent/report-generate',{studentId});m.textContent=d.created?'✅ وُلّد التقرير وحُفظ وأُشعرت به في حسابك.':'تقرير اليوم محفوظ بالفعل.';if(d.created)setTimeout(()=>renderParentReports(ctx),500)}catch(e){m.textContent='تعذر توليد التقرير: '+(e.message||e)}};}
const CHECKS={student:['تسجيل طالب واختيار الصفة','رفع صورة البروفايل','نشر منشور في المجتمع','متابعة معلم والإدارة','حجز حصة تجريبية','فتح الواجبات والامتحانات','تثبيت التطبيق'],teacher:['تسجيل معلم واعتماده','رفع الصورة والنبذة واعتمادهما','بطاقة الهوية للإدارة فقط','نشر ومتابعة معلمين والإدارة','إنشاء حصة مجانية ومجموعة','أدوات المعلم','المستحقات بعد 8 حصص'],parent:['تسجيل ولي أمر','ربط ابن بكوده','تقارير بعد الحصة والأسبوعية','تنبيه انخفاض المستوى','مراسلة المعلم','الدفع والمحفظة'],agent:['تسجيل وكيل واعتماده','رابط وكود الإحالة وQR','متابعة المعلمين المحالين','العمولات وطلب السحب'],admin:['دخول الإدارة وكل الصلاحيات','اعتماد معلم وصورة ونبذة ومنشور','إضافة وحذف مستخدمين','الباقات والعروض وEasyKash','المحتوى والآراء والدروس المجانية','إعدادات المزودين والتحليلات','النسخة الاحتياطية ومراقبة الأخطاء']};
export function renderTestCenter(ctx){const{app,header,footer,profile,esc}=ctx;if(profile?.role!=='admin'){app.innerHTML=header()+'<main class="wrap"><div class="card">مركز الاختبار للإدارة فقط.</div></main>'+footer();return}
let state={};try{state=JSON.parse(localStorage.getItem('yn-test-checks')||'{}')}catch{}
const total=Object.values(CHECKS).flat().length,done=Object.values(state).filter(Boolean).length;
app.innerHTML=header()+`<main class="wrap"><h1>🧪 مركز اختبار الصفات</h1><div class="card"><b>اكتمل ${done} من ${total}</b><div class="progress"><i style="width:${Math.round(done/total*100)}%"></i></div><p class="muted">اختبر كل بند بحساب حقيقي لكل صفة قبل الإطلاق الإعلاني، وعلّم عليه هنا. تُحفظ العلامات على هذا الجهاز.</p></div>
${Object.entries(CHECKS).map(([role,items])=>`<section class="card" style="margin:14px 0"><h2>${{student:'🎓 طالب',teacher:'🧑‍🏫 معلم',parent:'👨‍👩‍👧 ولي أمر',agent:'🤝 وكيل',admin:'🛡️ إدارة'}[role]}</h2>${items.map((it,i)=>{const k=role+'-'+i;return `<label style="display:block;padding:8px 0"><input type="checkbox" data-k="${k}" ${state[k]?'checked':''}> ${esc(it)}</label>`}).join('')}</section>`).join('')}
<p><button class="btn ghost" onclick="localStorage.removeItem('yn-test-checks');location.reload()">تصفير العلامات</button></p></main>`+footer();
app.querySelectorAll('input[data-k]').forEach(cb=>cb.addEventListener('change',()=>{state[cb.dataset.k]=cb.checked;localStorage.setItem('yn-test-checks',JSON.stringify(state))}));}
