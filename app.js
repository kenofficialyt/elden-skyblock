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
  function copy(t) {
    return navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject();
  }

  // ---- Link cộng đồng
  var links = Object.keys(C.lienKet || {}).filter(function (k) { return /^https:\/\//.test(C.lienKet[k] || ""); });
  $("[data-lien-ket]").forEach(function (box) {
    links.forEach(function (k) {
      var a = document.createElement("a");
      a.href = C.lienKet[k]; a.textContent = k; a.rel = "noopener"; a.target = "_blank";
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
    var bo = L.boss.map(function (x) { var p = x.split(":"); return p[0] * 60 + +p[1]; });
    var tick = function () {
      var now = Date.now();
      rows.forEach(function (r) {
        var k = r.dataset.gio, len, s;
        if (k === "su-kien") { len = L.suKienPhut; s = slots(now, ev, len); }
        else if (k === "boss") { len = L.bossPhut; s = slots(now, bo, len); }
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
    }
    pins.forEach(function (p) { p.addEventListener("click", function () { pick(p); }); });
  });

  // ---- Lọc bảng
  $("[data-loc]").forEach(function (box) {
    var table = document.getElementById(box.dataset.loc), trs = $("tbody tr", table), q = box.querySelector("input"), btns = $("button", box), cur = "", none = box.querySelector("[role=status]");
    var fold = function (s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d"); };
    var text = trs.map(function (t) { return fold(t.textContent); });
    function run() {
      var k = fold(q.value.trim()), n = 0;
      trs.forEach(function (t, i) { var ok = (!cur || t.dataset.nhom === cur) && text[i].indexOf(k) >= 0; t.hidden = !ok; if (ok) n++; });
      none.textContent = n ? n + " / " + trs.length : "Không có mục nào khớp. Thử từ khác hoặc chọn Tất cả.";
    }
    q.addEventListener("input", run);
    btns.forEach(function (b) { b.addEventListener("click", function () { cur = b.dataset.nhom; btns.forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); run(); }); });
    box.hidden = false; run();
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
})();
