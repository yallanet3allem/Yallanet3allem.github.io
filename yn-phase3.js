// أكاديمية يلا نتعلم — مرحلة 3: تنبيهات داخل الصفحة، إتاحة، تحليلات بموافقة، رصد أخطاء بلا بيانات شخصية
// نسخة 20270101-phase3
(function () {
  "use strict";
  var VERSION = "20270101-phase3";
  var WORKER = "https://yalla-netaalam-api.yalla-net3allem-app.workers.dev";

  /* ---------- 17a: Toast عربي داخل الصفحة بدل alert ---------- */
  function ynToast(message) {
    var text = String(message == null ? "" : message);
    var old = document.getElementById("yn-toast");
    if (old) old.remove();
    var box = document.createElement("div");
    box.id = "yn-toast";
    box.setAttribute("role", "status");
    box.setAttribute("aria-live", "polite");
    box.style.cssText = "position:fixed;inset-inline:16px;bottom:96px;z-index:9999;max-width:560px;margin:auto;background:#172554;color:#fff;border:2px solid #f59e0b;border-radius:18px;padding:16px 48px 16px 18px;font-weight:700;line-height:1.8;box-shadow:0 18px 44px rgba(0,0,0,.35)";
    var span = document.createElement("span");
    span.textContent = text; // textContent يحفظ كود الخطأ ظاهراً كما هو دون حقن HTML
    var close = document.createElement("button");
    close.type = "button";
    close.textContent = "×";
    close.setAttribute("aria-label", "إغلاق التنبيه");
    close.style.cssText = "position:absolute;top:8px;inset-inline-end:10px;background:transparent;border:0;color:#fff;font-size:26px;line-height:1;cursor:pointer;padding:6px 10px";
    close.addEventListener("click", function () { box.remove(); });
    box.append(span, close);
    document.body.appendChild(box);
    setTimeout(function () { if (box.isConnected) box.remove(); }, 7000);
    return undefined;
  }
  window.ynToast = ynToast;
  window.alert = ynToast; // شبكة أمان لأي استدعاء قديم لم يُستبدل نصياً

  /* ---------- 17b: تحليلات GA4 / Meta Pixel — لا تُحمّل إلا بمعرّف صحيح وموافقة ---------- */
  var gaId = "", pixelId = "", analyticsReady = false, pendingEvents = [];
  function validGa(v) { return /^G-[A-Z0-9]{6,20}$/i.test(String(v || "").trim()); }
  function validPixel(v) { return /^\d{10,20}$/.test(String(v || "").trim()); }
  function consent() { try { return localStorage.getItem("yn-analytics-consent"); } catch (e) { return null; } }
  function loadAnalytics() {
    if (analyticsReady || (!gaId && !pixelId)) return;
    analyticsReady = true;
    if (gaId) {
      var s = document.createElement("script");
      s.async = true;
      s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(gaId);
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      window.gtag("config", gaId, { anonymize_ip: true, send_page_view: false });
    }
    if (pixelId) {
      !function (f, b, e, v, n, t, s) {
        if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
        t = b.createElement(e); t.async = true; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
      }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
      window.fbq("init", pixelId);
    }
    pendingEvents.splice(0).forEach(function (ev) { sendEvent(ev[0], ev[1]); });
    sendEvent("page_view", {});
  }
  function sendEvent(name, params) {
    var clean = { page_path: location.pathname + (location.hash || "#/").split("?")[0] };
    if (params && params.method) clean.method = String(params.method).slice(0, 30);
    if (window.gtag) window.gtag("event", name, clean);
    if (window.fbq) {
      var map = { page_view: "PageView", register: "CompleteRegistration", trial_request: "Lead" };
      if (map[name]) window.fbq("track", map[name]);
      else window.fbq("trackCustom", name);
    }
  }
  window.ynTrack = function (name, params) {
    if (!gaId && !pixelId) return;
    if (!analyticsReady) { if (pendingEvents.length < 20) pendingEvents.push([name, params || {}]); return; }
    sendEvent(name, params || {});
  };
  window.ynInitAnalytics = function (settings) {
    var g = String((settings && (settings.ga4Id || settings.googleAnalyticsId)) || "").trim();
    var p = String((settings && (settings.metaPixelId || settings.facebookPixelId)) || "").trim();
    gaId = validGa(g) ? g.toUpperCase() : "";
    pixelId = validPixel(p) ? p : "";
    if (!gaId && !pixelId) return;
    if (navigator.doNotTrack === "1") return;
    var c = consent();
    if (c === "yes") { loadAnalytics(); return; }
    if (c === "no") return;
    if (document.getElementById("yn-consent")) return;
    var bar = document.createElement("div");
    bar.id = "yn-consent";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "موافقة على ملفات قياس الزيارات");
    bar.style.cssText = "position:fixed;inset-inline:12px;bottom:12px;z-index:9998;max-width:640px;margin:auto;background:#fff;color:#172554;border:2px solid #c2410c;border-radius:18px;padding:14px 16px;line-height:1.8;box-shadow:0 16px 40px rgba(0,0,0,.28)";
    bar.innerHTML = "<b>قياس الزيارات</b><p style='margin:4px 0'>نستخدم أدوات قياس زيارات لتحسين الموقع، دون إرسال اسمك أو رقمك أو بريدك. يمكنك القبول أو الرفض، والموقع يعمل في الحالتين. <a href='#/privacy'>سياسة الخصوصية</a></p>";
    var yes = document.createElement("button");
    yes.type = "button"; yes.textContent = "أوافق";
    yes.style.cssText = "background:#c2410c;color:#fff;border:0;border-radius:999px;padding:10px 24px;font-weight:800;cursor:pointer;margin-inline-end:8px";
    var no = document.createElement("button");
    no.type = "button"; no.textContent = "أرفض";
    no.style.cssText = "background:#fff;color:#172554;border:2px solid #c2410c;border-radius:999px;padding:9px 24px;font-weight:800;cursor:pointer";
    yes.addEventListener("click", function () { try { localStorage.setItem("yn-analytics-consent", "yes"); } catch (e) {} bar.remove(); loadAnalytics(); });
    no.addEventListener("click", function () { try { localStorage.setItem("yn-analytics-consent", "no"); } catch (e) {} bar.remove(); });
    bar.append(yes, no);
    document.body.appendChild(bar);
  };
  addEventListener("hashchange", function () { window.ynTrack("page_view", {}); });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (href.indexOf("wa.me/") > -1) window.ynTrack("whatsapp_click", {});
    else if (href.indexOf("#/register") > -1) window.ynTrack("register_click", {});
    else if (href.indexOf("#/trial") > -1) window.ynTrack("trial_click", {});
  }, true);

  /* ---------- 17c: رصد أخطاء الواجهة بلا بيانات شخصية ---------- */
  var sent = 0, seen = {};
  function sanitize(v, max) {
    return String(v == null ? "" : v)
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email]")
      .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [token]")
      .replace(/([?&](?:token|code|ref|key|password|phone|email)=)[^&\s]+/gi, "$1[hidden]")
      .replace(/\+?\d[\d\s-]{7,}\d/g, "[phone]")
      .replace(/[A-Za-z0-9_-]{40,}/g, "[long-token]")
      .slice(0, max || 500);
  }
  function reportError(kind, message, source, line, col) {
    try {
      if (sent >= 5) return;
      var msg = sanitize(message, 500);
      if (!msg || /ResizeObserver loop/i.test(msg)) return;
      var src = sanitize(String(source || "").split("?")[0].split("/").slice(-2).join("/"), 200);
      var route = (location.hash || "#/").split("?")[0].slice(0, 100);
      var key = kind + "|" + msg + "|" + src + "|" + (line || 0);
      var now = Date.now();
      if (seen[key] && now - seen[key] < 60000) return;
      seen[key] = now; sent += 1;
      fetch(WORKER + "/public/client-error", {
        method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: kind, message: msg, source: src, line: line || 0, col: col || 0, route: route, version: VERSION })
      }).catch(function () {});
    } catch (e) { /* الرصد لا يعطّل الموقع أبداً */ }
  }
  window.ynReportError = reportError;
  addEventListener("error", function (e) { reportError("error", e.message || (e.error && e.error.message), e.filename, e.lineno, e.colno); });
  addEventListener("unhandledrejection", function (e) {
    var r = e.reason;
    reportError("unhandledrejection", (r && (r.message || r.code)) || String(r || "unhandled rejection"), "", 0, 0);
  });

  /* ---------- 14/16: إصلاحات إتاحة وأداء للمحتوى الديناميكي ---------- */
  var ICON_LABELS = { "×": "إغلاق", "✕": "إغلاق", "☰": "فتح القائمة", "＋": "إضافة", "+": "إضافة", "☆": "المفضلة", "★": "المفضلة", "❤️": "إعجاب", "👍": "إعجاب", "💬": "تعليق", "🔔": "الإشعارات", "🔍": "بحث", "▶": "تشغيل", "⬇": "تنزيل", "🗑️": "حذف", "✏️": "تعديل", "←": "رجوع", "→": "التالي" };
  function fix(root) {
    (root || document).querySelectorAll("img").forEach(function (img) {
      if (!img.hasAttribute("alt")) img.setAttribute("alt", img.title || "صورة في أكاديمية يلا نتعلم");
      if (!img.hasAttribute("decoding")) img.setAttribute("decoding", "async");
      var src = img.getAttribute("src") || "";
      if (!img.hasAttribute("loading")) img.setAttribute("loading", /design8-hero|logo\.png/.test(src) ? "eager" : "lazy");
      if (/design8-hero/.test(src) && !img.hasAttribute("fetchpriority")) img.setAttribute("fetchpriority", "high");
    });
    (root || document).querySelectorAll("button, a").forEach(function (el) {
      if (el.getAttribute("aria-label")) return;
      var text = (el.textContent || "").trim();
      if (text && text.length <= 3 && ICON_LABELS[text]) el.setAttribute("aria-label", ICON_LABELS[text]);
      else if (!text && el.title) el.setAttribute("aria-label", el.title);
    });
    (root || document).querySelectorAll("input, select, textarea").forEach(function (el) {
      if (el.getAttribute("aria-label") || el.type === "hidden") return;
      var label = el.closest("label");
      var text = (el.placeholder || (label && label.textContent) || el.title || "").trim().slice(0, 80);
      if (text) el.setAttribute("aria-label", text);
    });
    (root || document).querySelectorAll("[onclick]").forEach(function (el) {
      if (/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return;
      if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
      if (!el.hasAttribute("role")) el.setAttribute("role", "button");
    });
  }
  document.addEventListener("keydown", function (e) {
    var el = e.target;
    if ((e.key === "Enter" || e.key === " ") && el && el.getAttribute && el.getAttribute("role") === "button" && !/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
      e.preventDefault(); el.click();
    }
  });
  var timer = null, fixing = false, observer = null;
  function scheduleFix() {
    if (fixing) return;
    clearTimeout(timer);
    timer = setTimeout(function () {
      fixing = true;
      if (observer) observer.disconnect();
      try { fix(document); } catch (e) {}
      fixing = false;
      if (observer) observer.observe(document.documentElement, { childList: true, subtree: true });
    }, 300);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scheduleFix);
  else scheduleFix();
  observer = new MutationObserver(scheduleFix);
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
