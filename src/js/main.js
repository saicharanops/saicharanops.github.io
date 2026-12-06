(function () {
  "use strict";

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var menu = document.getElementById("nav-menu");

  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.classList.toggle("is-open", open);
  }

  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        toggle.focus();
      }
    });
    window.matchMedia("(min-width: 760px)").addEventListener("change", function (mq) {
      if (mq.matches) setMenu(false);
    });
  }

  /* ---------- Contact methods from site.config.js ---------- */
  var cfg = (window.SITE_CONFIG && window.SITE_CONFIG.contact) || {};
  var list = document.getElementById("contact-methods");
  var fallback = document.getElementById("contact-fallback");

  function clean(v) { return typeof v === "string" ? v.trim() : ""; }
  function safeUrl(v) { return /^https:\/\//i.test(v) ? v : ""; }

  var methods = [];
  var email = clean(cfg.email);
  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    methods.push({ label: "Email", value: email, href: "mailto:" + email });
  }
  var linkedin = safeUrl(clean(cfg.linkedin));
  if (linkedin) methods.push({ label: "LinkedIn", value: linkedin.replace(/^https:\/\/(www\.)?/i, ""), href: linkedin, ext: true });
  var github = safeUrl(clean(cfg.github));
  if (github) methods.push({ label: "GitHub", value: github.replace(/^https:\/\/(www\.)?/i, ""), href: github, ext: true });

  if (list) {
    methods.forEach(function (m) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.className = "contact-link";
      a.href = m.href;
      if (m.ext) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
      var k = document.createElement("span");
      k.className = "contact-link__label";
      k.textContent = m.label;
      var v = document.createElement("span");
      v.className = "contact-link__value";
      v.textContent = m.value;
      a.appendChild(k);
      a.appendChild(v);
      li.appendChild(a);
      list.appendChild(li);
    });
    list.hidden = methods.length === 0;
  }
  if (fallback) fallback.hidden = methods.length > 0;

  /* ---------- Copy inquiry template ---------- */
  var copyBtn = document.getElementById("copy-template");
  var tpl = document.getElementById("inquiry-template");
  var status = document.getElementById("copy-status");
  if (copyBtn && tpl) {
    copyBtn.addEventListener("click", function () {
      var text = tpl.textContent.replace(/^\s+|\s+$/g, "");
      function done(ok) {
        status.textContent = ok ? "Template copied to your clipboard." : "Copy failed — select the text and copy it manually.";
      }
      function legacyCopy() {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
        document.body.removeChild(ta);
        copyBtn.focus();
        done(ok);
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, legacyCopy);
      } else {
        legacyCopy();
      }
    });
  }

  /* ---------- Footer year ---------- */
  var y = document.getElementById("year");
  if (y) y.textContent = String(new Date().getFullYear());
})();
