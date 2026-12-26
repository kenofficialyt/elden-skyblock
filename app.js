(function () {
  "use strict";
  var C = window.ELDEN || {}, $ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ---- Địa chỉ server
  var addr = (C.diaChi || "").trim();
  $("[data-dia-chi]").forEach(function (box) {
    var out = box.querySelector("output"), btn = box.querySelector("button");
    if (!addr) return;
    out.textContent = addr;
    box.classList.add("co");
    btn.hidden = false;
    btn.addEventListener("click", function () {
      copy(addr).then(function () { btn.textContent = "Đã sao chép"; }, function () {
        var r = document.createRange(); r.selectNodeContents(out);
        var s = getSelection(); s.removeAllRanges(); s.addRange(r);
        btn.textContent = "Đã bôi đen, hãy chép";
      }).then(function () { setTimeout(function () { btn.textContent = "Sao chép địa chỉ"; }, 2200); });
    });
  });
  $("[data-dia-chi-chu]").forEach(function (e) { if (addr) e.textContent = addr; });
  $("[data-cong]").forEach(function (e) { if (C.congBedrock) e.textContent = C.congBedrock; });
  function copy(t) {
    return navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject();
  }

  // ---- Link cộng đồng
  var links = Object.keys(C.lienKet || {}).filter(function (k) { return /^https:\/\//.test(C.lienKet[k] || ""); });
  $("[data-lien-ket]").forEach(function (box) {
    links.forEach(function (k) {
      var a = document.createElement("a");
      a.href = C.lienKet[k]; a.textContent = (box.dataset.truoc || "") + k; a.rel = "noopener"; a.target = "_blank";
      box.appendChild(a);
    });
    if (links.length) box.hidden = false;
  });

  // ---- Trailer: chỉ tải YouTube khi bấm
  var m = /(?:youtu\.be\/|[?&]v=|embed\/|shorts\/)([\w-]{11})/.exec(C.trailer || "");
  $("[data-trailer]").forEach(function (sec) {
    if (!m) return;
    sec.hidden = false;
    sec.querySelector("button").addEventListener("click", function () {
      var f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + m[1] + "?autoplay=1&rel=0";
      f.title = "Trailer Elden Skyblock"; f.allow = "autoplay; fullscreen; encrypted-media"; f.allowFullscreen = true;
      this.replaceWith(f);
    });
  });

  // ---- Bảng giờ (giờ Việt Nam, không phụ thuộc múi giờ máy người xem)
  var L = C.lich, MIN = 6e4, DAY = 864e5, VN = 7 * 36e5;
  function slots(now, list, len) {              // list: phút trong ngày
    var d0 = Math.floor((now + VN) / DAY) * DAY - VN, best = null;
    for (var d = -1; d <= 1; d++) list.forEach(function (x) {
      var s = d0 + d * DAY + x * MIN;
      if (s + len * MIN > now && (!best || s < best)) best = s;
    });
    return best;
  }
  function left(ms) {
    var t = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), p = Math.floor(t % 3600 / 60), s = t % 60;
    return d ? d + " ngày " + h + " giờ" : h ? h + " giờ " + p + " phút" : p + " phút " + (s < 10 ? "0" : "") + s + " giây";
  }
  function clock(ms) {
    var t = new Date(ms + VN).toISOString();
    return t.slice(11, 16) + " ngày " + t.slice(8, 10) + "/" + t.slice(5, 7);
  }
  var rows = $("[data-gio]");
  if (L && rows.length) {
    var ev = []; for (var h = 0; h < 24; h += L.suKienMoiGio) ev.push(h * 60);
    var phut = function (l) { return l.map(function (x) { var p = x.split(":"); return p[0] * 60 + +p[1]; }); };
    var lich = { "su-kien": [ev, L.suKienPhut], "boss": [phut(L.boss), L.bossPhut], "cong-hub": [phut(L.congHub), L.congHubPhut], "doan-hang": [phut(L.doanHang), L.doanHangPhut] };
    var tick = function () {
      var now = Date.now();
      rows.forEach(function (r) {
        var k = r.dataset.gio, len, s;
        if (lich[k]) { len = lich[k][1]; s = slots(now, lich[k][0], len); }
        else {
          len = L.thuongNhanPhut;
          var t0 = Date.parse(L.thuongNhanTu), step = L.thuongNhanMoiNgay * DAY;
          s = t0 + Math.max(0, Math.ceil((now - len * MIN + 1 - t0) / step)) * step;
        }
        var on = s <= now;
        r.classList.toggle("dang", on);
        r.querySelector("[data-con]").textContent = on ? "Đang diễn ra, còn " + left(s + len * MIN - now) : "Còn " + left(s - now);
        r.querySelector("[data-luc]").textContent = clock(s);
      });
    };
    tick(); setInterval(tick, 1000);
  }

  // ---- Bản đồ Hub
  $("[data-ban-do]").forEach(function (map) {
    var info = map.querySelector("[data-tin]"), pins = $("[data-pin]", map);
    function pick(p) {
      pins.forEach(function (q) { q.setAttribute("aria-pressed", q === p); });
      info.querySelector("h3").textContent = p.dataset.ten;
      info.querySelector("p").textContent = p.dataset.mo;
      info.querySelector("code").textContent = p.dataset.lenh;
      info.querySelector("span").textContent = p.dataset.khu;
      info.classList.remove("moi"); void info.offsetWidth; info.classList.add("moi");
    }
    pins.forEach(function (p, i) { p.style.setProperty("--i", i); p.addEventListener("click", function () { pick(p); }); });
  });

  // ---- Lọc bảng
  $("[data-loc]").forEach(function (box) {
    var table = document.getElementById(box.dataset.loc), trs = $("tbody tr", table), q = box.querySelector("input"), btns = $("button", box), cur = "", none = box.querySelector("[role=status]");
    var fold = function (s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d"); };
    var text = trs.map(function (t) { return fold(t.textContent); });
    function run() {
      var k = fold(q.value.trim()), n = 0;
      trs.forEach(function (t, i) { var ok = (!cur || t.dataset.nhom === cur) && text[i].indexOf(k) >= 0; t.classList.toggle("vao-loc", ok && t.hidden); t.hidden = !ok; if (ok) n++; });
      none.textContent = n ? n + " / " + trs.length : "Không có mục nào khớp. Thử từ khác hoặc chọn Tất cả.";
    }
    q.addEventListener("input", run);
    btns.forEach(function (b) { b.addEventListener("click", function () { cur = b.dataset.nhom; btns.forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); run(); }); });
    box.hidden = false; run();
  });

  // ---- Trang hướng dẫn: chép lệnh, lọc, mở đúng mục theo địa chỉ
  var toast = document.querySelector("[data-chep-xong]"), hide;
  $("[data-chep]").forEach(function (b) {
    b.title = "Bấm để chép";
    b.addEventListener("click", function () {
      copy(b.dataset.chep).then(function () { return "Đã chép " + b.dataset.chep; }, function () { return "Không chép được, hãy gõ tay: " + b.dataset.chep; }).then(function (t) {
        toast.textContent = t; toast.classList.add("hien"); b.classList.add("xong");
        clearTimeout(hide); hide = setTimeout(function () { toast.classList.remove("hien"); $(".lenh.xong").forEach(function (x) { x.classList.remove("xong"); }); }, 1800);
      });
    });
  });
  $("[data-loc-hd]").forEach(function (box) {
    var ds = $(".hd"), q = box.querySelector("input"), btns = $("button", box), cur = "", none = box.querySelector("[role=status]");
    var fold = function (s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d"); };
    var text = ds.map(function (d) { return fold(d.textContent); });
    function run() {
      var k = fold(q.value.trim()), n = 0;
      ds.forEach(function (d, i) { var ok = (!cur || d.dataset.nhom.split(" ").indexOf(cur) >= 0) && text[i].indexOf(k) >= 0; d.hidden = !ok; if (ok) n++; });
      none.textContent = n ? n + " hướng dẫn" : "Không có hướng dẫn nào khớp. Thử từ khác hoặc chọn Tất cả.";
    }
    q.addEventListener("input", run);
    btns.forEach(function (b) { b.addEventListener("click", function () { cur = b.dataset.nhom; btns.forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); run(); }); });
    box.hidden = false; run();
    var go = function () { var d = location.hash && document.getElementById(location.hash.slice(1)); if (d && d.classList.contains("hd")) { d.open = true; d.scrollIntoView({ behavior: "instant" }); } };
    addEventListener("hashchange", go); go();
    if (document.readyState !== "complete") addEventListener("load", go);
    if (document.fonts) document.fonts.ready.then(go);
  });

  // ---- Máy tính tỉ lệ Hồ Phù Phép
  $("[data-ho]").forEach(function (box) {
    var B = JSON.parse(box.dataset.ho), out = box.querySelector("[data-kq]");
    var nf = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
    function run() {
      var b = B[+box.querySelector("[name=bac]:checked").value], luck = +box.querySelector("[name=bua]:checked").value, ho = box.querySelector("[name=khi]").checked;
      var t = Math.min(100, Math.max(b.trung, Math.min(95, b.trung * luck))), v = ho ? 0 : Math.min(b.vo, 100 - t), h = 100 - t - v;
      [["trung", t], ["hut", h], ["vo", v]].forEach(function (x) {
        out.querySelector("." + x[0]).style.flexGrow = x[1];
        out.querySelector("." + x[0]).hidden = !x[1];
        box.querySelector("[data-so=" + x[0] + "]").textContent = nf.format(x[1]) + "%";
      });
      box.querySelector("[data-phi]").textContent = nf.format(b.xu) + " Xu";
    }
    box.addEventListener("change", run); run();
  });

  // ---- Menu điện thoại
  var nav = document.querySelector("header nav"), mb = document.querySelector("header button");
  if (mb) mb.addEventListener("click", function () { mb.setAttribute("aria-expanded", nav.classList.toggle("mo")); });

  // ---- Mục lục: tô mục đang đọc
  var toc = $(".muc-luc a");
  if (toc.length) {
    var secs = toc.map(function (a) { return document.getElementById(a.hash.slice(1)); });
    var mark = function () {
      var k = 0; secs.forEach(function (s, i) { if (s.getBoundingClientRect().top < innerHeight * .4) k = i; });
      toc.forEach(function (a, i) { if (i === k) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    };
    addEventListener("scroll", mark, { passive: true }); mark();
  }

  // ===== Chuyển động =====
  var root = document.documentElement, still = function () { return root.classList.contains("tinh"); };

  // Nút tắt chuyển động, nhớ cho lần sau
  $("[data-tat]").forEach(function (b) {
    b.textContent = still() ? "Bật chuyển động" : "Tắt chuyển động";
    b.addEventListener("click", function () {
      try { localStorage.setItem("elden-tinh", still() ? "0" : "1"); } catch (e) { root.classList.toggle("tinh"); return; }
      location.reload();
    });
  });
  if (still()) return;

  // Đánh dấu khi cuộn tới, mỗi thứ một lần
  var seen = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("den"); seen.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -14% 0px" });
  $("main section .vach, .doi figure, .ban-do .hinh").forEach(function (e) { seen.observe(e); });

  // Phim mở đầu: chỉ máy tính, không tải khi tiết kiệm dữ liệu, dừng khi ra khỏi màn hình
  $("[data-phim]").forEach(function (v) {
    if (innerWidth < 861 || (navigator.connection || {}).saveData) return;
    v.src = v.dataset.phim;
    new IntersectionObserver(function (e) { if (e[0].isIntersecting) v.play().catch(function () {}); else v.pause(); }).observe(v);
  });

  // Lá vàng rơi / tàn lửa bay: hạt vuông cho hợp với khối
  $("canvas[data-hat]").forEach(function (cv) {
    var up = cv.dataset.hat === "tan", ctx = cv.getContext("2d"), W, H, P = [], on = false, last = 0;
    var col = up ? ["#ff8b45", "#ffb45e", "#ff6a2b", "#7a6a70"] : ["#ffdd94", "#eeb84f", "#ffe9bd", "#d8963a"];
    function size() { W = cv.width = cv.clientWidth; H = cv.height = cv.clientHeight; }
    function born(any) {
      var d = Math.random();
      return { x: Math.random() * W, y: any ? Math.random() * H : up ? H + 8 : -8, s: 2 + d * 5, v: (up ? -1 : 1) * (14 + d * 34), a: Math.random() * 6.3, w: .5 + Math.random(), r: Math.random() * 6.3, c: col[Math.random() * col.length | 0], o: .35 + d * .6 };
    }
    function frame(t) {
      if (!on) return;
      var dt = Math.min(.05, (t - last) / 1000); last = t;
      ctx.clearRect(0, 0, W, H);
      P.forEach(function (p, i) {
        p.a += dt * p.w; p.y += p.v * dt; p.x += Math.sin(p.a) * 22 * dt + (up ? 6 : 12) * dt; p.r += dt * p.w;
        if (p.y > H + 10 || p.y < -10 || p.x > W + 10) P[i] = born(false);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.globalAlpha = p.o * (up ? .6 + .4 * Math.sin(p.a * 5) : 1); ctx.fillStyle = p.c;
        ctx.fillRect(-p.s / 2, -p.s / 2, p.s, up ? p.s : p.s * Math.abs(Math.cos(p.a * 1.3)) + 1);
        ctx.restore();
      });
      requestAnimationFrame(frame);
    }
    size(); addEventListener("resize", size);
    for (var i = 0, n = Math.min(70, Math.round(innerWidth / 20)); i < n; i++) P.push(born(true));
    new IntersectionObserver(function (e) { var v = e[0].isIntersecting; if (v && !on) { on = true; last = performance.now(); requestAnimationFrame(frame); } on = v; }).observe(cv);
  });

  // Cảnh cháy: từng ô khối chuyển từ cây vàng sang cây cháy theo vị trí cuộn
  $("[data-chay]").forEach(function (sec) {
    var man = sec.querySelector(".man"), im = sec.querySelector(".tro"), cv = sec.querySelector("[data-lua]"), ctx = cv.getContext("2d");
    var loi = sec.querySelector(".loi"), chu = sec.querySelector(".chu"), W, H, cell, nx, ny, T, was = -1, wait = false;
    var mask = document.createElement("canvas"), glow = document.createElement("canvas"), mc = mask.getContext("2d"), gc = glow.getContext("2d");
    function size() {
      W = cv.width = man.clientWidth; H = cv.height = man.clientHeight; cell = Math.max(10, Math.round(W / 90));
      nx = mask.width = glow.width = Math.ceil(W / cell); ny = mask.height = glow.height = Math.ceil(H / cell); T = [];
      // lửa bắt từ gốc cây, lan ra ngoài, mép lởm chởm
      for (var y = 0; y < ny; y++) for (var x = 0; x < nx; x++) {
        var dx = (x + .5) / nx - .5, dy = (y + .5) / ny - .72;
        T.push(Math.hypot(dx * W / Math.max(W, H), dy * H / Math.max(W, H)) + Math.random() * .16);
      }
      var m = Math.max.apply(0, T); T = T.map(function (v) { return v / m; });
      was = -1; draw();
    }
    function cover(p) {
      // vẽ ảnh khớp với object-fit: cover; object-position: 50% 30%
      var k = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
      ctx.drawImage(im, (W - w) / 2, (H - h) * .3, w, h);
    }
    function draw() {
      wait = false;
      var r = sec.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / (r.height - H)));
      if (p === was || !im.naturalWidth) return;
      was = p;
      var f = Math.min(1, Math.max(0, (p - .14) / .5)) * 1.14, M = mc.createImageData(nx, ny), G = gc.createImageData(nx, ny);
      for (var i = 0; i < T.length; i++) {
        var d = f - T[i];
        if (d > 0) {
          M.data[i * 4 + 3] = 255;
          if (d < .11 && f < 1.14) { var e = 1 - d / .11; G.data[i * 4] = 255; G.data[i * 4 + 1] = 90 + 140 * e * e; G.data[i * 4 + 2] = 30 + 90 * e * e * e; G.data[i * 4 + 3] = 235 * e; }
        }
      }
      mc.putImageData(M, 0, 0); gc.putImageData(G, 0, 0);
      ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, W, H); ctx.imageSmoothingEnabled = false;
      ctx.drawImage(mask, 0, 0, nx * cell, ny * cell);
      ctx.globalCompositeOperation = "source-in"; ctx.imageSmoothingEnabled = true; cover();
      ctx.globalCompositeOperation = "source-over"; ctx.imageSmoothingEnabled = false;
      ctx.drawImage(glow, 0, 0, nx * cell, ny * cell);
      loi.style.opacity = Math.max(0, 1 - Math.abs(p - .13) / .1);
      var c = Math.min(1, Math.max(0, (p - .6) / .16));
      man.style.setProperty("--mo", .25 + .75 * c); chu.style.opacity = c; chu.style.transform = "translateY(" + (1 - c) * 40 + "px)"; chu.style.visibility = c ? "" : "hidden";
    }
    function ask() { if (!wait) { wait = true; requestAnimationFrame(draw); } }
    im.loading = "eager"; if (im.complete) size(); else im.addEventListener("load", size);
    addEventListener("scroll", ask, { passive: true }); addEventListener("resize", size);
    chu.addEventListener("focusin", function () { if (was < .76) scrollTo(0, sec.offsetTop + (sec.offsetHeight - H) * .85); });
  });

  // Các bước: đường vàng chạy theo chỗ đang đọc
  var steps = $(".buoc>li");
  if (steps.length) {
    var run = function () {
      var y = innerHeight * .6;
      steps.forEach(function (s) { var r = s.getBoundingClientRect(), k = Math.min(1, Math.max(0, (y - r.top) / r.height)); s.style.setProperty("--day", k); s.classList.toggle("den", k > 0); });
    };
    addEventListener("scroll", run, { passive: true }); run();
  }
})();
