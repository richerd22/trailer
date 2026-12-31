(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); };
  var norm = function (s) { return (s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
  function readJSON(id) { try { return JSON.parse($(id).textContent); } catch (e) { return null; } }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* theme: system by default, remembered per viewer */
  var tb = $("theme-btn"), root = document.documentElement;
  function isDark() { var t = root.dataset.theme; return t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches; }
  function label() { if (tb) tb.textContent = isDark() ? "House lights" : "Lights down"; }
  if (tb) { label(); tb.addEventListener("click", function () { var n = isDark() ? "light" : "dark"; root.dataset.theme = n; store("trailer-theme", n); label(); }); }

  /* reading progress */
  var pr = $("progress");
  if (pr) window.addEventListener("scroll", function () {
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    pr.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
  }, { passive: true });

  /* footnotes: hover or focus shows the source title */
  all("sup.fn a").forEach(function (a) {
    var li = $("src-" + a.dataset.n); if (li) a.title = li.textContent.trim();
  });

  /* chip groups + search filter helper */
  function filter(input, chipsSel, items, attrS, attrK) {
    var q = $(input), k = "", chips = all(chipsSel);
    function go() {
      var t = norm(q ? q.value.trim() : ""), n = 0;
      items.forEach(function (el) {
        var m = (!t || norm(el.dataset[attrS] || el.textContent).indexOf(t) > -1) && (!k || el.dataset[attrK] === k);
        el.classList.toggle("hide", !m); if (m) n++;
      });
      return n;
    }
    chips.forEach(function (b) { b.addEventListener("click", function () { k = b.dataset[attrK]; chips.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); after(go()); }); });
    var cnt = null, after = function (n) { if (cnt) cnt.textContent = n + " of " + items.length; };
    if (q) q.addEventListener("input", function () { after(go()); });
    return function (c) { cnt = c; after(go()); };
  }
  [["tr", "#trailers"], ["pe", "#people"], ["nu", "#numbers"]].forEach(function (t) {
    var rows = all("#" + t[0] + "-list tr");
    if (rows.length) filter(t[0] + "-q", t[1] + " .chips button", rows, "s", "k")($(t[0] + "-cnt"));
  });
  var gl = all("#gl-list li");
  if (gl.length) filter("gl-q", "#glossary .chips button", gl, "s", "x")(null);
  var tl = all("#tl-list li");
  if (tl.length) filter(null, "#timeline .chips button", tl, "s", "era")(null);

  /* one film, five shots, four trailers. The pictures never change; the order, the cards, the color and the sound do. */
  (function () {
    var c = document.getElementById("tr-c"); if (!c) return;
    var g = c.getContext("2d"), W = 640, H = 360, BAR = 40, out = document.getElementById("tr-o"), bs = document.querySelectorAll(".tr-b button"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    var ac = null, bus = null, raf = 0, t0 = 0, cur = null, last = -1;
    var LOOK = {
      horror: { sky: "#0d1418", far: "#17242a", mid: "#0a1013", near: "#000", light: "#b9c94a", tint: "rgba(40,70,60,.28)", type: '400 30px "Bowlby One","Arial Black",sans-serif', ink: "#d9e0d0" },
      comedy: { sky: "#8fd3f4", far: "#f7c948", mid: "#e8623f", near: "#3b2a4a", light: "#fff3b0", tint: "rgba(255,240,180,.1)", type: '400 33px "Bowlby One","Arial Black",sans-serif', ink: "#ffd43b" },
      romance: { sky: "#f3b49b", far: "#c97b84", mid: "#7d5a7a", near: "#3d2b46", light: "#ffe7b8", tint: "rgba(255,190,150,.2)", type: 'italic 400 33px "Source Serif 4",Georgia,serif', ink: "#fff1e2" },
      action: { sky: "#0f5a69", far: "#0a3b47", mid: "#07252d", near: "#02090c", light: "#ff8a24", tint: "rgba(255,120,20,.12)", type: '400 36px "Bowlby One","Arial Black",sans-serif', ink: "#fff" }
    };
    /* [shot 1-5, seconds] or ["card", seconds] */
    var CUT = {
      horror: [[1, 2], ["He borrowed a book.", 1.7], [2, 1.7], ["In 1986.", 1.5], [3, 1.6], [5, .7], [1, .6], ["It wants to go back.", 2], [4, 1.3], [5, 1.6], ["OVERDUE", 2.4]],
      comedy: [[3, 1.5], ["He's a nice guy", 1.3], [1, 1.2], ["with a small problem.", 1.4], [2, 1.5], ["40 years.", 1.2], [4, 1.1], [3, .7], [5, 1.1], ["OVERDUE", 1.7], [2, 1], ["(The fine is $5,844.)", 2]],
      romance: [[4, 2.2], ["Some things", 1.6], [2, 2], ["you keep too long.", 1.8], [3, 2], [1, 1.8], ["Some things keep you.", 2], [5, 2.2], ["Overdue", 2.6]],
      action: [[4, 1.4], ["IN A WORLD", 1.2], [1, 1], ["WITHOUT GRACE PERIODS", 1.4], [2, .9], ["ONE MAN", 1], [3, .9], [5, .5], [4, .45], [2, .45], [3, .4], [1, .4], [5, .4], [4, .4], ["", .8], ["OVERDUE", 2.2], ["THIS TIME IT'S LATE", 1.6]]
    };
    var SAY = { horror: "Same five shots. This time the book is the villain.", comedy: "Same five shots. This time it's funny.", romance: "Same five shots. This time you cry at the library.", action: "Same five shots. This time they brought a truck." };
    function man(x, y, s, col, book, k) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; g.beginPath(); g.arc(0, -66, 9, 0, 7); g.fill(); g.beginPath(); g.moveTo(-13, -54); g.lineTo(13, -54); g.lineTo(11, -20); g.lineTo(-11, -20); g.closePath(); g.fill(); g.lineWidth = 8; g.lineCap = "round"; g.strokeStyle = col; var st = Math.sin(k || 0) * 9; g.beginPath(); g.moveTo(-5, -22); g.lineTo(-5 - st, 0); g.moveTo(5, -22); g.lineTo(5 + st, 0); g.stroke(); if (book) { g.fillStyle = book; g.fillRect(9, -42, 17, 21); } g.restore(); }
    function shot(n, L, p) {
      g.fillStyle = L.sky; g.fillRect(0, 0, W, H); var z = calm ? 1 : 1 + p * .07; g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2);
      if (n === 1) { g.fillStyle = L.far; g.beginPath(); g.moveTo(-40, 270); g.quadraticCurveTo(200, 200, 420, 262); g.quadraticCurveTo(560, 230, 690, 262); g.lineTo(690, 400); g.lineTo(-40, 400); g.fill(); g.fillStyle = L.mid; g.fillRect(230, 150, 180, 140); g.beginPath(); g.moveTo(206, 156); g.lineTo(320, 78); g.lineTo(434, 156); g.fill(); g.fillRect(372, 84, 22, 50); g.fillStyle = L.light; g.fillRect(262, 184, 40, 44); g.fillStyle = L.near; g.fillRect(280, 184, 4, 44); g.fillRect(262, 204, 40, 4); g.fillRect(336, 206, 42, 84); g.fillRect(-40, 288, 730, 120); }
      if (n === 2) { g.fillStyle = L.far; g.fillRect(-40, -40, 730, 460); g.fillStyle = L.mid; g.beginPath(); g.moveTo(-40, 236); g.lineTo(690, 236); g.lineTo(690, 420); g.lineTo(-40, 420); g.fill(); var r = g.createRadialGradient(330, 190, 10, 330, 190, 230); r.addColorStop(0, L.light); r.addColorStop(1, "rgba(0,0,0,0)"); g.globalAlpha = .55; g.fillStyle = r; g.fillRect(-40, -40, 730, 460); g.globalAlpha = 1; g.fillStyle = L.near; g.beginPath(); g.moveTo(222, 252); g.lineTo(400, 232); g.lineTo(446, 272); g.lineTo(262, 296); g.closePath(); g.fill(); g.fillStyle = L.light; g.beginPath(); g.moveTo(262, 296); g.lineTo(446, 272); g.lineTo(446, 286); g.lineTo(262, 311); g.closePath(); g.fill(); g.strokeStyle = L.light; g.lineWidth = 3; g.beginPath(); g.moveTo(276, 262); g.lineTo(384, 249); g.moveTo(290, 274); g.lineTo(356, 266); g.stroke(); }
      if (n === 3) { g.fillStyle = L.light; g.beginPath(); g.arc(438, 172, 54, 0, 7); g.fill(); g.fillStyle = L.far; g.fillRect(-40, 226, 730, 200); g.fillStyle = L.mid; g.beginPath(); g.moveTo(250, 226); g.lineTo(342, 226); g.lineTo(560, 420); g.lineTo(20, 420); g.fill(); g.fillStyle = L.near; [60, 160, 520, 590].forEach(function (x) { g.fillRect(x, 120, 7, 118); g.fillRect(x - 17, 134, 41, 5); }); man(300, 296, 1.35, L.near, L.light, calm ? .8 : p * 14); }
      if (n === 4) { g.fillStyle = L.mid; g.fillRect(-40, 292, 730, 130); g.fillStyle = L.far; g.fillRect(130, 140, 380, 152); g.beginPath(); g.moveTo(108, 142); g.lineTo(320, 62); g.lineTo(532, 142); g.fill(); g.fillStyle = L.sky; for (var i = 0; i < 6; i++) g.fillRect(166 + i * 58, 156, 20, 122); g.fillStyle = L.near; g.fillRect(292, 196, 56, 96); g.fillRect(112, 286, 416, 10); g.fillStyle = L.light; g.font = '400 17px "Bowlby One","Arial Black",sans-serif'; g.textAlign = "center"; g.fillText("LIBRARY", 320, 128); }
      if (n === 5) { g.fillStyle = L.near; g.fillRect(-40, -40, 730, 460); var o = calm ? 1 : Math.min(1, .25 + p); g.fillStyle = L.light; g.fillRect(320 - 74 * o, 66, 148 * o, 236); g.beginPath(); g.moveTo(320 - 74 * o, 302); g.lineTo(320 + 74 * o, 302); g.lineTo(320 + 210 * o, 420); g.lineTo(320 - 210 * o, 420); g.globalAlpha = .4; g.fill(); g.globalAlpha = 1; man(320, 302, 1.75, L.near, L.mid, 0); }
      g.restore(); g.fillStyle = L.tint; g.fillRect(0, 0, W, H);
    }
    function card(s, L) { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); if (!s) return; g.fillStyle = L.ink; var big = /^overdue$/i.test(s); g.font = big ? L.type.replace(/\d+px/, "76px") : L.type; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, W / 2, H / 2 + 3, W - 40); g.textBaseline = "alphabetic"; }
    function bars() { g.fillStyle = "#000"; g.fillRect(0, 0, W, BAR); g.fillRect(0, H - BAR, W, BAR); }
    function n(f, t, d, v, type, to) { if (!ac) return; var o = ac.createOscillator(), a = ac.createGain(), s = ac.currentTime + .05 + t; o.type = type || "sine"; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d); a.gain.setValueAtTime(.0001, s); a.gain.exponentialRampToValueAtTime(v, s + Math.min(.04, d / 4)); a.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(a); a.connect(bus); o.start(s); o.stop(s + d + .05); }
    function braam(t, d, v) { [55, 55.6, 82.4, 110.3, 164.8].forEach(function (f, i) { n(f, t, d, v / (1 + i * .45), "sawtooth", f * .97); }); }
    function score(k, len) {
      var i, a;
      if (k === "horror") { n(49, 0, len - 2.4, .16, "sawtooth"); n(51.5, 0, len - 2.4, .1, "sawtooth"); for (i = 0; i < 9; i++) n(1244.5 + (i % 2) * 74, 1.8 + i * 1.35, .9, .025, "triangle"); n(392, len - 6, 3.4, .05, "sawtooth", 1500); braam(len - 2.4, 2.2, .16); }
      if (k === "comedy") { a = [392, 523.3, 440, 587.3, 392, 659.3, 523.3, 493.9]; for (i = 0; i * .23 < len - 3.6; i++) n(a[i % 8] / (i % 2 ? 1 : 2), i * .23, .13, .13, "triangle"); [523.3, 659.3, 784].forEach(function (f) { n(f, len - 4.6, .8, .07, "triangle"); }); n(196, len - 1.9, .3, .1, "square"); n(147, len - 1.5, .6, .1, "square"); }
      if (k === "romance") { a = [[261.6, 329.6, 392, 523.3], [220, 261.6, 329.6, 440], [174.6, 220, 261.6, 349.2], [196, 246.9, 293.7, 392]]; for (i = 0; i * .42 < len - 1.4; i++) { n(a[Math.floor(i / 8) % 4][[0, 2, 1, 3, 2, 3, 1, 2][i % 8]], i * .42, 1.7, .085); if (i % 8 === 0) n(a[Math.floor(i / 8) % 4][0] / 2, i * .42, 3.2, .09); } }
      if (k === "action") { braam(0, 2, .15); braam(2.6, 1.8, .16); braam(5, 1.6, .17); var t = 6.8, st = .4; while (t < 10.1) { n(70, t, .24, .3, "sine", 38); n(180, t, .06, .05, "square"); t += st; st = Math.max(.16, st * .92); } n(110, 7, 3.1, .05, "sawtooth", 880); braam(11.3, 2.4, .22); n(60, 13.5, .5, .3, "sine", 32); }
    }
    function mark() { bs.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.k === cur)); }); }
    function stop() { cancelAnimationFrame(raf); raf = 0; if (bus) { try { bus.gain.setTargetAtTime(0, ac.currentTime, .03); } catch (e) {} } }
    function still() { shot(4, LOOK.action, 0); bars(); }
    function frame(now) {
      if (!t0) t0 = now; var t = (now - t0) / 1000, L = LOOK[cur], q = CUT[cur], s = 0, i = 0; while (i < q.length && s + q[i][1] <= t) { s += q[i][1]; i++; }
      if (i >= q.length) { raf = 0; card("Overdue".toUpperCase(), L); bars(); out.textContent = SAY[cur]; cur = null; mark(); return; }
      if (typeof q[i][0] === "string") { card(q[i][0], L); if (i !== last && q[i][0]) out.textContent = q[i][0]; } else shot(q[i][0], L, (t - s) / q[i][1]);
      last = i; bars(); raf = requestAnimationFrame(frame);
    }
    function run(k) {
      stop(); if (cur === k) { cur = null; mark(); still(); out.textContent = "Stopped."; return; }
      cur = k; mark(); last = -1; t0 = 0; out.textContent = "Rolling."; var len = CUT[k].reduce(function (a, x) { return a + x[1]; }, 0);
      try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); bus = ac.createGain(); var lp = ac.createBiquadFilter(), cp = ac.createDynamicsCompressor(); lp.type = "lowpass"; lp.frequency.value = 3200; bus.gain.value = .6; bus.connect(lp); lp.connect(cp); cp.connect(ac.destination); score(k, len); } catch (e) {}
      raf = requestAnimationFrame(frame);
    }
    bs.forEach(function (b) { b.addEventListener("click", function () { run(b.dataset.k); }); });
    document.addEventListener("visibilitychange", function () { if (document.hidden && cur) { stop(); cur = null; mark(); still(); out.textContent = "Stopped."; } });
    if (document.fonts && document.fonts.load) document.fonts.load('400 30px "Bowlby One"').then(still, still); still();
  })();

  /* quiz */
  var qd = readJSON("quiz-data"), qz = $("quiz");
  if (qd && qz) {
    var score = 0, done = 0;
    qd.forEach(function (q, i) {
      var d = document.createElement("div"); d.className = "q";
      d.innerHTML = "<p><b>" + (i + 1) + ".</b> " + q.q.replace(/</g, "&lt;") + "</p>";
      q.options.forEach(function (o, j) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = o;
        b.addEventListener("click", function () {
          if (d.dataset.done) return; d.dataset.done = 1; done++;
          if (j === q.answer) { score++; b.classList.add("right"); } else { b.classList.add("wrong"); d.querySelectorAll("button")[q.answer].classList.add("right"); }
          var w = document.createElement("p"); w.className = "why";
          w.innerHTML = q.why.replace(/</g, "&lt;") + (q.section ? ' <a href="/' + q.section + '/">Read more</a>' : "") + (done === qd.length ? " <b>Score: " + score + " of " + qd.length + ".</b>" : "");
          d.appendChild(w);
        });
        d.appendChild(b);
      });
      qz.appendChild(d);
    });
  }

  /* search: built for people who can't name the thing. Loads its text on first use. */
  (function () {
    var q = $("fq"), out = $("fo"), wall = $("fn"), say = $("fs"), rnd = $("fr"), data = null, wait = null;
    if (!q) return;
    var STOP = {}; "a an the of in on at to is it its was were are be do does did and or that this there thing things what why how when who where which my i you they he she so with for from trailer trailers movie movies film some something one have has had like about because can".split(" ").forEach(function (w) { STOP[w] = 1; });
    function stem(w) { return w.replace(/'s$/, "").replace(/(ing|ed|es|s)$/, function (m) { return w.length - m.length > 2 ? "" : m; }); }
    function words(s) { return norm(s).replace(/[^a-z0-9']+/g, " ").trim().split(" ").filter(Boolean); }
    function load() {
      if (!wait) wait = fetch("/finds.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
        d.forEach(function (x) { x.h = words(x.heading).map(stem); x.a = words(x.also).map(stem); x.t = words(x.text).map(stem); }); data = d; return d;
      }).catch(function (e) { wait = null; throw e; });
      return wait;
    }
    function hit(list, w) { var n = 0; for (var i = 0; i < list.length; i++) if (list[i] === w || (w.length > 3 && list[i].indexOf(w) === 0)) n++; return n; }
    function find(text) {
      var raw = words(text), ws = raw.filter(function (w) { return !STOP[w]; }); if (!ws.length) ws = raw; ws = ws.map(stem);
      if (!ws.length) return [];
      var df = ws.map(function (w) { return data.filter(function (x) { return hit(x.h, w) || hit(x.a, w) || hit(x.t, w); }).length; });
      return data.map(function (x) {
        var s = 0, got = 0;
        ws.forEach(function (w, i) { var v = 9 * Math.min(1, hit(x.h, w)) + 8 * Math.min(1, hit(x.a, w)) + Math.min(3, hit(x.t, w)); if (v) { got++; s += v * Math.log(1 + data.length / df[i]); } });
        return { x: x, s: s * Math.pow(got / ws.length, 1.5), ws: ws };
      }).filter(function (r) { return r.s > 0; }).sort(function (a, b) { return b.s - a.s; }).filter(function (r, i, l) { return i < 2 || r.s > l[0].s * 0.3; }).slice(0, 6);
    }
    window.trailerFind = function (t) { return load().then(function () { return find(t).map(function (r) { return { heading: r.x.heading, url: r.x.url }; }); }); };
    function snip(r) {
      var ss = r.x.text.match(/[^.?!]+[.?!]*/g) || [r.x.text], best = 0, top = -1;
      ss.forEach(function (t, i) { var ts = words(t).map(stem), n = r.ws.filter(function (w) { return hit(ts, w); }).length; if (n > top) { top = n; best = i; } });
      var t = ss.slice(best, best + 2).join("").trim(); return t.length > 190 ? t.slice(0, 187).replace(/\s\S*$/, "") + "..." : t;
    }
    function put(el, text, ws) { text.split(/(\s+)/).forEach(function (p) { var w = words(p).map(stem)[0]; if (w && ws.some(function (k) { return hit([w], k); })) { var m = document.createElement("mark"); m.textContent = p; el.appendChild(m); } else el.appendChild(document.createTextNode(p)); }); }
    function show() {
      var t = q.value.trim();
      if (!t) { out.hidden = true; wall.hidden = false; say.textContent = ""; return; }
      load().then(function () {
        if (q.value.trim() !== t) return;
        var rs = find(t); out.textContent = "";
        rs.forEach(function (r) { var li = document.createElement("li"), a = document.createElement("a"), b = document.createElement("b"), s = document.createElement("span"); a.href = r.x.url; b.textContent = r.x.heading; put(s, snip(r), r.ws); a.appendChild(b); a.appendChild(s); li.appendChild(a); out.appendChild(li); });
        if (!rs.length) { var li = document.createElement("li"); li.textContent = "Nothing matches that. Try one plain word for what you saw or heard."; li.style.padding = "1rem 0"; out.appendChild(li); }
        var l2 = document.createElement("li"), a2 = document.createElement("a"); a2.href = "https://deepdive.cold.fyi/#q-" + encodeURIComponent(t); a2.textContent = "Search every guide"; l2.appendChild(a2); out.appendChild(l2);
        out.hidden = false; wall.hidden = rs.length > 0; say.textContent = rs.length + " results";
      }).catch(function () { out.textContent = ""; var li = document.createElement("li"); li.textContent = "Search didn't load. Check your connection and type again."; li.style.padding = "1rem 0"; out.appendChild(li); out.hidden = false; });
    }
    q.addEventListener("input", show); q.addEventListener("focus", function () { load().catch(function () {}); });
    q.addEventListener("keydown", function (e) { if (e.key === "Enter") { var a = out.querySelector("a"); if (a && !out.hidden) location.href = a.href; } });
    rnd.addEventListener("click", function () { load().then(function (d) { location.href = d[Math.floor(Math.random() * d.length)].url; }).catch(function () { location.href = "/odd/"; }); });
    function jump() { if (location.hash === "#find") setTimeout(function () { q.focus(); }, 60); } jump(); window.addEventListener("hashchange", jump);
    if (q.value) show();
  })();
})();
