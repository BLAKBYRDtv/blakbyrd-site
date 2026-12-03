// BLAKBYRD — interactions: nav, billboard, rows, trailer player
(function () {
  var doc = document;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Year
  var y = doc.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  // Nav: mobile toggle, solid on scroll, active link
  var nav = doc.querySelector(".nav");
  var toggle = doc.querySelector(".nav-toggle");
  var links = doc.querySelector(".nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.textContent = open ? "Close" : "Menu";
    });
  }
  if (nav) {
    var onScroll = function () { nav.classList.toggle("solid", window.scrollY > 40); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }
  var path = location.pathname.replace(/\/$/, "").replace(/\.html$/, "");
  doc.querySelectorAll(".nav-links a").forEach(function (a) {
    var href = (a.getAttribute("href") || "").split("#")[0].replace(/\.html$/, "").replace(/^(\.\.\/)+/, "");
    if (href && href !== "index" && path.slice(-href.length) === href) a.classList.add("active");
  });

  // Billboard
  var bill = doc.querySelector(".bill");
  if (bill) {
    var slides = [].slice.call(bill.querySelectorAll(".bill-slide"));
    var cards = [].slice.call(bill.querySelectorAll(".deck-card"));
    var ambs = [].slice.call(bill.querySelectorAll(".bill-amb > img, .bill-amb > video"));
    var tabs = [].slice.call(bill.querySelectorAll(".bill-tab"));
    var pauseBtn = bill.querySelector(".bill-pause");
    var n = slides.length, cur = 0, timer = null, dwell = 7000;
    var userPaused = false, hoverPaused = false, started = 0, remaining = dwell;
    bill.style.setProperty("--dwell", dwell / 1000 + "s");

    function show(i, user) {
      var prev = cur;
      cur = (i + n) % n;
      slides.forEach(function (s, k) {
        s.classList.toggle("on", k === cur);
        s.setAttribute("aria-hidden", k === cur ? "false" : "true");
        s.querySelectorAll("a,button").forEach(function (el) { el.tabIndex = k === cur ? 0 : -1; });
      });
      ambs.forEach(function (a, k) {
        a.classList.toggle("on", k === cur);
        if (a.tagName === "VIDEO") { if (k === cur && !reduce) { var pr = a.play(); if (pr && pr.catch) pr.catch(function () {}); } else a.pause(); }
      });
      tabs.forEach(function (t, k) {
        t.classList.remove("on");
        t.setAttribute("aria-selected", k === cur ? "true" : "false");
      });
      void bill.offsetWidth; // restart the progress animation
      tabs[cur].classList.add("on");
      cards.forEach(function (c, k) {
        var pos = (k - cur + n) % n;
        c.dataset.pos = (pos === n - 1 && k === prev && prev !== cur) ? "last" : (pos > 3 ? "3" : String(pos));
      });
      bill.style.setProperty("--c", slides[cur].dataset.color || "");
      remaining = dwell;
      if (user) schedule();
    }
    function schedule() {
      clearTimeout(timer);
      if (reduce || userPaused || hoverPaused || doc.hidden) return;
      started = Date.now();
      timer = setTimeout(function () { show(cur + 1); schedule(); }, remaining);
    }
    function hold() {
      if (timer) { clearTimeout(timer); timer = null; remaining = Math.max(600, remaining - (Date.now() - started)); }
      bill.classList.add("paused");
    }
    function release() {
      if (userPaused || hoverPaused) return;
      bill.classList.remove("paused");
      schedule();
    }

    tabs.forEach(function (t, k) { t.addEventListener("click", function () { show(k, true); }); });
    cards.forEach(function (c, k) {
      c.addEventListener("click", function () {
        if (k === cur) { var a = slides[cur].querySelector("a.details"); if (a) location.href = a.href; }
        else show(k, true);
      });
    });
    var copy = bill.querySelector(".bill-copy");
    [copy, bill.querySelector(".deck")].forEach(function (el) {
      if (!el) return;
      el.addEventListener("mouseenter", function () { hoverPaused = true; hold(); });
      el.addEventListener("mouseleave", function () { hoverPaused = false; release(); });
    });
    bill.addEventListener("focusin", function (e) { if (e.target !== pauseBtn) { hoverPaused = true; hold(); } });
    bill.addEventListener("focusout", function () { hoverPaused = false; release(); });
    if (pauseBtn) {
      pauseBtn.addEventListener("click", function () {
        userPaused = !userPaused;
        pauseBtn.setAttribute("aria-label", userPaused ? "Play slideshow" : "Pause slideshow");
        if (userPaused) hold(); else { hoverPaused = false; release(); }
      });
    }
    doc.addEventListener("visibilitychange", function () { if (doc.hidden) hold(); else release(); });
    bill.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") show(cur + 1, true);
      if (e.key === "ArrowLeft") show(cur - 1, true);
    });
    // swipe
    var x0 = null;
    bill.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    bill.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1), true);
    }, { passive: true });

    if (!reduce) bill.classList.add("auto");
    show(0);
    schedule();
  }

  // Premiere countdown chips
  var prem = [].slice.call(doc.querySelectorAll("[data-premiere]"));
  if (prem.length) {
    var tick = function () {
      prem.forEach(function (el) {
        var ms = Date.parse(el.getAttribute("data-premiere")) - Date.now();
        if (ms <= 0) { el.textContent = el.getAttribute("data-after") || "Out now"; return; }
        var m = Math.floor(ms / 60000), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
        el.textContent = "World premiere in " + (d ? d + "d " : "") + h + "h " + mm + "m · Fri 12 PM ET";
      });
    };
    tick(); setInterval(tick, 30000);
  }

  // Rows: arrow buttons
  doc.querySelectorAll(".row").forEach(function (row) {
    var sc = row.querySelector(".scroller");
    var navEl = row.querySelector(".row-nav");
    if (!sc || !navEl) return;
    var prev = navEl.querySelector(".prev"), next = navEl.querySelector(".next");
    function sync() {
      var max = sc.scrollWidth - sc.clientWidth - 2;
      navEl.hidden = max <= 4;
      prev.disabled = sc.scrollLeft <= 2;
      next.disabled = sc.scrollLeft >= max;
    }
    function go(dir) { sc.scrollBy({ left: dir * sc.clientWidth * 0.82, behavior: reduce ? "auto" : "smooth" }); }
    prev.addEventListener("click", function () { go(-1); });
    next.addEventListener("click", function () { go(1); });
    sc.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();
  });

  // Films page filters
  var filters = doc.querySelectorAll(".filter");
  if (filters.length) {
    filters.forEach(function (b) {
      b.addEventListener("click", function () {
        var f = b.getAttribute("data-filter");
        filters.forEach(function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
        doc.querySelectorAll(".films-grid .tile").forEach(function (t) {
          t.hidden = !(f === "all" || (t.getAttribute("data-kind") || "").split(" ").indexOf(f) > -1);
        });
      });
    });
  }

  // Share a film page
  doc.querySelectorAll(".share").forEach(function (b) {
    b.addEventListener("click", function () {
      var url = b.getAttribute("data-share-url"), title = b.getAttribute("data-share-title");
      var done = function () { b.textContent = "Link copied"; setTimeout(function () { b.textContent = "Share"; }, 2200); };
      if (navigator.share) { navigator.share({ title: title + " | BLAKBYRD", url: url }).catch(function () {}); }
      else if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(url).then(done, function () {}); }
      else { b.textContent = url; }
    });
  });

  // Trailer player
  var dlg = doc.querySelector("dialog.player");
  if (dlg && dlg.showModal) {
    var frame = dlg.querySelector(".player-frame");
    var label = dlg.querySelector(".player-bar strong");
    doc.addEventListener("click", function (e) {
      var b = e.target.closest("[data-play]");
      if (!b) return;
      e.preventDefault();
      var src = b.getAttribute("data-play");
      src += (src.indexOf("?") > -1 ? "&" : "?") + "autoplay=1";
      label.textContent = b.getAttribute("data-title") || "";
      frame.innerHTML = '<iframe src="' + src + '" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen title="' + (b.getAttribute("data-title") || "Video") + '"></iframe>';
      dlg.showModal();
    });
    dlg.addEventListener("close", function () { frame.innerHTML = ""; });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.querySelector(".player-close").addEventListener("click", function () { dlg.close(); });
  }
})();
