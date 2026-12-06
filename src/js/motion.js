/*
 * Motion layer: scroll reveals, count-up stats, animated chart, data packets on
 * diagrams, Jenkins pipeline walkthrough, lifecycle highlight, scrollspy.
 *
 * Everything here is progressive enhancement. With JavaScript off, or when the
 * visitor prefers reduced motion, the page renders fully and statically.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var hasIO = "IntersectionObserver" in window;
  var SVGNS = "http://www.w3.org/2000/svg";

  /* ---------- Always-on (not motion): header state + scrollspy ---------- */
  var header = document.querySelector(".site-header");
  function onScroll() { if (header) header.classList.toggle("is-scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (hasIO) {
    var links = {};
    document.querySelectorAll('.nav-menu a[href^="#"]').forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var a = links[e.target.id];
        if (!a) return;
        if (e.isIntersecting) {
          Object.keys(links).forEach(function (k) { links[k].classList.remove("is-current"); links[k].removeAttribute("aria-current"); });
          a.classList.add("is-current");
          a.setAttribute("aria-current", "location");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
  }

  if (reduce.matches || !hasIO) {
    /* Freeze the illustration's built-in SVG animations (stage highlight). */
    document.querySelectorAll(".flowart__svg").forEach(function (s) { if (s.pauseAnimations) { s.pauseAnimations(); if (s.setCurrentTime) s.setCurrentTime(0.5); } });
    return;
  }
  root.classList.add("motion-ok");

  /* Helper: run callbacks while an element is on screen. */
  function whileVisible(el, onEnter, onLeave, opts) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { (e.isIntersecting ? onEnter : onLeave || function () {})(e.target); });
    }, opts || { threshold: 0.25 });
    io.observe(el);
    return io;
  }
  function once(el, fn, opts) {
    var io = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (e) { if (e.isIntersecting) { obs.unobserve(e.target); fn(e.target); } });
    }, opts || { threshold: 0.2 });
    io.observe(el);
  }

  /* ---------- Scroll reveal ---------- */
  var revealSel = [
    ".section-head", ".lifecycle__head", ".lifecycle__list > li", ".case", ".case-mini__head",
    ".steps > li", ".more h3", ".more__grid > li", ".freelance__head", ".fl-grid > li", ".service", ".about__text", ".about__tools",
    ".contact__intro", ".contact__template", ".stat", ".env"
  ].join(",");
  document.querySelectorAll(revealSel).forEach(function (el) {
    el.classList.add("reveal");
    // Stagger siblings that share a parent grid
    var sibs = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.matches(revealSel); });
    var i = sibs.indexOf(el);
    if (sibs.length > 1 && i > 0) el.style.transitionDelay = Math.min(i * 90, 450) + "ms";
    once(el, function (t) { t.classList.add("is-visible"); }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  });

  /* ---------- Count-up stats ---------- */
  document.querySelectorAll(".stat__value .mono").forEach(function (el) {
    var finalText = el.textContent.trim();
    var m = finalText.match(/^(\D*)([\d.]+)(\D*)$/);
    if (!m) return;
    var target = parseFloat(m[2]);
    var dec = (m[2].split(".")[1] || "").length;
    // Keep the real value for assistive tech; animate a decorative copy.
    var sr = document.createElement("span");
    sr.className = "visually-hidden";
    sr.textContent = finalText;
    el.parentNode.insertBefore(sr, el);
    el.setAttribute("aria-hidden", "true");
    el.textContent = m[1] + (0).toFixed(dec) + m[3];
    once(el, function () {
      var start = null, dur = 1400;
      function tick(ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = m[1] + (target * eased).toFixed(dec) + m[3];
        if (p < 1) requestAnimationFrame(tick); else el.textContent = finalText;
      }
      requestAnimationFrame(tick);
    }, { threshold: 0.6 });
  });

  /* ---------- Cost chart grows in ---------- */
  document.querySelectorAll(".chart-card").forEach(function (card) {
    card.classList.add("chart-anim");
    once(card, function (c) { c.classList.add("is-visible"); }, { threshold: 0.4 });
  });

  /* ---------- Data packets travelling along diagram arrows ---------- */
  function addPackets(svg) {
    var layer = document.createElementNS(SVGNS, "g");
    layer.setAttribute("class", "pkt-layer");
    layer.setAttribute("aria-hidden", "true");
    svg.querySelectorAll("path.d-arrow").forEach(function (path, i) {
      var d = path.getAttribute("d");
      var kind = path.classList.contains("d-arrow--inv") ? "inv" : path.classList.contains("d-arrow--mon") ? "mon" : "main";
      var len = 120;
      try { len = path.getTotalLength() || 120; } catch (e) { /* hidden SVG in some browsers */ }
      var speed = kind === "inv" ? 45 : kind === "mon" ? 70 : 90; // px per second
      var dur = Math.max(len / speed, 0.6) + 0.8;                  // + pause at end
      var c = document.createElementNS(SVGNS, "circle");
      c.setAttribute("r", kind === "main" ? "4.5" : "3.5");
      c.setAttribute("class", "pkt pkt--" + kind);
      c.setAttribute("cx", "0");
      c.setAttribute("cy", "0");
      var am = document.createElementNS(SVGNS, "animateMotion");
      am.setAttribute("path", d);
      am.setAttribute("dur", dur.toFixed(2) + "s");
      am.setAttribute("repeatCount", "indefinite");
      am.setAttribute("keyPoints", "0;1;1");
      am.setAttribute("keyTimes", "0;" + (1 - 0.8 / dur).toFixed(3) + ";1");
      am.setAttribute("calcMode", "linear");
      am.setAttribute("begin", ((i % 4) * 0.35).toFixed(2) + "s");
      c.appendChild(am);
      // Hide the dot until its first run begins and during the end pause
      var op = document.createElementNS(SVGNS, "animate");
      op.setAttribute("attributeName", "opacity");
      op.setAttribute("values", "0;1;1;0;0");
      op.setAttribute("keyTimes", "0;0.05;" + (1 - 0.8 / dur - 0.03).toFixed(3) + ";" + (1 - 0.8 / dur).toFixed(3) + ";1");
      op.setAttribute("dur", dur.toFixed(2) + "s");
      op.setAttribute("repeatCount", "indefinite");
      op.setAttribute("begin", ((i % 4) * 0.35).toFixed(2) + "s");
      c.setAttribute("opacity", "0");
      c.appendChild(op);
      layer.appendChild(c);
    });
    svg.appendChild(layer);
  }
  document.querySelectorAll(".diagram").forEach(function (fig) {
    var svgs = fig.querySelectorAll(".diagram__svg");
    svgs.forEach(function (s) { addPackets(s); if (s.pauseAnimations) s.pauseAnimations(); });
    whileVisible(fig, function () {
      fig.classList.add("is-live");
      svgs.forEach(function (s) { if (s.unpauseAnimations) s.unpauseAnimations(); });
    }, function () {
      fig.classList.remove("is-live");
      svgs.forEach(function (s) { if (s.pauseAnimations) s.pauseAnimations(); });
    }, { threshold: 0.15 });
  });

  /* ---------- Frames-to-dashboard illustration ---------- */
  document.querySelectorAll(".flowart").forEach(function (fig) {
    var svgs = fig.querySelectorAll("svg");
    svgs.forEach(function (s) { if (s.pauseAnimations) s.pauseAnimations(); });
    whileVisible(fig, function () {
      fig.classList.add("is-live");
      svgs.forEach(function (s) { if (s.unpauseAnimations) s.unpauseAnimations(); });
    }, function () {
      fig.classList.remove("is-live");
      svgs.forEach(function (s) { if (s.pauseAnimations) s.pauseAnimations(); });
    }, { threshold: 0.15 });
  });

  /* ---------- Jenkins pipeline walkthrough ---------- */
  var ci = document.querySelector("#case-cicd .diagram");
  var statusText = document.querySelector("#case-cicd .pipeline-status__text");
  if (ci && statusText) {
    var stageNames = [
      "Change pushed to source control → Jenkins triggered",
      "Running: Lint",
      "Running: Tests",
      "Running: SonarQube analysis",
      "Building and tagging Docker image",
      "Pushing image to Amazon ECR",
      "Deploying to Dev · Amazon ECS",
      "Promoting to UAT · Amazon ECS",
      "Promoting to Production · Amazon EKS"
    ];
    var LAST = stageNames.length;          // step === LAST means release complete
    var svgs = ci.querySelectorAll(".diagram__svg");
    var step = -1, timer = null;
    function paint() {
      svgs.forEach(function (svg) {
        svg.querySelectorAll("[data-stage]").forEach(function (n) {
          var i = parseInt(n.getAttribute("data-stage"), 10);
          n.classList.toggle("is-running", i === step);
          n.classList.toggle("is-done", i < step);
        });
        // Developers see results once the three checks have reported
        svg.querySelectorAll('[data-role="report"]').forEach(function (n) { n.classList.toggle("is-report", step >= 4); });
      });
      ci.classList.toggle("is-complete", step >= LAST);
      if (step < 0) statusText.textContent = "Waiting for a push…";
      else if (step < LAST) statusText.textContent = stageNames[step];
      else statusText.textContent = "Released to Production on EKS · same ECR image that passed Dev and UAT";
    }
    function advance() {
      step = step >= LAST + 1 ? -1 : step + 1;
      paint();
    }
    paint();
    whileVisible(ci, function () { if (!timer) timer = setInterval(advance, 1200); },
      function () { clearInterval(timer); timer = null; }, { threshold: 0.2 });
  }

  /* ---------- Lifecycle strip: cycle through stages ---------- */
  var lc = document.querySelector(".lifecycle__list");
  if (lc) {
    var items = lc.querySelectorAll("li");
    var k = -1, lcTimer = null, paused = false;
    function lcStep() {
      if (paused) return;
      k = (k + 1) % items.length;
      items.forEach(function (li, i) { li.classList.toggle("is-active", i === k); li.classList.toggle("is-past", i < k); });
    }
    lc.addEventListener("mouseenter", function () { paused = true; });
    lc.addEventListener("mouseleave", function () { paused = false; });
    lc.addEventListener("focusin", function () { paused = true; });
    lc.addEventListener("focusout", function () { paused = false; });
    whileVisible(lc, function () { lc.classList.add("is-live"); if (!lcTimer) { lcStep(); lcTimer = setInterval(lcStep, 1700); } },
      function () { clearInterval(lcTimer); lcTimer = null; }, { threshold: 0.3 });
  }

  /* ---------- Freelance cards: walk each delivery flow ---------- */
  document.querySelectorAll(".fl-flow").forEach(function (flow, n) {
    var steps = flow.querySelectorAll("li"), k = -1, t = null;
    function tick() {
      k = k >= steps.length ? -1 : k + 1;
      steps.forEach(function (li, i) { li.classList.toggle("is-on", i === k); li.classList.toggle("is-past", i < k); });
    }
    var vis = false;
    whileVisible(flow, function () {
      vis = true;
      setTimeout(function () { if (vis && !t) t = setInterval(tick, 900); }, n * 300);
    }, function () { vis = false; clearInterval(t); t = null; }, { threshold: 0.6 });
  });

  /* ---------- Recovery steps: progress line ---------- */
  var steps = document.querySelector(".steps");
  if (steps) once(steps, function (s) { s.classList.add("is-visible"); }, { threshold: 0.3 });

  /* ---------- Hero art: pause when off screen ---------- */
  var art = document.querySelector(".hero__art");
  if (art) whileVisible(art, function () { art.classList.remove("is-paused"); }, function () { art.classList.add("is-paused"); }, { threshold: 0 });

  /* ---------- Service cards: pointer spotlight ---------- */
  if (window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".service").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", (e.clientX - r.left) + "px");
        card.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  }

  /* Stop SVG animations entirely if the user switches to reduced motion mid-visit. */
  reduce.addEventListener && reduce.addEventListener("change", function (mq) {
    if (mq.matches) {
      root.classList.remove("motion-ok");
      document.querySelectorAll(".diagram__svg, .flowart__svg").forEach(function (s) { if (s.pauseAnimations) s.pauseAnimations(); });
      document.querySelectorAll(".pkt-layer").forEach(function (l) { l.remove(); });
      document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("is-visible"); });
    }
  });
})();
