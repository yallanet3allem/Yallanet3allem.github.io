// نسخة 20270101-phase3
(function(){
"use strict";
var WA="https://wa.me/201020423446";
function el(tag,attrs,html){var e=document.createElement(tag);for(var k in attrs)e.setAttribute(k,attrs[k]);if(html)e.innerHTML=html;return e}
function buildChrome(){
 if(document.getElementById("yn-header"))return;
 var header=el("header",{id:"yn-header","aria-label":"التنقل الرئيسي"});
 header.innerHTML='<a class="yn-brand" href="/"><img src="/assets/logo.png" alt="شعار أكاديمية يلا نتعلم" loading="eager" decoding="async" width="256" height="335"><span>أكاديمية يلا نتعلم</span></a>'+
 '<button id="yn-menu-btn" type="button" aria-label="فتح القائمة" aria-expanded="false">☰</button>'+
 '<nav id="yn-nav" aria-label="روابط الموقع">'+
 '<a href="/">الرئيسية</a><a href="/services">الخدمات</a><a href="/pricing">الباقات والأسعار</a>'+
 '<a href="/login">تسجيل الدخول</a><a class="yn-cta" href="/register">إنشاء حساب</a>'+
 '<a href="'+WA+'" target="_blank" rel="noopener">تواصل واتساب</a></nav>';
 var footer=el("footer",{id:"yn-footer"});
 footer.innerHTML='<span>أكاديمية يلا نتعلم — للتواصل:</span><a href="'+WA+'" target="_blank" rel="noopener">واتساب ‎+201020423446</a><a href="tel:+201020423446">اتصال ‎+201020423446</a>';
 var wa=el("a",{id:"yn-wa-float",href:WA,target:"_blank",rel:"noopener","aria-label":"تواصل مع أكاديمية يلا نتعلم على واتساب"},"💬 واتساب");
 var toast=el("div",{id:"yn-toast",role:"status","aria-live":"polite"});
 var nf=el("section",{id:"yn-notfound","aria-label":"صفحة غير موجودة"});
 nf.innerHTML='<div class="yn-box"><h1>الصفحة غير موجودة</h1><p>يبدو أن الرابط الذي فتحته غير صحيح أو أن الصفحة نُقلت. يمكنك العودة إلى الرئيسية، أو تسجيل الدخول، أو التواصل مع إدارة الأكاديمية على واتساب وسنساعدك فوراً.</p><div class="yn-actions"><a class="yn-gold" href="/">الصفحة الرئيسية</a><a href="/login">تسجيل الدخول</a><a href="'+WA+'" target="_blank" rel="noopener">واتساب الأكاديمية</a></div></div>';
 var waHead=el("a",{id:"yn-wa-head",href:WA,target:"_blank",rel:"noopener","aria-label":"تواصل واتساب"},"💬");
 header.appendChild(waHead);
 var slots=el("nav",{id:"yn-slots","aria-label":"خانات الوصول السريعة"});
 var SLOT=[["/home","🏠","الرئيسية"],["/learning","📖","تعليمي"],["/community","👥","المجتمع"],["/payment","👛","الدفع"],["/profile","👤","حسابي"]];
 slots.innerHTML=SLOT.map(function(x){return '<a href="'+x[0]+'" data-path="'+x[0]+'"><span class="yn-ic">'+x[1]+'</span>'+x[2]+'</a>'}).join("")+
 '<a class="yn-wa" href="'+WA+'" target="_blank" rel="noopener"><span class="yn-ic">💬</span>واتساب</a>'+
 '<a href="tel:+201020423446"><span class="yn-ic">📞</span>اتصال</a>';
 document.body.appendChild(header);document.body.appendChild(slots);document.body.appendChild(toast);document.body.appendChild(nf);
 var btn=document.getElementById("yn-menu-btn"),nav=document.getElementById("yn-nav");
 btn.addEventListener("click",function(){var open=nav.classList.toggle("yn-open");btn.setAttribute("aria-expanded",open?"true":"false");btn.setAttribute("aria-label",open?"إغلاق القائمة":"فتح القائمة")});
 nav.addEventListener("click",function(){nav.classList.remove("yn-open");btn.setAttribute("aria-expanded","false")});
}
var toastTimer=null;
function showToast(msg){var t=document.getElementById("yn-toast");if(!t)return;t.textContent=msg;t.classList.add("yn-show");clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.classList.remove("yn-show")},9000)}
/* Forgot password feedback (original button keeps working; we only add a message) */
document.addEventListener("click",function(e){
 var node=e.target;
 for(var i=0;i<5&&node;i++){if(node.textContent&&/نسيت كلمة السر|نسيت كلمة المرور|Forgot password/i.test(node.textContent)&&node.textContent.trim().length<60){
   var inputs=document.querySelectorAll('input[type="email"],input[autocomplete="email"],input[inputmode="email"]');
   var email="";inputs.forEach(function(inp){if(inp.value&&inp.value.trim())email=inp.value.trim()});
   if(!email){var all=document.querySelectorAll("input");all.forEach(function(inp){if(!email&&/@/.test(inp.value||""))email=inp.value.trim()})}
   if(email&&/@.+\./.test(email)){showToast("تم استلام طلبك. إذا كان البريد "+email+" مسجلاً لدينا، ستصلك رسالة إعادة تعيين كلمة السر خلال دقائق. تحقق أيضاً من مجلد الرسائل غير المرغوبة، وإن لم تصلك تواصل معنا على واتساب ‎+201020423446.")}
   else{showToast("اكتب بريدك الإلكتروني المسجل أولاً في خانة البريد، ثم اضغط «نسيت كلمة السر» مرة أخرى.")}
   return;}
  node=node.parentElement;}
},true);
/* Tag wide containers + service cards */
var SERVICE_WORDS=["الحصص","الواجبات","الامتحانات","النتائج والدرجات","شات آمن","المجتمع","المسابقات","الخدمات","عرض الكل"];
function tag(){
 try{
  document.querySelectorAll("#root div").forEach(function(d){
   var s=getComputedStyle(d);
   if(s.maxWidth==="720px")d.classList.add("yn-wide");
  });
  var leaves=[].slice.call(document.querySelectorAll("#root div,#root span")).filter(function(e){return e.children.length===0&&SERVICE_WORDS.indexOf(e.textContent.trim())>-1});
  leaves.forEach(function(leaf){
   var node=leaf;
   for(var i=0;i<6&&node&&node.id!=="root";i++){
     var r=node.getBoundingClientRect(),s=getComputedStyle(node);
     if(r.width>=130&&r.height>=70&&parseFloat(s.borderRadius)>=12){node.classList.add("yn-service-card");break}
     node=node.parentElement;
   }
  });
  /* Arabic not-found instead of Expo black screen */
  var txt=document.body?document.body.innerText:"";
  var nf=document.getElementById("yn-notfound");
  if(nf&&/Unmatched Route|Page could not be found|couldn't be found|This screen doesn't exist/i.test(txt)){nf.classList.add("yn-show")}
  else if(nf){nf.classList.remove("yn-show")}
 }catch(err){}
}

