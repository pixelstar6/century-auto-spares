/* Century Auto Spares: page behaviour. The site works without this file;
   it adds WhatsApp messages, the mobile menu, tabs, form checks and motion. */
(function () {
  "use strict";

  // Change the WhatsApp number in ONE place (international format, digits only).
  var WHATSAPP = "263779048384";

  var doc = document.documentElement;
  doc.classList.add("js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function waLink(text) {
    return "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(text);
  }
  function openWhatsApp(text) {
    window.open(waLink(text), "_blank", "noopener");
  }

  // Every link with data-wa gets a prefilled message and opens in a new tab.
  document.querySelectorAll("[data-wa]").forEach(function (a) {
    a.href = waLink(a.getAttribute("data-wa"));
    a.target = "_blank";
    a.rel = "noopener";
  });

  // Header turns translucent after scrolling
  var header = document.querySelector(".site-header");
  function onScroll() { header.classList.toggle("scrolled", window.scrollY > 12); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Mobile menu
  var menuBtn = document.querySelector(".menu-btn");
  var mobileNav = document.getElementById("mobile-nav");
  function setMenu(open) {
    mobileNav.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menuBtn.querySelector("use").setAttribute("href", open ? "#i-x" : "#i-menu");
  }
  menuBtn.addEventListener("click", function () { setMenu(!mobileNav.classList.contains("open")); });
  mobileNav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });

  // Scroll reveal, once
  var reveals = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("in"); });
  } else {
    var revealer = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); revealer.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { revealer.observe(el); });
  }

  // Stats count up when they come into view
  function countUp(el) {
    var to = Number(el.getAttribute("data-count"));
    var suffix = el.getAttribute("data-suffix") || "";
    if (reduceMotion) { el.textContent = to + suffix; return; }
    var start = null;
    function frame(t) {
      if (start === null) start = t;
      var k = Math.min((t - start) / 1400, 1);
      var eased = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(to * eased) + suffix;
      if (k < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  var counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window) {
    var counter = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { countUp(en.target); counter.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -60px 0px" });
    counters.forEach(function (el) { el.textContent = "0" + (el.getAttribute("data-suffix") || ""); counter.observe(el); });
  }

  // "How partnership works" line draws itself as you scroll
  var steps = document.querySelector(".steps");
  if (steps) {
    var drawLine = function () {
      var r = steps.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = (vh * 0.85 - r.top) / (r.height + vh * 0.3);
      steps.style.setProperty("--p", reduceMotion ? 1 : Math.max(0, Math.min(1, p)).toFixed(3));
    };
    window.addEventListener("scroll", drawLine, { passive: true });
    window.addEventListener("resize", drawLine);
    drawLine();
  }

  // Contact tabs
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function selectTab(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { selectTab(t); });
    t.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      var next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      selectTab(next);
      next.focus();
    });
  });

  // Forms: check required fields, then open WhatsApp with the details written out
  function value(form, name) { return String(form.elements[name].value || "").trim(); }
  function checkRequired(form) {
    var firstBad = null;
    form.querySelectorAll("[required]").forEach(function (input) {
      var field = input.closest(".field");
      var bad = !input.value.trim();
      field.classList.toggle("invalid", bad);
      input.setAttribute("aria-invalid", bad ? "true" : "false");
      if (bad && !firstBad) firstBad = input;
    });
    if (firstBad) firstBad.focus();
    return !firstBad;
  }
  document.querySelectorAll("form[data-form]").forEach(function (form) {
    form.addEventListener("input", function (e) {
      var field = e.target.closest(".field");
      if (field && e.target.value.trim()) { field.classList.remove("invalid"); e.target.setAttribute("aria-invalid", "false"); }
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!checkRequired(form)) return;
      var lines;
      if (form.getAttribute("data-form") === "customer") {
        lines = [
          "Hello Century Auto Spares, I have a parts enquiry.",
          "Name: " + value(form, "name"),
          "Make: " + value(form, "make"),
          "Part: " + value(form, "part"),
          value(form, "details") && "Details: " + value(form, "details")
        ];
      } else {
        lines = [
          "Hello Century Auto Spares, I'd like to discuss a distribution partnership.",
          "Company: " + value(form, "company"),
          "Brand: " + value(form, "brand"),
          "Territory of interest: " + value(form, "territory"),
          value(form, "message") && "Message: " + value(form, "message")
        ];
      }
      openWhatsApp(lines.filter(Boolean).join("\n"));
    });
  });
})();
