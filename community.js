// نسخة الموقع 20270102-bottombar-design1
// مجتمع يلا نتعلم — تصميم «مجتمع 4» (برتقالي فاتح × كريمي، أيقونات 3D)
// يُستدعى من app.js:  import { renderCommunity } from './community.js';
//                     await renderCommunity({ app, header, footer, user, profile, db, auth, WORKER, esc, api });
import {
  collection, getDocs, query, where, limit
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
/* ===== تصميم مجتمع 1 المعتمد (زمردي × بيج) ===== */
.comm5{background:#f7f1e3;padding-bottom:96px}
.comm5-hero{background:radial-gradient(120% 140% at 85% -20%,#0a7a5c,#065f46 55%,#064e3b);border-radius:0 0 50% 50%/0 0 56px 56px;padding:18px 18px 44px;text-align:center}
.comm5-hero:after{display:none}
.comm5-top{display:flex;align-items:center;justify-content:space-between;max-width:1100px;margin:auto}
.comm5-brand{display:flex;align-items:center;gap:10px;text-align:right}
.comm5-brand img{width:54px;height:54px;border-radius:50%;background:#fff;padding:4px;object-fit:contain}
.comm5-brand b{font-size:24px;display:block;line-height:1.1}
.comm5-brand small{opacity:.9;font-size:12px}
.comm5-icbtn{width:48px;height:48px;border-radius:50%;border:1.5px solid #ffffff88;background:#ffffff14;color:#fff;font-size:21px;cursor:pointer;position:relative;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}
.comm5-icbtn .dot{position:absolute;top:-4px;inset-inline-end:-4px;background:#f97316;color:#fff;border-radius:50%;min-width:20px;height:20px;font-size:12px;font-weight:900;display:flex;align-items:center;justify-content:center;padding:0 4px}
.comm5-hero h1{font-size:clamp(34px,7vw,52px);margin:14px 0 4px}
.comm5-hero h1 u{text-decoration:none;border-bottom:5px solid #fbbf24;border-radius:4px;padding-bottom:2px}
.comm5-hero .sub{font-size:17px;opacity:.95}
.comm5-hero .members{margin-top:8px;font-weight:800}
.comm5-searchbar{max-width:640px;margin:16px auto 0;display:none}
.comm5-searchbar.open{display:block}
.comm5-searchbar input{border-radius:999px;border:0;padding:14px 20px}
.comm5-subjects{display:flex;gap:14px;overflow-x:auto;padding:6px 4px 10px;justify-content:flex-start;scrollbar-width:none}
.comm5-subjects::-webkit-scrollbar{display:none}
.comm5-subjbtn{background:none;border:0;cursor:pointer;font:inherit;text-align:center;flex:none;width:82px;color:#292524;font-weight:800;font-size:14px}
.comm5-subjbtn .circ{width:72px;height:72px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:30px;margin:0 auto 6px;border:3px solid transparent;box-shadow:0 6px 16px #065f4618}
.comm5-subjbtn.on .circ{border-color:#059669;outline:3px solid #a7f3d0}
.comm5-composer{border:0;border-radius:26px;padding:16px}
.comm5-crow{display:flex;gap:12px;align-items:center}
.comm5-crow .comm5-ava{width:56px;height:56px}
.comm5-crow input{flex:1;border-radius:999px;background:#faf6ee;border:1.5px solid #e7e0cf;padding:15px 20px;margin:0}
.comm5-crow .imgbtn{background:none;border:0;font-size:30px;cursor:pointer;color:#059669}
.comm5-cactions{display:flex;align-items:center;gap:6px;border-top:1px solid #f0ead9;margin-top:14px;padding-top:12px;flex-wrap:wrap}
.comm5-cactions button{background:none;border:0;font:inherit;font-weight:900;cursor:pointer;padding:9px 14px;border-radius:999px;color:#292524}
.comm5-cactions button:hover{background:#ecfdf5}
.comm5-cactions .pub{background:#059669;color:#fff;padding:11px 34px;margin-inline-start:auto}
.comm5-cactions .pub:disabled{opacity:.55}
.comm5-card{border-radius:26px}
.comm5-follow{border:2px solid #059669!important;color:#047857!important;background:#fff!important;border-radius:999px;padding:8px 20px;font-weight:900}
.comm5-follow.on{background:#059669!important;color:#fff!important}
.comm5-dots{background:none;border:0;font-size:22px;cursor:pointer;color:#44403c;padding:6px}
.comm5-verified{color:#0284c7;font-size:17px}
.comm5-pinned{background:#ecfdf5;color:#047857;border-radius:999px;padding:3px 12px;font-size:13px;font-weight:900}
.comm5-actbar{display:flex;align-items:center;gap:18px;border-top:1px solid #f0ead9;padding-top:12px;flex-wrap:wrap}
.comm5-actbar button{background:none;border:0;font:inherit;font-weight:800;cursor:pointer;color:#44403c;font-size:16px;padding:6px 4px}
.comm5-actbar .heart{font-size:24px}
.comm5-actbar .sp{flex:1}
.comm5-poll button{display:block;width:100%;text-align:right;background:#faf6ee;border:2px solid #d1fae5;border-radius:16px;padding:12px 16px;margin:8px 0;font:inherit;font-weight:800;cursor:pointer;position:relative;overflow:hidden}
.comm5-poll button i{position:absolute;inset:0;background:#a7f3d066;z-index:0}
.comm5-poll button span{position:relative;z-index:1}
.comm5-video{width:100%;aspect-ratio:16/9;border:0;border-radius:18px;margin:8px 0}
.comm5-bottom{position:fixed;bottom:0;inset-inline:0;background:#fff;border-top:1px solid #e7e0cf;display:flex;justify-content:space-around;padding:8px 4px calc(8px + env(safe-area-inset-bottom));z-index:60;box-shadow:0 -6px 24px #065f4614}
.comm5-bottom a{text-decoration:none;color:#57534e;font-weight:800;font-size:13px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:62px}
.comm5-bottom a .bi{font-size:23px}
.comm5-bottom a.on{color:#059669}
.comm5-bottom .ask{background:#059669;color:#fff!important;width:64px;height:64px;border-radius:50%;margin-top:-30px;justify-content:center;box-shadow:0 10px 24px #05966955;font-size:14px}
.comm5-bottom .ask .bi{font-size:26px;line-height:1}
@media(max-width:640px){.comm5-wrap{padding:14px 12px 0}.comm5-subjbtn{width:74px}.comm5-subjbtn .circ{width:64px;height:64px;font-size:26px}}

/* ===== تصميم مجتمع 3 المعتمد (برتقالي غروب) ===== */
.comm5{background:linear-gradient(180deg,#ff8a3d 0,#ffb26b 220px,#ffe9d6 520px,#fff7ee 100%);padding-bottom:104px}
.comm5-hero{background:transparent;border-radius:0;padding:14px 16px 6px;text-align:right}
.comm5-brand b{color:#fff}.comm5-brand small{color:#fff;opacity:.95}
.comm5-brand img{background:linear-gradient(135deg,#ffb020,#ff6a00);border-radius:50%}
.comm5-icbtn{background:#ffffff33;border-color:#ffffff66;backdrop-filter:blur(6px)}
.comm5-sunset{max-width:1100px;margin:14px auto 0;background:linear-gradient(120deg,#7c4a8acc,#ff7a3dcc);border:1.5px solid #ffffff88;border-radius:34px;padding:22px;color:#fff;display:flex;gap:18px;align-items:center;overflow:hidden;box-shadow:0 18px 40px #c2410c33;backdrop-filter:blur(8px)}
.comm5-sunset .txt{flex:1;min-width:0}
.comm5-sunset .pill{display:inline-block;background:#ffffff2e;border:1px solid #ffffff66;border-radius:999px;padding:5px 16px;font-weight:900}
.comm5-sunset h1{font-size:clamp(30px,6vw,48px);margin:10px 0 4px;font-weight:900}
.comm5-sunset p{margin:0;opacity:.95;font-size:16px}
.comm5-sunset .members{margin-top:10px;font-weight:900}
.comm5-sunset img.sun{width:42%;max-width:420px;height:230px;object-fit:cover;border-radius:46% 54% 52% 48%/58% 46% 54% 42%;border:3px solid #ffffff88;flex:none}
.comm5-sunset .row{display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}
.comm5-sunset .followed{background:#fff;color:#ea580c;border:0;border-radius:999px;padding:12px 26px;font-weight:900;font:inherit;cursor:pointer}
.comm5-sunset .bell{background:#ffffff2e;color:#fff;border:1.5px solid #ffffff88;border-radius:999px;padding:12px 22px;font-weight:900;font:inherit;cursor:pointer}
.comm5-stories{max-width:1100px;margin:18px auto 0;padding:0 16px}
.comm5-stories h3,.comm5-suggest h3{margin:0 0 10px;color:#431407;font-size:21px}
.comm5-stories .row{display:flex;gap:16px;overflow-x:auto;padding:4px 2px 10px;scrollbar-width:none}
.comm5-story{background:none;border:0;font:inherit;text-align:center;flex:none;width:86px;font-weight:800;color:#431407;cursor:pointer}
.comm5-story .ring{width:76px;height:76px;border-radius:50%;padding:3px;background:conic-gradient(#ff6a00,#ff2e88,#ffb020,#ff6a00);margin:0 auto 6px;position:relative}
.comm5-story .ring .comm5-ava{width:100%;height:100%;font-size:28px;border:3px solid #fff7ee}
.comm5-story .plus{position:absolute;bottom:0;inset-inline-end:0;background:#ff6a00;color:#fff;width:24px;height:24px;border-radius:50%;font-weight:900;border:2px solid #fff}
.comm5-card{background:#fffaf3e8;border:1px solid #fed7aa;border-radius:28px;box-shadow:0 12px 30px #c2410c14}
.comm5-composer{background:#ffffffb8;backdrop-filter:blur(8px);border:1.5px solid #ffffff}
.comm5-crow input{background:#fff7ee;border-color:#fed7aa}
.comm5-cactions .pub{background:linear-gradient(90deg,#ff8a3d,#ff5e1a);border-radius:999px;padding:12px 34px}
.comm5-tab{border-color:#fed7aa;color:#9a3412}.comm5-tab.on{background:#ff6a00;border-color:#ff6a00;color:#fff}
.comm5-subjbtn.on .circ{border-color:#ff6a00;outline-color:#ffedd5}
.comm5-follow{border-color:#ff6a00!important;color:#ea580c!important}
.comm5-follow.on{background:#ff6a00!important;color:#fff!important}
.comm5-act.on{background:#ffedd5;border-color:#ff6a00;color:#9a3412}
.comm5-btn{background:#ff6a00}.comm5-btn.ghost{background:#fff;color:#ea580c;border-color:#fed7aa}
.comm5-name{color:#431407}.comm5-subj{color:#ea580c}
.comm5-poll button{border-color:#fed7aa}.comm5-poll button i{background:#fdba7466}
.comm5-suggest{max-width:1100px;margin:6px auto 0;padding:0 16px}
.comm5-suggest .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
.comm5-suggest .card{background:linear-gradient(135deg,#fff7ee,#ffe4c7);border:1px solid #fed7aa;border-radius:24px;padding:16px;display:flex;gap:12px;align-items:center}
.comm5-bottom{background:#fffaf3f2;backdrop-filter:blur(10px);border-top:1px solid #fed7aa}
.comm5-bottom a.on{color:#ff6a00}
.comm5-bottom .ask{background:linear-gradient(135deg,#ff8a3d,#ff5e1a);box-shadow:0 10px 24px #ff6a0055}
@media(max-width:640px){.comm5-sunset{flex-direction:column-reverse;text-align:center}.comm5-sunset img.sun{width:100%;height:190px}.comm5-sunset .row{justify-content:center}}

/* ===== تصميم مجتمع 4 المعتمد (برتقالي فاتح × كريمي، أيقونات 3D) ===== */
.comm5{background:linear-gradient(180deg,#fff3e2,#fffaf2 340px,#fff7ec);padding-bottom:110px;color:#1e2a4a}
.comm5-hero{background:transparent;border-radius:0;padding:16px 16px 4px;text-align:right}
.comm5-hero .in{max-width:1100px;margin:auto}
.comm5-brand b{color:#16265c;font-size:27px}.comm5-brand b i{font-style:normal;color:#f97316}
.comm5-brand small{color:#475069;font-size:13px;font-weight:700}
.comm5-brand img{background:#fff;border-radius:16px;box-shadow:0 8px 20px #f9731622}
.comm5-icbtn{background:#fff;border:1px solid #ffe3c7;color:#16265c;box-shadow:0 8px 20px #c2410c14;backdrop-filter:none}
.comm5-icbtn .dot{background:#ef4444}
.comm5-hero4{margin-top:16px;background:linear-gradient(115deg,#ffd9ae,#ff9a3d 48%,#ff7a1a);border-radius:34px;padding:24px 22px 20px;color:#16265c;box-shadow:0 20px 44px #ea580c2e;position:relative;overflow:hidden}
.comm5-hero4 .grid{display:flex;gap:18px;align-items:center}
.comm5-hero4 .txt{flex:1;min-width:0}
.comm5-hero4 h1{font-size:clamp(34px,6.5vw,54px);margin:0;line-height:1.25;font-weight:900;color:#fff;text-shadow:0 3px 0 #ea580c33}
.comm5-hero4 h1 span{display:block;color:#16265c;text-shadow:none}
.comm5-hero4 .tag{font-weight:900;font-size:17px;margin:8px 0 14px}
.comm5-hero4 .join{background:#fff;color:#16265c;border:0;border-radius:999px;padding:12px 26px;font-weight:900;font:inherit;cursor:pointer;box-shadow:0 10px 22px #9a341233}
.comm5-hero4 img.kids{width:44%;max-width:440px;aspect-ratio:440/410;object-fit:cover;border-radius:28px;flex:none;box-shadow:0 16px 34px #9a341240}
.comm5-hero4 .deco{position:absolute;font-size:34px;filter:drop-shadow(0 6px 8px #9a341244)}
.comm5-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:18px}
.comm5-stat{background:#fff8ee;border-radius:22px;padding:12px 14px;display:flex;align-items:center;gap:12px;box-shadow:0 10px 24px #9a34121f}
.comm5-stat .ic{font-size:32px;filter:drop-shadow(0 5px 6px #0002)}
.comm5-stat b{font-size:24px;display:block;line-height:1.1;color:#16265c}
.comm5-stat small{color:#6b5a4a;font-weight:800}
.comm5-searchbar{max-width:1100px;margin:14px auto 0}
.comm5-searchbar input{border:2px solid #fed7aa;background:#fff}
.comm5-wrap{max-width:1100px}
.comm5-subjects{gap:12px;padding:14px 2px 8px}
.comm5-subjbtn{width:96px;color:#16265c;font-size:15px}
.comm5-subjbtn .tile{height:92px;border-radius:26px;background:#fff;border:2px solid #ffedd5;box-shadow:0 12px 26px #c2410c14;display:flex;align-items:center;justify-content:center;margin-bottom:8px;transition:.15s}
.comm5-subjbtn .tile img{width:62px;height:62px;object-fit:contain;filter:drop-shadow(0 6px 8px #0002)}
.comm5-subjbtn.on{color:#ea580c}
.comm5-subjbtn.on .tile{background:linear-gradient(145deg,#ff9a3d,#ff6a00);border-color:#ff6a00;box-shadow:0 14px 30px #ea580c40}
.comm5-card{background:#fff;border:1px solid #ffe9d2;border-radius:30px;box-shadow:0 14px 34px #c2410c12}
.comm5-composer{background:#fffaf2;border:1px solid #ffe9d2;backdrop-filter:none}
.comm5-crow input{background:#fff1de;border:1.5px solid #ffe3c7;border-radius:999px}
.comm5-crow .spark{font-size:26px;color:#f59e0b}
.comm5-cactions{border-top:0;gap:12px}
.comm5-cactions .act3{flex:1;background:#fff;border:1.5px solid #ffe9d2;border-radius:22px;padding:12px;display:flex;align-items:center;justify-content:center;gap:10px;font-size:17px;box-shadow:0 10px 22px #c2410c10}
.comm5-cactions .act3 img{width:40px;height:40px;object-fit:contain;filter:drop-shadow(0 5px 6px #0002)}
.comm5-cactions .pub{background:linear-gradient(90deg,#ff9a3d,#ff6a00);padding:14px 36px;font-size:17px}
.comm5-tab{border-color:#fed7aa;color:#9a3412;background:#fff}.comm5-tab.on{background:#ff6a00;border-color:#ff6a00;color:#fff}
.comm5-name{color:#16265c}.comm5-verified{color:#0284c7}
.comm5-follow{border-color:#fdba74!important;color:#ea580c!important;background:#fff7ed!important}
.comm5-follow.on{background:#ff6a00!important;color:#fff!important}
.comm5-actions{border-top:1px solid #ffedd5}
.comm5-act{background:#fffaf2;border-color:#ffe9d2;color:#33415e}
.comm5-act.on{background:#ffedd5;border-color:#ff6a00;color:#9a3412}
.comm5-photo{border-radius:24px;border-color:#ffe9d2}
.comm5-poll button{border-color:#fed7aa;background:#fffaf2}.comm5-poll button i{background:#fdba7480}
.comm5-suggest h3{color:#16265c}
.comm5-suggest .grid{grid-template-columns:repeat(auto-fill,minmax(190px,1fr))}
.comm5-suggest .card{background:#fff;border:1px solid #ffe9d2;border-radius:26px;flex-direction:column;text-align:center;padding:20px 14px}
.comm5-suggest .card .comm5-ava{width:76px;height:76px;font-size:30px;margin:auto}
.comm5-suggest .card .comm5-act{border:2px solid #fdba74;color:#ea580c;background:#fff;padding:9px 30px}
.comm5-suggest .card .comm5-act.on{background:#ff6a00;color:#fff;border-color:#ff6a00}
.comm5-bottom{background:#fffffff2;backdrop-filter:blur(10px);border-top:1px solid #ffe9d2;padding:10px 6px calc(10px + env(safe-area-inset-bottom))}
.comm5-bottom a{color:#475069;min-width:64px;padding:8px 6px;border-radius:999px}
.comm5-bottom a.on{background:linear-gradient(90deg,#ff9a3d,#ff6a00);color:#fff;box-shadow:0 12px 26px #ea580c40}
.comm5-toast{background:#16265c}
@media(max-width:640px){.comm5-hero4 .grid{flex-direction:column-reverse;text-align:center}.comm5-hero4 img.kids{width:100%}.comm5-stats{grid-template-columns:repeat(3,1fr);gap:8px}.comm5-stat{flex-direction:column;text-align:center;gap:2px;padding:10px 6px}.comm5-stat b{font-size:19px}.comm5-subjbtn{width:84px}.comm5-subjbtn .tile{height:80px}}

/* ===== إصلاح تنسيق المجتمع: كبسولات مدمجة وأيقونات مركزة بلا قص ===== */
.comm5 .comm5-stories .row{padding:8px 4px 10px;gap:12px}
.comm5 .comm5-story{width:78px;padding:0;line-height:1.35}
.comm5 .comm5-story .ring{display:block;width:68px;height:68px;box-sizing:border-box;margin:0 auto 6px}
.comm5 .comm5-story .ring .comm5-ava{box-sizing:border-box}
.comm5 .comm5-story .plus{display:flex;align-items:center;justify-content:center;line-height:1}
.comm5 .comm5-subjects{gap:10px;padding:10px 2px 8px;align-items:flex-start}
.comm5 .comm5-subjbtn{width:80px;padding:0;line-height:1.35}
.comm5 .comm5-subjbtn .tile{width:74px;height:74px;min-height:0;padding:8px;margin:0 auto 7px;box-sizing:border-box}
.comm5 .comm5-subjbtn .tile img{width:50px;height:50px;max-width:100%;object-fit:contain}
.comm5 .comm5-crow .comm5-ava{flex:none}
.comm5 .comm5-crow input{min-width:0}
.comm5 .comm5-cactions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.comm5 .comm5-cactions .act3{min-width:0;padding:9px 4px;gap:6px;font-size:15px;white-space:nowrap}
.comm5 .comm5-cactions .act3 img{width:30px;height:30px;flex:none;object-fit:contain}
.comm5 .comm5-cactions .pub{grid-column:1/-1;justify-self:start;margin:0}
.comm5 #c5publish{background:linear-gradient(90deg,#ff9a3d,#ff6a00)!important;color:#fff!important;opacity:1!important;border:0;border-radius:999px;padding:14px 42px;font-weight:900;cursor:pointer;box-shadow:0 12px 26px #ea580c40}
.comm5 #c5publish:disabled{opacity:.65!important;cursor:wait}
@media(max-width:640px){.comm5 .comm5-subjbtn{width:76px;font-size:14px}.comm5 .comm5-subjbtn .tile{width:70px;height:70px}.comm5 .comm5-subjbtn .tile img{width:46px;height:46px}.comm5 .comm5-cactions{gap:8px}.comm5 .comm5-cactions .act3{font-size:14px}.comm5 .comm5-cactions .act3 img{width:27px;height:27px}}

`;

export async function renderCommunity(ctx = {}) {
  const { app, header, footer, user, profile, db, api } = ctx;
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
  let subject = 'الكل', tab = 'all', search = '', sort = 'new', ctype = 'post', category = 'all', pollMode = false, videoMode = false;
  let feedNote = '', loadError = '';

  const key = p => p._col + ':' + p.id;
  const findPost = k => [...posts, ...mine, ...pending, ...savedExtra].find(p => key(p) === k);
  const ts = v => v?.toDate ? v.toDate().getTime() : (v?.seconds ? v.seconds * 1000 : (Date.parse(v) || 0));
  const when = v => { const t = ts(v); return t ? new Date(t).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };
  const norm = (d, col) => {
    const x = d.data();
    return { id: d.id, _col: col, title: x.title || '', body: x.body || x.text || '',
      subject: x.subject || 'عام', type: (x.type || x.kind) === 'question' ? 'question' : 'post',
      authorId: x.authorId || '', authorName: x.authorName || 'عضو يلا نتعلم',
      authorRole: x.authorRole || '', authorPhoto: x.authorPhoto || x.authorPhotoUrl || '',
      status: x.status === 'published' ? 'approved' : (x.status || 'approved'), likes: Array.isArray(x.likes) ? x.likes : [],
      reactions: (x.reactions && typeof x.reactions === 'object') ? x.reactions : {},
      savedBy: Array.isArray(x.savedBy) ? x.savedBy : [],
      reports: Array.isArray(x.reports) ? x.reports : [],
      acceptedCommentId: x.acceptedCommentId || '', createdAt: x.createdAt || null,
      imageData: x.imageData || '', imageStatus: x.imageStatus || (x.imageData ? (x.status==='approved'?'approved':'pending') : ''),
      commentsCount: x.commentsCount ?? x.commentCount ?? 0, pollOptions: Array.isArray(x.pollOptions)?x.pollOptions:[], pollVotes:(x.pollVotes&&typeof x.pollVotes==='object')?x.pollVotes:{}, videoUrl:x.videoUrl||'', pinned:!!x.pinned, category:x.category||'', grade:x.grade||'' };
  };
  const safePhoto = u => /^https:\/\//i.test(u || '') ? esc(u) : '';
  const avatar = (name, photo) => safePhoto(photo)
    ? `<span class="comm5-ava"><img src="${safePhoto(photo)}" alt="صورة في أكاديمية يلا نتعلم" loading="lazy" decoding="async"></span>`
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
  app.innerHTML = `
  <style>${CSS}</style>
  <div class="comm5" id="comm5">
    <div class="comm5-hero"><div class="in">
      <div class="comm5-top">
        <div class="comm5-brand"><img src="assets/logo.png" alt="يلا نتعلم" loading="eager" decoding="async" width="256" height="335"><div><b><i>يلا</i> نتعلم</b><small>أكاديمية يلا نتعلم</small></div></div>
        <div style="display:flex;gap:10px">
          <a class="comm5-icbtn" href="#/notifications" title="الإشعارات" aria-label="الإشعارات">🔔<span class="dot" id="c5bell" hidden></span></a>
          <button class="comm5-icbtn" data-act="searchtoggle" title="بحث" aria-label="بحث">🔍</button>
        </div>
      </div>
      <div class="comm5-hero4">
        <span class="deco" style="top:14px;inset-inline-start:18px">💬</span>
        <span class="deco" style="bottom:118px;inset-inline-start:26px">💡</span>
        <div class="grid">
          <div class="txt">
            <h1>مجتمعنا <span>يلا نتعلم</span></h1>
            <p class="tag">نتشارك • نسأل • نتطور معاً</p>
            <button class="join" data-act="tab" data-v="people">انضم للمجتمع ←</button>
            <p class="members" id="c5members" style="margin:12px 0 0;font-weight:900">🟢 مجتمع آمن بإشراف إدارة الأكاديمية</p>
          </div>
          <img class="kids" src="assets/community-hero4.jpg" alt="طلاب مجتمع يلا نتعلم" loading="lazy" decoding="async" width="440" height="410">
        </div>
        <div class="comm5-stats">
          <div class="comm5-stat"><span class="ic">👥</span><div><b id="c5statMembers">—</b><small>عضو في المجتمع</small></div></div>
          <div class="comm5-stat"><span class="ic">💬</span><div><b id="c5statPosts">—</b><small>منشور معتمد</small></div></div>
          <div class="comm5-stat"><span class="ic">🏆</span><div><b id="c5statReact">—</b><small>تفاعل وتعليق</small></div></div>
        </div>
      </div>
      <div class="comm5-searchbar" id="c5searchbar"><input id="c5search" type="search" placeholder="🔎 ابحث في المنشورات والأسئلة والأعضاء..."></div>
    </div></div>
    <section class="comm5-stories"><h3>قصص المجتمع <span style="float:left;color:#ea580c;font-size:15px">عرض الكل ‹</span></h3><div class="row" id="c5stories"></div></section>
    <main class="comm5-wrap">
      <div class="comm5-subjects" id="c5chips"></div>
      <div id="c5composer"></div>
      <div class="comm5-tabs" id="c5cats"></div>
      <div class="comm5-tabs" id="c5tabs" style="margin-top:0"></div>
      <div class="comm5-tools">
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
    <section class="comm5-suggest" id="c5suggest"></section>
    <nav class="comm5-bottom">
      <a href="#/"><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><path d='M3 10.6 12 3l9 7.6'/><path d='M5.2 9.4V21h13.6V9.4'/></svg>الرئيسية</a>
      <a href="#/community" class="on"><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><path d='M16 19.5V18a3.6 3.6 0 0 0-3.6-3.6H7.6A3.6 3.6 0 0 0 4 18v1.5'/><circle cx='10' cy='8' r='3.6'/><path d='M20 19.5V18a3.6 3.6 0 0 0-2.6-3.5'/><path d='M15.4 4.6a3.6 3.6 0 0 1 0 6.9'/></svg>المجتمع</a>
      <a href="#/free-lessons"><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><circle cx='12' cy='12' r='9'/><path d='M10 8.5v7l6-3.5z'/></svg>الدروس</a>
      <a href="#/homework"><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><path d='M9 3.5h6v3H9z'/><path d='M15 5h2.2A1.8 1.8 0 0 1 19 6.8v12.4a1.8 1.8 0 0 1-1.8 1.8H6.8A1.8 1.8 0 0 1 5 19.2V6.8A1.8 1.8 0 0 1 6.8 5H9'/><path d='m9.2 14 2 2 3.8-3.8'/></svg>الواجبات</a>
      <a href="#/dashboard"><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true' focusable='false'><circle cx='12' cy='8' r='4'/><path d='M4.5 21a7.5 7.5 0 0 1 15 0'/></svg>حسابي</a>
    </nav>
  </div>`;

  const root = app.querySelector('#comm5');
  const $ = s => root.querySelector(s);

  // ---------- أجزاء الواجهة ----------
  const SUBJ_CIRCLES = [
    ['الكل', 'assets/subj-all.png'], ['الرياضيات', 'assets/subj-math.png'],
    ['اللغة العربية', 'assets/subj-arabic.png'], ['العلوم', 'assets/subj-science.png'],
    ['الفيزياء', 'assets/subj-physics.png'], ['الكيمياء', 'assets/subj-chemistry.png'],
    ['الأحياء', 'assets/subj-biology.png'], ['اللغة الإنجليزية', 'assets/subj-english.png']];
  function renderChips() {
    $('#c5chips').innerHTML = SUBJ_CIRCLES.map(([v, ic]) =>
      `<button class="comm5-subjbtn ${subject === v ? 'on' : ''}" data-act="chip" data-v="${esc(v)}">
        <span class="tile"><img src="${ic}" alt="${esc(v)}" loading="lazy" decoding="async" width="62" height="62"></span>${esc(v === 'اللغة الإنجليزية' ? 'إنجليزي' : v)}</button>`).join('');
    const cats = [['all', '✦ الكل'], ['questions', '❓ أسئلة'], ['posts', '📄 منشورات'],
      ['files', '📎 ملفات'], ['challenges', '🏆 تحديات'], ['announcements', '📣 إعلانات']];
    $('#c5cats').innerHTML = cats.map(([v, l]) =>
      `<button class="comm5-tab ${category === v ? 'on' : ''}" data-act="cat" data-v="${v}">${l}</button>`).join('');
  }
  function renderTabs() {
    const tabs = [['all', '🌿 كل المنشورات']];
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
        <p>تقدر تتصفح المجتمع دلوقتي، والتفاعل والنشر والمتابعة للأعضاء المسجلين.</p>
        <a class="comm5-btn" href="#/login">تسجيل الدخول</a> <a class="comm5-btn ghost" href="#/register">إنشاء حساب</a></div>`;
      return;
    }
    $('#c5composer').innerHTML = `<form class="comm5-card comm5-composer" id="c5form">
      <div class="comm5-crow">
        ${avatar(myName, myPhoto)}
        <input id="c5title" maxlength="140" placeholder="شاركنا حاجة اتعلمتها النهاردة...">
        <span class="spark" aria-hidden="true">✨</span>
        <label class="imgbtn" title="أضف صورة" aria-label="أضف صورة" hidden>🖼️
          <input id="c5photo" type="file" accept="image/*" hidden></label>
      </div>
      <div id="c5expand" hidden>
        <div class="comm5-seg">
          <button type="button" data-act="ctype" data-v="post" class="${ctype === 'post' ? 'on' : ''}">📢 منشور</button>
          <button type="button" data-act="ctype" data-v="question" class="${ctype === 'question' ? 'on' : ''}">❓ سؤال</button>
          <button type="button" data-act="ctype" data-v="challenge" class="${ctype === 'challenge' ? 'on' : ''}">🏆 تحدي</button>
        </div>
        <textarea id="c5body" maxlength="3000" placeholder="${ctype === 'question' ? 'اشرح سؤالك بالتفصيل عشان المعلمين وزملاءك يقدروا يساعدوك...' : 'اكتب منشورك هنا...'}"></textarea>
        <div id="c5pollbox" ${pollMode ? '' : 'hidden'}>
          <b>📊 خيارات الاستطلاع</b>
          <input id="c5poll1" maxlength="80" placeholder="الخيار الأول">
          <input id="c5poll2" maxlength="80" placeholder="الخيار الثاني">
          <input id="c5poll3" maxlength="80" placeholder="الخيار الثالث (اختياري)">
          <input id="c5poll4" maxlength="80" placeholder="الخيار الرابع (اختياري)">
        </div>
        <div id="c5videobox" ${videoMode ? '' : 'hidden'}>
          <b>🎥 رابط الفيديو</b>
          <input id="c5video" type="url" placeholder="رابط يوتيوب أو فيديو تعليمي...">
          <p class="comm5-note" style="margin:0">${isAdmin ? 'فيديو الإدارة يظهر فوراً.' : 'رابط الفيديو يُراجع من الإدارة قبل ظهوره للجميع.'}</p>
        </div>
        <div id="c5photoprev"></div>
        <select id="c5subject" aria-label="المادة">
          ${SUBJECTS.map(x => `<option ${x === 'عام' ? 'selected' : ''}>${x}</option>`).join('')}
        </select>
        <p class="comm5-note" style="margin:0">${isAdmin
          ? 'منشورات الإدارة وصورها وفيديوهاتها تظهر فوراً.'
          : 'منشورك وصورتك وفيديوك تُراجع من الإدارة قبل ظهورها للجميع لحماية الأطفال، وتقدر تشوفها في «محتواي». الروابط في النص غير مسموحة لغير الإدارة.'}</p>
        <p id="c5msg" style="margin:6px 0 0"></p>
      </div>
      <div class="comm5-cactions">
        <button type="button" class="act3" data-act="addphoto"><img src="assets/act-photo.png" alt="" width="40" height="40">صورة</button>
        <button type="button" class="act3" data-act="addpoll"><img src="assets/act-poll.png" alt="" width="40" height="40">استطلاع</button>
        <button type="button" class="act3" data-act="addvideo"><img src="assets/act-video.png" alt="" width="40" height="40">فيديو</button>
        <button class="pub" id="c5publish" type="submit">نشر</button>
      </div>
    </form>`;
    $('#c5form').addEventListener('submit', publish);
    $('#c5photo').addEventListener('change', pickPhoto);
    const expand = () => { $('#c5expand').hidden = false; };
    $('#c5title').addEventListener('focus', expand);
    if (pollMode || videoMode || photoData) expand();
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

  function videoHtml(p) {
    const m = String(p.videoUrl).match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{6,})/);
    if (m) return `<iframe class="comm5-video" src="https://www.youtube-nocookie.com/embed/${esc(m[1])}" allowfullscreen loading="lazy" title="فيديو المنشور"></iframe>`;
    return `<p><a class="comm5-btn ghost" href="${esc(p.videoUrl)}" target="_blank" rel="noopener">🎥 شاهد الفيديو</a></p>`;
  }
  function pollHtml(p) {
    const votes = Object.values(p.pollVotes || {});
    const total = votes.length, mineVote = user ? p.pollVotes?.[user.uid] : undefined;
    return `<div class="comm5-poll"><b>📊 استطلاع</b>${p.pollOptions.map((o, i) => {
      const n = votes.filter(v => v === i).length, pct = total ? Math.round(n / total * 100) : 0;
      return `<button data-act="vote" data-k="${esc(key(p))}" data-v="${i}"><i style="width:${pct}%"></i><span>${mineVote === i ? '✅ ' : ''}${esc(o)} — ${pct}% (${n})</span></button>`;
    }).join('')}<span class="comm5-meta">${total} صوت</span></div>`;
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
          <span class="comm5-name">${esc(p.authorName)}</span>${(p.authorRole === 'teacher' || p.authorRole === 'admin') ? ' <span class="comm5-verified" title="حساب موثّق">✔️</span>' : ''}
          ${p.pinned ? '<span class="comm5-pinned">📌 مثبت</span>' : ''}
          ${p.authorRole === 'admin' ? '<span class="comm5-pinned">🛡️ إدارة الأكاديمية</span>' : ''}
          ${p.authorRole ? `<span class="comm5-meta">• ${esc(ROLE_AR[p.authorRole] || p.authorRole)}</span>` : ''}
          <span class="comm5-badge ${p.type === 'question' ? 'q' : 'post'}">${p.type === 'question' ? '❓ سؤال' : '📢 منشور'}</span>
          ${p._col === 'announcements' ? '<span class="comm5-badge ann">إعلان الأكاديمية</span>' : ''}
          ${p.acceptedCommentId ? '<span class="comm5-badge acc">✅ تمت الإجابة</span>' : ''}
          ${statusBadge(p)}
          <div class="comm5-meta">${when(p.createdAt)}${p.subject ? ` • <span class="comm5-subj">${esc(p.subject)}</span>` : ''}</div>
        </div>
        ${uid && p.authorId && !isMine ? `<button class="comm5-follow ${isFollowing ? 'on' : ''}" data-act="follow" data-k="${esc(k)}">${isFollowing ? '✓ بتتابعه' : '＋ متابعة'}</button>` : ''}
        <button class="comm5-dots" data-act="share" data-k="${esc(k)}" title="مشاركة المنشور" aria-label="مشاركة">•••</button>
      </div>
      ${p.title ? `<div class="comm5-title">${esc(p.title)}</div>` : ''}
      <p class="comm5-body">${esc(p.body)}</p>
      ${p.imageData && (p.imageStatus === 'approved' || isAdmin || isMine) ? `<img class="comm5-photo" src="${esc(p.imageData)}" alt="صورة المنشور" loading="lazy" decoding="async">${p.imageStatus !== 'approved' ? '<span class="comm5-badge pend">📷 الصورة بانتظار اعتماد الإدارة</span>' : ''}` : ''}
      ${p.videoUrl && (p.status === 'approved' || isAdmin || isMine) ? videoHtml(p) : ''}
      ${p.pollOptions?.length ? pollHtml(p) : ''}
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
    if (tab === 'all') {
      if (category === 'questions') list = list.filter(p => p.type === 'question');
      else if (category === 'posts') list = list.filter(p => p.type !== 'question');
      else if (category === 'files') list = list.filter(p => p.imageData || p.videoUrl);
      else if (category === 'challenges') list = list.filter(p => p.category === 'challenge' || /تحدي|مسابقة/.test(p.title + p.body));
      else if (category === 'announcements') list = list.filter(p => p._col === 'announcements' || p.authorRole === 'admin');
    }
    if (search.trim()) {
      const q = search.trim();
      list = list.filter(p => (p.title + ' ' + p.body + ' ' + p.authorName).includes(q));
    }
    return [...list].sort((a, b) => (b.pinned - a.pinned) || (sort === 'top'
      ? (b.likes.length + Object.keys(b.reactions).length) - (a.likes.length + Object.keys(a.reactions).length) || ts(b.createdAt) - ts(a.createdAt)
      : ts(b.createdAt) - ts(a.createdAt)));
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
      const [publishedPosts,approvedPosts]=await Promise.all([fetchCol('communityPosts',[where('status','==','published')]),fetchCol('communityPosts',[where('status','==','approved')])]);posts=[...publishedPosts,...approvedPosts];
      if (!posts.length) { // منشورات قديمة بلا حقل status تُعامل كمعتمدة، والباقي يُخفى
        const all = await fetchCol('communityPosts');
        posts = all.filter(p => p.status === 'approved'); // norm يحوّل published إلى approved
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
    // 3) كل البيانات المستقلة بالتوازي حتى لا تنتظر الصفحة طلباً بعد طلب
    const mineP=user?fetchCol('communityPosts',[where('authorId','==',user.uid)]).catch(()=>[]):Promise.resolve([]);
    const savedP=user?fetchCol('communityPosts',[where('savedBy','array-contains',user.uid)]).catch(()=>[]):Promise.resolve([]);
    const peopleP=getDocs(query(collection(db,'publicProfiles'),limit(100))).then(s=>s.docs.map(d=>{const x=d.data();return{id:d.id,name:x.name||'عضو يلا نتعلم',role:x.role||'',subject:x.subject||'',photo:x.photoURL||x.photoUrl||'',followersCount:x.followersCount}})).catch(()=>[]);
    const followListsP=user?Promise.all([
      getDocs(query(collection(db,'socialFollows'),where('followerId','==',user.uid),limit(200))),
      getDocs(query(collection(db,'socialFollows'),where('followingId','==',user.uid),limit(200)))]).catch(()=>null):Promise.resolve(null);
    const followCountsP=user?getDocs(query(collection(db,'socialFollows'),limit(500))).then(s=>{const counts={};s.docs.forEach(d=>{const id=d.data().followingId;if(id)counts[id]=(counts[id]||0)+1});return counts}).catch(()=>null):Promise.resolve(null);
    const pendingP=isAdmin?fetchCol('communityPosts',[where('status','==','pending')]).catch(()=>{toast('⚠️ تعذّر تحميل المنشورات المعلّقة للإدارة');return[]}):Promise.resolve([]);
    const notifP=user?getDocs(query(collection(db,'notifications'),where('userId','==',user.uid),where('read','==',false),limit(50))).catch(()=>null):Promise.resolve(null);
    [mine,savedExtra,people]=await Promise.all([mineP,savedP,peopleP]);
    const seenP=new Set(people.map(x=>x.id));
    [...posts,...mine].forEach(p=>{if(p.authorId&&!seenP.has(p.authorId)){seenP.add(p.authorId);people.push({id:p.authorId,name:p.authorName,role:p.authorRole,subject:'',photo:p.authorPhoto})}});
    people.sort((a,b)=>(b.role==='admin')-(a.role==='admin')||(b.role==='teacher')-(a.role==='teacher'));
    const [followLists,bulkCounts,pendingRows,notifSnap]=await Promise.all([followListsP,followCountsP,pendingP,notifP]);
    if(followLists){const[f1,f2]=followLists;followingList=f1.docs.map(d=>{const x=d.data();return{id:x.followingId,name:x.followingName||'عضو',role:x.followingRole||'',photo:x.followingPhoto||''}}).filter(x=>x.id);followers=f2.docs.map(d=>{const x=d.data();return{id:x.followerId,name:x.followerName||'عضو',role:x.followerRole||'',photo:x.followerPhoto||''}}).filter(x=>x.id);following=new Set(followingList.map(x=>x.id))}
    people.forEach(x=>{followCounts[x.id]=Number.isFinite(Number(x.followersCount))&&x.followersCount!=null?Number(x.followersCount):(bulkCounts?(bulkCounts[x.id]||0):'—')});
    if(isAdmin)pending=pendingRows;
    const interactions = posts.reduce((n,p)=>n+p.likes.length+Object.keys(p.reactions).length+(+p.commentsCount||0),0);
    const setStat=(id,v)=>{const el=$(id); if(el) el.textContent=v;};
    setStat('#c5statMembers', people.length || '—'); setStat('#c5statPosts', posts.length); setStat('#c5statReact', interactions);
    const mem = $('#c5members');
    if (mem) mem.textContent = people.length
      ? `👥 ${people.length} عضو في المجتمع • ${posts.length} منشور معتمد`
      : '👥 مجتمع آمن بإشراف إدارة الأكاديمية';
    if(user&&notifSnap){const bell=$('#c5bell');if(bell&&notifSnap.size){bell.hidden=false;bell.textContent=notifSnap.size}}
    const st = $('#c5stories');
    if (st) st.innerHTML = (user ? `<button class="comm5-story" data-act="ask"><span class="ring">${avatar(myName, myPhoto)}<span class="plus">+</span></span>قصتك</button>` : '')
      + people.slice(0, 12).map(x => `<button class="comm5-story" data-act="followperson" data-uid="${esc(x.id)}" data-name="${esc(x.name)}" data-role="${esc(x.role||'')}"><span class="ring">${avatar(x.name, x.photo)}</span>${esc(x.name)}</button>`).join('');
    const sg = $('#c5suggest');
    const sugg = [...people].sort((a,b)=>(b.role==='admin')-(a.role==='admin')||(b.role==='teacher')-(a.role==='teacher')).filter(x => !user || x.id !== user.uid).slice(0, 6);
    if (sg) sg.innerHTML = sugg.length ? `<h3>إدارة وأساتذة مميزون <button data-act="tab" data-v="people" style="float:left;background:none;border:0;color:#ea580c;font:inherit;font-size:15px;font-weight:900;cursor:pointer">عرض الكل ‹</button></h3><div class="grid">`
      + sugg.map(x => `<div class="card">${avatar(x.name, x.photo)}<div style="flex:1;min-width:0"><div class="comm5-name">${esc(x.name)}</div><div class="comm5-meta">${esc(ROLE_AR[x.role] || x.role || 'عضو')}${x.subject ? ' • ' + esc(x.subject) : ''}</div>`
        + (user ? `<button class="comm5-act ${following.has(x.id) ? 'on' : ''}" data-act="followperson" data-uid="${esc(x.id)}" data-name="${esc(x.name)}" data-role="${esc(x.role||'')}" style="margin-top:8px">${following.has(x.id) ? '✓ بتتابعه' : 'متابعة'}</button>` : '<a class="comm5-btn ghost" href="#/login">سجّل دخولك</a>')
        + `</div></div>`).join('') + '</div>' : '';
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
      $('#c5photoprev').innerHTML = `<img class="comm5-photo" src="${photoData}" alt="معاينة الصورة" loading="lazy" decoding="async">
        <button type="button" class="comm5-act" id="c5photodel">🗑️ إزالة الصورة</button>
        <span class="comm5-note">${isAdmin ? '' : 'هتظهر للجميع بعد اعتماد الإدارة للمنشور والصورة.'}</span>`;
      $('#c5photodel').onclick = () => { photoData = ''; $('#c5photoprev').innerHTML = ''; $('#c5photo').value = ''; };
    } catch { toast('تعذّر تجهيز الصورة — جرّب صورة أخرى'); }
  }

  // ---------- النشر ----------
  async function publish(e) {
    e.preventDefault();
    const msg = $('#c5msg'), btn = $('#c5publish');
    const title = $('#c5title').value.trim(), body = ($('#c5body')?.value || '').trim(), subj = $('#c5subject')?.value || 'عام';
    const pollOptions = pollMode ? [1,2,3,4].map(i => $('#c5poll'+i)?.value.trim()).filter(Boolean) : [];
    const videoUrl = videoMode ? ($('#c5video')?.value.trim() || '') : '';
    const fail = t => { msg.className = 'comm5-err'; msg.textContent = t; };
    if (title.length < 3) return fail('اكتب عنواناً واضحاً (3 حروف على الأقل).');
    if (body.length < 2 && !photoData && !pollOptions.length && !videoUrl) return fail(ctype === 'question' ? 'اشرح سؤالك في متن السؤال.' : 'اكتب متن المنشور أو أضف صورة أو استطلاعاً أو فيديو.');
    if (pollMode && pollOptions.length < 2) return fail('اكتب خيارين على الأقل للاستطلاع.');
    if (videoMode && !/^https:\/\//i.test(videoUrl)) return fail('حط رابط فيديو صحيح يبدأ بـ https://');
    if (!isAdmin && (hasLink(title) || hasLink(body)))
      return fail('🚫 الروابط غير مسموحة في منشورات الأعضاء لحماية الطلاب. احذف الرابط وحاول تاني، أو تواصل مع الإدارة لو الرابط تعليمي مهم.');
    btn.disabled = true; btn.textContent = 'جارٍ النشر...';
    try {
      const res = await api('/community/post', {
        kind: ctype === 'question' ? 'question' : 'post',
        category: ctype === 'challenge' ? 'challenge' : '',
        title, body, subject: subj, audienceType: 'all',
        pollOptions, videoUrl, imageData: photoData || ''
      });
      const srv = res.post || {};
      const local = { id: srv.id, _col: 'communityPosts', title, body, subject: subj, type: ctype === 'question' ? 'question' : 'post', category: ctype === 'challenge' ? 'challenge' : '', pollOptions, pollVotes: {}, videoUrl, pinned: false,
        authorId: user.uid, authorName: myName, authorRole: profile?.role || '', authorPhoto: myPhoto || '',
        status: isAdmin ? 'approved' : 'pending', imageData: photoData || '', imageStatus: photoData ? (isAdmin ? 'approved' : 'pending') : '', likes: [], reactions: {}, savedBy: [], reports: [],
        acceptedCommentId: '', createdAt: new Date(), commentsCount: 0 };
      mine.unshift(local);
      if (isAdmin) posts.unshift(local);
      $('#c5title').value = ''; if ($('#c5body')) $('#c5body').value = ''; photoData = ''; pollMode = false; videoMode = false; renderComposer(); if ($('#c5photoprev')) $('#c5photoprev').innerHTML = '';
      msg.className = 'comm5-ok';
      msg.textContent = isAdmin ? '✅ تم النشر ويظهر الآن للجميع.'
        : '✅ أُرسل للمراجعة. هتشوفه دلوقتي في «محتواي» بحالة «بانتظار مراجعة الإدارة»، ويظهر للجميع بعد الاعتماد.';
      if (!isAdmin) tab = 'mine';
      renderFeed();
    } catch (err) {
      fail('تعذّر النشر حالياً (' + (err?.code || 'خطأ اتصال') + '). حاول تاني بعد لحظات، ولو استمرت المشكلة بلّغ الإدارة.');
    } finally {
      const b2 = $('#c5publish') || btn;
      b2.disabled = false;
      b2.textContent = 'نشر';
    }
  }

  // ---------- التعليقات ----------
  async function loadComments(p) {
    try {
      const s = await getDocs(query(collection(db, 'communityComments'), where('postId', '==', p.id), limit(200)));
      commentsCache[key(p)] = s.docs.map(d => ({ id: d.id, likes: [], ...d.data(),
        authorPhoto: d.data().authorPhoto || d.data().authorPhotoUrl || '' }))
        .filter(c => c.status === 'published' || c.status === 'approved' || isAdmin || (user && c.authorId === user.uid));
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
      const res = await api('/community/comment', { postId: p.id, body });
      const cid = res.comment?.id || ('c' + Date.now());
      (commentsCache[key(p)] ||= []).push({ id: cid, body, authorId: user.uid, authorName: myName,
        authorRole: profile?.role || '', authorPhoto: myPhoto || '', likes: [], createdAt: new Date(),
        status: isAdmin ? 'published' : 'pending' });
      if (!isAdmin) toast('✅ أُرسل تعليقك لمراجعة الإدارة ويظهر بعد الاعتماد');
      p.commentsCount = (p.commentsCount || 0) + 1;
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
      await api('/community/interact', { collection: p._col, postId: p.id, action: field === 'likes' ? 'like' : 'save' });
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

    if (act === 'chip') { subject = el.dataset.v; tab = 'all'; return renderFeed(); }
    if (act === 'cat') { category = el.dataset.v; tab = 'all'; return renderFeed(); }
    if (act === 'searchtoggle') {
      const bar = $('#c5searchbar'); bar.classList.toggle('open');
      if (bar.classList.contains('open')) $('#c5search').focus();
      return;
    }
    if (act === 'ask') {
      e.preventDefault();
      if (!user) return needLogin();
      ctype = 'question'; renderComposer();
      $('#c5expand').hidden = false;
      $('#c5form').scrollIntoView({ behavior: 'smooth', block: 'center' });
      $('#c5title').focus();
      return;
    }
    if (act === 'addphoto') { if (!user) return needLogin(); $('#c5expand').hidden = false; $('#c5photo').click(); return; }
    if (act === 'addpoll') {
      if (!user) return needLogin();
      const t = $('#c5title')?.value || '', b = $('#c5body')?.value || '';
      pollMode = !pollMode; renderComposer();
      if ($('#c5title')) { $('#c5title').value = t; $('#c5body').value = b; }
      return;
    }
    if (act === 'addvideo') {
      if (!user) return needLogin();
      const t = $('#c5title')?.value || '', b = $('#c5body')?.value || '';
      videoMode = !videoMode; renderComposer();
      if ($('#c5title')) { $('#c5title').value = t; $('#c5body').value = b; }
      return;
    }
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
      const was = following.has(targetId);
      was ? following.delete(targetId) : following.add(targetId);
      if (followCounts[targetId] !== undefined && followCounts[targetId] !== '—')
        followCounts[targetId] += was ? -1 : 1;
      followingList = was ? followingList.filter(x => x.id !== targetId)
        : [...followingList, { id: targetId, name: targetName, role: targetRole, photo: '' }];
      renderFeed();
      try {
        await api('/social/follow', { targetId, follow: !was, targetName, targetRole });
        toast(was ? 'ألغيت متابعة ' + targetName : '✅ بتتابع ' + targetName + ' دلوقتي');
      } catch (err) {
        was ? following.add(targetId) : following.delete(targetId);
        toast('تعذّرت المتابعة (' + (err?.code || 'خطأ اتصال') + ')');
        loadAll();
      }
      return;
    }
    if (!p) return;

    if (act === 'vote') {
      if (!user) return needLogin();
      const i = Number(el.dataset.v), prev = p.pollVotes?.[user.uid];
      p.pollVotes = { ...(p.pollVotes || {}) };
      if (prev === i) delete p.pollVotes[user.uid]; else p.pollVotes[user.uid] = i;
      renderFeed();
      try {
        await api('/community/interact', { collection: p._col, postId: p.id, action: 'vote', value: i });
      } catch (err) { toast('تعذّر حفظ صوتك (' + (err?.code || 'خطأ اتصال') + ')'); loadAll(); }
      return;
    }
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
        await api('/community/interact', { collection: p._col, postId: p.id, action: 'react', value: r });
      } catch (err) { toast('تعذّر حفظ التفاعل (' + (err?.code || 'خطأ اتصال') + ')'); loadAll(); }
      return;
    }
    if (act === 'save') return toggleArray(p, 'savedBy', uid, '🔖 اتحفظ في «المحفوظة»', 'اتشال من المحفوظة');
    if (act === 'follow') {
      if (!p.authorId || p.authorId === uid) return;
      const was = following.has(p.authorId);
      was ? following.delete(p.authorId) : following.add(p.authorId);
      renderFeed();
      try {
        await api('/social/follow', { targetId: p.authorId, follow: !was, targetName: p.authorName, targetRole: p.authorRole || '' });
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
        await api('/community/interact', { collection: p._col, postId: p.id, action: 'report' });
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
        await api('/community/moderate', { action: act, targetType: 'post', targetId: p.id });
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
        if (p._col === 'communityPosts') {
          if (isAdmin) await api('/community/moderate', { action: 'remove', targetType: 'post', targetId: p.id });
          else await api('/community/delete', { targetType: 'post', targetId: p.id });
        } else await api('/community/interact', { collection: p._col, postId: p.id, action: 'delete-post' });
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
        await api('/community/interact', { collection: p._col, postId: p.id, action: 'comment-like', commentId: c.id });
      } catch { toast('تعذّر حفظ إعجاب التعليق'); loadComments(p).then(renderFeed); }
      return;
    }
    if (act === 'accept') {
      if (p.type !== 'question' || (!isAdmin && p.authorId !== uid)) return;
      const next = p.acceptedCommentId === c.id ? '' : c.id;
      const prev = p.acceptedCommentId;
      p.acceptedCommentId = next; renderFeed();
      try {
        await api('/community/interact', { collection: p._col, postId: p.id, action: 'accept', commentId: next });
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
        await api('/community/interact', { collection: p._col, postId: p.id, action: 'comment-delete', commentId: c.id });
        commentsCache[key(p)] = list.filter(x => x.id !== c.id);
        if (p.acceptedCommentId === c.id) p.acceptedCommentId = '';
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