/* Splash failsafe: never let the loading splash cover the page buttons.
   The app splash ("جارٍ تحميل حسابك") can linger several seconds on first
   load / slow auth; after 1.6s fade it out and stop it intercepting clicks. */
function dismissSplash(){
 try{
  var leaves=[].slice.call(document.querySelectorAll("#root div,#root span")).filter(function(e){
    return e.children.length===0&&/تحميل حسابك/.test(e.textContent||"")});
  leaves.forEach(function(leaf){
    var node=leaf;
    for(var i=0;i<12&&node&&node.id!=="root";i++){
      var r=node.getBoundingClientRect();
      if(r.width>=Math.min(innerWidth,300)&&r.height>=innerHeight*0.6){
        node.style.transition="opacity .45s ease";
        node.style.opacity="0";
        node.style.pointerEvents="none";
        (function(n){setTimeout(function(){n.style.display="none"},500)})(node);
        return;
      }
      node=node.parentElement;
    }
    leaf.style.display="none";
  });
 }catch(err){}
}
setTimeout(dismissSplash,1600);
setTimeout(dismissSplash,3500);
var KNOWN=["/","/home","/learning","/community","/payment","/profile","/login","/register","/pricing","/services","/complete-profile","/chat","/notifications","/exams","/competitions","/attendance","/packages","/admin","/admin-dashboard","/lessons","/schedule","/assignments","/results","/subscriptions","/support","/settings","/announcements","/leaderboard","/users","/trust"];
function routeState(){
 var path=location.pathname.replace(/\/+$/,"")||"/";
 document.body.classList.toggle("yn-no-slots",path==="/"||path==="/login"||path==="/register");
 document.body.classList.toggle("yn-community",path==="/community");
 var unknown=KNOWN.indexOf(path)===-1&&path.indexOf("/chat/")!==0&&path.indexOf("/section/")!==0;
 document.body.classList.toggle("yn-unknown",unknown);
 document.querySelectorAll("#yn-slots a[data-path]").forEach(function(a){a.classList.toggle("yn-active",a.getAttribute("data-path")===path)});
 var nf=document.getElementById("yn-notfound");
 if(nf&&unknown){nf.classList.add("yn-show")}
}
var lastPath=location.pathname;
function init(){buildChrome();routeState();tag();setInterval(function(){tag();routeState()},900);
 setInterval(function(){if(location.pathname!==lastPath){lastPath=location.pathname;
   var nav=document.getElementById("yn-nav"),btn=document.getElementById("yn-menu-btn");
   if(nav)nav.classList.remove("yn-open");
   if(btn){btn.setAttribute("aria-expanded","false");btn.setAttribute("aria-label","فتح القائمة")}}},400);
 if("serviceWorker" in navigator){navigator.serviceWorker.register("/sw.js").catch(function(){})}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
