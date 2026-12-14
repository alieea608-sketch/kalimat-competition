/* ===== الإعدادات ===== */
var DEFAULT_MESSAGE =
  "مرحباً، معكم قسم الإكسسوارات لشركة كلمات المصطفى للاتصالات.\n" +
  "تم تسجيلكم في السحب، وحصلتم على قسيمة شراء بقيمة 25 ألف.\n" +
  "رقم قسيمتكم: {code}\n" +
  "نشكركم لمشاركتكم.";

var STORE_KEY = "draw-entries";
var MSG_KEY = "draw-message";

/* ===== العناصر ===== */
var $ = function (id) { return document.getElementById(id); };
var nameEl = $("name"), phoneEl = $("phone"), errorEl = $("error");
var saveBtn = $("saveBtn"), cancelBtn = $("cancelBtn"), formTitle = $("formTitle");

var entries = [];
var showAll = false;
var NET_LABEL = { zain: "زين", asia: "آسيا", korek: "كورك", other: "أخرى" };
var editingId = null;

var WIN_KEY = "draw-winners";
var WIN_COUNT = 10;
var winners = [];
try { winners = JSON.parse(localStorage.getItem(WIN_KEY) || "[]"); } catch (e) { winners = []; }
function persistWinners() { try { localStorage.setItem(WIN_KEY, JSON.stringify(winners)); } catch (e) {} cloudPush("winners", winners, function (w) { return w.round + "_" + w.id; }); }

/* ===== التخزين ===== */
try { entries = JSON.parse(localStorage.getItem(STORE_KEY) || "[]"); } catch (e) { entries = []; }
function persist() { try { localStorage.setItem(STORE_KEY, JSON.stringify(entries)); } catch (e) {} cloudPush("entries", entries, function (x) { return x.id; }); }

/* ===== السحابة (Firebase) ===== */
var db = null, cloudReady = false, lastSnap = { entries: {}, winners: {}, log: {} };
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function cloudPush(name, arr, keyFn) {
  if (!cloudReady) return;
  var cur = {}, prev = lastSnap[name], upd = {};
  arr.forEach(function (x) { cur[keyFn(x)] = clone(x); });
  Object.keys(cur).forEach(function (k) { if (JSON.stringify(cur[k]) !== JSON.stringify(prev[k])) upd[name + "/" + k] = cur[k]; });
  Object.keys(prev).forEach(function (k) { if (!(k in cur)) upd[name + "/" + k] = null; });
  lastSnap[name] = cur;
  if (Object.keys(upd).length) db.ref().update(upd).catch(function () { toast("تعذر الحفظ في السحابة", "err"); });
}

/* ===== القسائم والإعدادات والسجل (الحالة) ===== */
var seq = 1, settings = { count: 10, prizes: [], prizeDef: "" }, drawLog = [];
try { seq = Number(localStorage.getItem("draw-seq")) || 1; } catch (e) {}
try { var st = JSON.parse(localStorage.getItem("draw-settings") || "null"); if (st) { settings.count = Math.min(100, Math.max(1, Number(st.count) || 10)); settings.prizes = Array.isArray(st.prizes) ? st.prizes : []; settings.prizeDef = st.prizeDef || ""; } } catch (e) {}
try { drawLog = JSON.parse(localStorage.getItem("draw-log") || "[]"); } catch (e) { drawLog = []; }
function persistSet() {
  try { localStorage.setItem("draw-settings", JSON.stringify(settings)); } catch (e) {}
  if (!cloudReady) return;
  var pr = []; for (var i = 0; i < settings.count; i++) pr.push(settings.prizes[i] || "");
  db.ref("settings").set({ count: settings.count, prizes: pr, prizeDef: settings.prizeDef || "" });
}
function persistLog() { try { localStorage.setItem("draw-log", JSON.stringify(drawLog)); } catch (e) {} cloudPush("log", drawLog, function (h) { return String(h.at); }); }
function saveSeq() {
  try { localStorage.setItem("draw-seq", String(seq)); } catch (e) {}
  if (cloudReady) db.ref("seq").transaction(function (c) { return Math.max(c || 0, seq - 1); });
}
function reserveCode(cb) {
  var done = false;
  function fin(c) { if (!done) { done = true; cb(c); } }
  var t = setTimeout(function () { fin(nextCode()); toast("لا يوجد اتصال: الرقم مؤقت، راجع القسائم لاحقاً", "err"); }, 4000);
  db.ref("seq").transaction(function (c) { return Math.max(c || 0, seq - 1) + 1; }).then(function (r) {
    clearTimeout(t);
    if (done) return;
    var n = r.snapshot.val();
    seq = Math.max(seq, n + 1);
    try { localStorage.setItem("draw-seq", String(seq)); } catch (e) {}
    fin(code4(n));
  }).catch(function () { clearTimeout(t); fin(nextCode()); });
}
function code4(n) { var t = String(n); while (t.length < 4) t = "0" + t; return "ACC-" + t; }
function codeNum(c) { return Number(String(c || "").replace(/\D/g, "")) || 0; }
function bumpSeq(c) { if (codeNum(c) >= seq) { seq = codeNum(c) + 1; saveSeq(); } }
function nextCode() { var c = code4(seq++); saveSeq(); return c; }
function maxRound(a) { return a.reduce(function (m, x) { return Math.max(m, x.round || 0); }, 0); }
(function () {
  entries.forEach(function (e) { bumpSeq(e.code); });
  var ch = false;
  entries.forEach(function (e) { if (!e.code) { e.code = nextCode(); ch = true; } });
  if (ch) persist();
})();

/* ===== بناء رسائل واتساب ===== */
function fill(t, map) {
  var lines = t.split("\n").filter(function (l) {
    for (var k in map) if (l.indexOf("{" + k + "}") > -1 && !map[k]) return false;
    return true;
  });
  return lines.join("\n").replace(/\{(\w+)\}/g, function (m, k) { return map[k] !== undefined ? map[k] : m; });
}
function msgFor(e) {
  var t = $("message").value;
  if (t.indexOf("{code}") < 0) t += "\n\nرقم القسيمة: " + e.code;
  return fill(t, { code: e.code, name: e.name });
}
function winMsgFor(w) {
  var t = $("winMessage").value;
  if (t.indexOf("{prize}") < 0 && w.prize) t += "\nجائزتكم: " + w.prize;
  return fill(t, { name: w.name, prize: w.prize || "", code: w.code || "" });
}

var savedMsg = null;
try { savedMsg = localStorage.getItem(MSG_KEY); } catch (e) {}
$("message").value = savedMsg || DEFAULT_MESSAGE;
$("message").addEventListener("input", function () {
  try { localStorage.setItem(MSG_KEY, $("message").value); } catch (e) {}
  saveMsgCloud();
});

/* ===== أدوات ===== */
function normalizePhone(raw) {
  var d = raw.replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 1632; }).replace(/\D/g, "");
  if (d.indexOf("00") === 0) d = d.slice(2);
  if (d.indexOf("964") === 0) return d.length === 13 ? d : "";
  if (d.charAt(0) === "0") d = d.slice(1);
  return d.length === 10 ? "964" + d : "";
}
function escapeHtml(s) {
  return s.replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function openWhatsApp(number, text) {
  window.open("https://wa.me/" + number + "?text=" + encodeURIComponent(text || $("message").value), "_blank");
}

/* ===== العرض ===== */
function render() {
  var q = $("search").value.trim().toLowerCase();
  var shown = entries.filter(function (e) {
    return !q || e.name.toLowerCase().indexOf(q) > -1 || (e.code || "").toLowerCase().indexOf(q) > -1 || e.num.indexOf(q.replace(/\D/g, "") || "~") > -1;
  });

  $("count").textContent = entries.length;
  renderStats();
  renderWinners();
  renderHistory();

  shown = shown.slice().reverse();
  var total = shown.length;
  if (!q && !showAll && total > 5) shown = shown.slice(0, 5);
  $("moreWrap").innerHTML = (!q && total > 5)
    ? '<button class="more-btn" type="button" id="moreBtn">' + (showAll ? "▲ إخفاء والاكتفاء بآخر 5" : "▼ عرض جميع المشاركين (" + total + ")") + "</button>"
    : "";

  if (!shown.length) {
    $("list").innerHTML = '<p class="empty">' + (entries.length ? "لا توجد نتائج مطابقة." : "لا يوجد مشاركون بعد.") + "</p>";
    return;
  }

  $("list").innerHTML = shown.map(function (e, i) {
    return '<div class="item' + (e.id === flashId ? " flash" : "") + '" style="animation-delay:' + (Math.min(i, 12) * 45) + 'ms">' + (e.id === flashId ? '<span class="stamp">زبون معتمد ✔️</span>' : "") +
      '<div class="avatar" style="background:' + avatarColor(e.name) + '">' + escapeHtml(e.name.charAt(0)) + "</div>" +
      '<div class="info"><b class="tk-name" data-act="ticket" data-id="' + e.id + '" title="عرض القسيمة">' + escapeHtml(e.name) + "</b><small>+" + e.num + '</small> <span class="net ' + network(e.num) + '">' + NET_LABEL[network(e.num)] + '</span> <span class="chip' + (e.used ? " used" : "") + '">' + e.code + (e.used ? " · مستخدمة" : "") + "</span>" + (timesOf(e.num) > 1 ? ' <button type="button" class="chip times" style="border:0;font:inherit;cursor:pointer" title="اضغط لإنقاص مشاركة" data-act="less" data-id="' + e.id + '">مشارك ' + timesText(timesOf(e.num)) + " ➖</button>" : "") + "</div>" +
      '<div class="acts">' +
        '<button class="icon i-wa" data-act="wa" data-id="' + e.id + '">واتساب</button>' +
        '<button class="icon i-edit" data-act="edit" data-id="' + e.id + '">تعديل</button>' +
        '<button class="icon i-del" data-act="del" data-id="' + e.id + '">حذف</button>' +
      "</div></div>";
  }).join("");
}

/* ===== إضافة / تعديل ===== */
function resetForm() {
  editingId = null;
  nameEl.value = ""; phoneEl.value = ""; errorEl.textContent = "";
  formTitle.textContent = "تسجيل مشارك جديد";
  saveBtn.textContent = "إضافة";
  $("saveWaBtn").classList.remove("hidden");
  cancelBtn.classList.add("hidden");
}

function timesOf(num) { return entries.reduce(function (t, e) { return e.num === num ? t + (e.times || 1) : t; }, 0); }
function timesText(n) { return n === 1 ? "مرة واحدة" : n === 2 ? "مرتين" : n + (n > 2 && n < 11 ? " مرات" : " مرة"); }
function doSave(sendWa) {
  var name = nameEl.value.trim();
  var num = normalizePhone(phoneEl.value);

  if (!name) { errorEl.textContent = "الرجاء كتابة اسم الزبون."; mascot.nudge(nameEl, "هناك فراغ هنا... أم أنه سر؟ 🤔"); return; }
  if (!num) { errorEl.textContent = "رقم الهاتف غير صحيح. مثال: 07701234567"; mascot.nudge(phoneEl, phoneEl.value.trim() ? "هذا الرقم يبدو غريباً 🧐" : "هناك فراغ هنا... أم أنه سر؟ 🤔"); return; }
  /* الزبون المسجل لا يضاف من جديد، بل تزيد فرصه في نفس القسيمة */
  var prev = entries.filter(function (e) { return e.num === num && e.id !== editingId; })[0];
  if (prev && editingId) { errorEl.textContent = "هذا الرقم مسجل باسم " + prev.name + "."; return; }
  if (prev) {
    if (!confirm(prev.name + " مسجل مسبقاً (مشارك " + timesText(timesOf(num)) + "). هل تريد إضافة مشاركة جديدة له؟")) return;
    prev.times = (prev.times || 1) + 1;
    persist(); resetForm(); render();
    toast(prev.name + " · مشارك " + timesText(timesOf(num))); okAnim(); mascot.mood("happy", 2200);
    if (sendWa) {
      if (canShareImage()) openTicket(prev, shareTicket);
      else { openWhatsApp(num, msgFor(prev)); openTicket(prev); }
    }
    return;
  }

  if (editingId) {
    entries = entries.map(function (e) {
      if (e.id === editingId) { e.name = name; e.num = num; }
      return e;
    });
    persist(); resetForm(); render();
    toast("تم حفظ التعديل");
  } else {
    saveBtn.disabled = true; $("saveWaBtn").disabled = true;
    reserveCode(function (code) {
      saveBtn.disabled = false; $("saveWaBtn").disabled = false;
      var newId = String(Date.now());
      var ne = { id: newId, name: name, num: num, code: code, used: false };
      entries.push(ne);
      flashId = newId;
      persist(); resetForm(); render();
      setTimeout(function () { flashId = null; }, 1500);
      saveBtn.classList.add("success");
      setTimeout(function () { saveBtn.classList.remove("success"); }, 1100);
      toast(pick(ADD_PH) + " · " + ne.code); okAnim(); mascot.mood("happy", 2200);
      /* صورة القسيمة مع النص في مشاركة واحدة، وإن لم يدعمها الجهاز فالنص عبر الرابط */
      if (sendWa) {
        if (canShareImage()) openTicket(ne, shareTicket);
        else { openWhatsApp(num, msgFor(ne)); openTicket(ne); }
      }
    });
  }
}
errorEl.onclick = function (ev) {
  if (ev.target.id !== "dupShow") return;
  $("search").value = ev.target.getAttribute("data-num");
  render();
  $("listCard").scrollIntoView({ behavior: "smooth", block: "start" });
};
saveBtn.onclick = function () { doSave(false); };
$("saveWaBtn").onclick = function () { doSave(true); };
$("moreWrap").onclick = function (ev) { if (ev.target.id === "moreBtn") { showAll = !showAll; render(); } };

cancelBtn.onclick = resetForm;

/* ===== نافذة إنقاص المشاركات ===== */
function openLess(item) {
  var n = timesOf(item.num), k = 1;
  if (n < 2) return;
  var el = document.createElement("div"); el.id = "lessModal";
  el.innerHTML = '<div class="ls-box"><div class="ls-av">' + escapeHtml(item.name.charAt(0)) + '</div><h3>' + escapeHtml(item.name) + '</h3><p>مشارك حالياً ' + timesText(n) + '</p>' +
    '<span class="ls-label">كم مشاركة تريد أن تنقص؟</span>' +
    '<div class="ls-step"><button type="button" data-s="-1">−</button><b></b><button type="button" data-s="1">+</button></div>' +
    '<div class="ls-after"></div><div class="ls-acts"><button type="button" class="ls-ok">تأكيد الإنقاص</button><button type="button" class="ls-no">إلغاء</button></div></div>';
  document.body.appendChild(el);
  function show() {
    el.querySelector(".ls-step b").textContent = k;
    el.querySelector(".ls-after").textContent = "سيصبح مشاركاً " + timesText(n - k);
    el.querySelector('[data-s="-1"]').disabled = k <= 1;
    el.querySelector('[data-s="1"]').disabled = k >= n - 1;
  }
  el.onclick = function (ev) {
    var t = ev.target, step = Number(t.getAttribute("data-s"));
    if (step) { k = Math.min(n - 1, Math.max(1, k + step)); show(); return; }
    if (t === el || t.className === "ls-no") { el.remove(); return; }
    if (t.className !== "ls-ok") return;
    /* العدد المتبقي يُحسب من البيانات الحالية لأن السحابة قد تغيّرها والنافذة مفتوحة */
    var target = Math.max(1, n - k), left = timesOf(item.num) - target;
    entries.forEach(function (x) {
      if (x.num !== item.num || left <= 0) return;
      var cut = Math.min(left, (x.times || 1) - 1);
      if (cut > 0) { x.times -= cut; left -= cut; }
    });
    /* قسائم مكررة قديمة: تحذف الأحدث */
    for (var i = entries.length - 1; i >= 0 && left > 0; i--) {
      if (entries[i].num === item.num && timesOf(item.num) > (entries[i].times || 1)) { entries.splice(i, 1); left--; }
    }
    el.remove(); persist(); render(); toast(item.name + " · مشارك " + timesText(target));
  };
  show();
}

/* ===== أزرار القائمة ===== */
$("list").onclick = function (ev) {
  var act = ev.target.getAttribute("data-act");
  var id = ev.target.getAttribute("data-id");
  if (!act) return;
  var item = entries.filter(function (e) { return e.id === id; })[0];
  if (!item) return;

  if (act === "less") openLess(item);
  else if (act === "wa") openWhatsApp(item.num, msgFor(item));
  if (act === "ticket") openTicket(item);

  if (act === "edit") {
    editingId = id;
    nameEl.value = item.name;
    phoneEl.value = "0" + item.num.slice(3);
    formTitle.textContent = "تعديل بيانات المشارك";
    saveBtn.textContent = "حفظ التعديل";
    cancelBtn.classList.remove("hidden");
    $("saveWaBtn").classList.add("hidden");
    errorEl.textContent = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
    nameEl.focus();
  }

  if (act === "del") {
    var delBtn = ev.target;
    mascot.fear();
    setTimeout(function () {
      if (confirm("هل تريد حذف \"" + item.name + "\" من القائمة؟")) {
        var row = delBtn.closest(".item");
        if (row) row.classList.add("removing");
        setTimeout(function () {
          entries = entries.filter(function (e) { return e.id !== id; });
          if (editingId === id) resetForm();
          persist(); render();
          toast("تم حذف المشارك");
          mascot.farewell();
        }, 320);
      } else mascot.calm();
    }, 120);
  }
};

$("search").oninput = render;

/* ===== السحب والنسخ ===== */
$("drawBtn").onclick = function () {
  var pool = [];
  entries.forEach(function (e) {
    if (winners.some(function (w) { return w.id === e.id || w.num === e.num; })) return;
    var w = Math.pow(timesOf(e.num), 2) / entries.filter(function (x) { return x.num === e.num; }).length; /* الفرص = مربع عدد المشاركات */
    for (var t = 0; t < w; t++) pool.push(e);
  });
  if (!pool.length) {
    alert(winners.length ? "لا يوجد مشاركون مؤهلون، فجميع المسجلين فازوا سابقاً." : "لا يوجد مشاركون في القائمة.");
    return;
  }
  /* العدد حسب الأشخاص لا القسائم: كل شخص يفوز مرة واحدة */
  var n = Math.min(WIN_COUNT, pool.filter(function (e, i) { return pool.findIndex(function (x) { return x.num === e.num; }) === i; }).length);
  if (n < WIN_COUNT && !confirm("المشاركون المؤهلون " + n + " فقط (أقل من " + WIN_COUNT + "). هل تريد سحبهم جميعاً؟")) return;
  runDraw(pool, n);
};

$("copyBtn").onclick = function () {
  var text = entries.map(function (e, i) { return (i + 1) + ". " + e.name + " - " + e.num; }).join("\n");
  var btn = $("copyBtn");
  try {
    navigator.clipboard.writeText(text).then(function () {
      btn.textContent = "تم النسخ ✓";
      toast("تم نسخ القائمة");
      setTimeout(function () { btn.textContent = "نسخ القائمة"; }, 1800);
    });
  } catch (e) { btn.textContent = "تعذر النسخ"; }
};

render();

/* ===== احتفال السحب ===== */
function confetti() {
  var colors = ["#7fd0f5", "#14b8b0", "#ffd166", "#ffffff", "#0e8f8a"];
  for (var i = 0; i < 46; i++) {
    var s = document.createElement("span");
    s.className = "confetti";
    s.style.left = Math.random() * 100 + "vw";
    s.style.background = colors[i % colors.length];
    s.style.animationDuration = (1.6 + Math.random() * 1.6) + "s";
    s.style.animationDelay = (Math.random() * 0.4) + "s";
    s.style.transform = "rotate(" + Math.random() * 360 + "deg)";
    document.body.appendChild(s);
    setTimeout(function (el) { el.remove(); }.bind(null, s), 3800);
  }
}

/* ===== طباعة القائمة ===== */
function printDoc(title, list, label, col) {
  if (!list.length) { alert("لا توجد أسماء للطباعة."); return; }
  var now = new Date();
  var date = now.toLocaleDateString("ar-IQ", { year: "numeric", month: "long", day: "numeric" });
  var time = now.toLocaleTimeString("ar-IQ", { hour: "2-digit", minute: "2-digit" });
  var rows = list.map(function (e, i) {
    var v = col ? (col[1](e) || "") : "";
    return '<tr><td class="c"><span class="n">' + (i + 1) + '</span></td><td class="nm">' + escapeHtml(e.name) +
           '</td><td class="ph">0' + e.num.slice(3) + "</td>" + (col ? "<td>" + (v ? '<span class="cd">' + escapeHtml(v) + "</span>" : "") + "</td>" : "") + "</tr>";
  }).join("");

  $("printArea").innerHTML =
    '<div class="p-head"><img src="' + document.querySelector(".logo").src + '" alt=""><div class="p-org"><h1>قسم الإكسسوارات</h1>' +
    "<p>شركة كلمات المصطفى للاتصالات</p></div>" +
    '<div class="p-badge"><b>' + list.length + "</b><span>" + label + "</span></div></div>" +
    '<div class="p-title">' + title + "</div>" +
    '<div class="p-meta"><span>التاريخ: ' + date + "</span><span>الوقت: " + time + "</span></div>" +
    '<table><thead><tr><th class="c">#</th><th>الاسم</th><th>رقم الهاتف</th>' + (col ? "<th>" + col[0] + "</th>" : "") + "</tr></thead><tbody>" +
    rows + '</tbody><tfoot><tr><td colspan="' + (col ? 4 : 3) + '">كلمات · مصدر ثقتكم</td></tr></tfoot></table>';

  window.print();
}
$("printBtn").onclick = function () { printDoc("قائمة المشاركين في السحب", entries, "عدد المشاركين", ["القسيمة", function (e) { return e.code; }]); };
$("printWinBtn").onclick = function () { printDoc("قائمة الفائزين في السحب", winners, "عدد الفائزين", ["الجائزة", function (w) { return w.prize || ""; }]); };

/* ===== الإحصائيات ===== */
function network(num) {
  var p = num.slice(3, 5);
  if (p === "77") return "asia";
  if (p === "78" || p === "79") return "zain";
  if (p === "75") return "korek";
  return "other";
}
function renderStats() {
  var today = new Date().toDateString();
  var c = { today: 0, zain: 0, asia: 0, korek: 0, other: 0 };
  entries.forEach(function (e) {
    if (new Date(Number(e.id)).toDateString() === today) c.today++;
    c[network(e.num)]++;
  });
  animateNumber($("stTotal"), entries.length);
  animateNumber($("stToday"), c.today);
  animateNumber($("stUsed"), entries.filter(function (e) { return e.used; }).length);
  animateNumber($("stZain"), c.zain);
  animateNumber($("stAsia"), c.asia);
  animateNumber($("stKorek"), c.korek);
  animateNumber($("stOther"), c.other);
  [["Zain", c.zain], ["Asia", c.asia], ["Korek", c.korek]].forEach(function (r) {
    var pct = entries.length ? Math.round(r[1] / entries.length * 100) : 0;
    $("bar" + r[0]).style.width = pct + "%";
    $("pc" + r[0]).textContent = pct + "%";
    $("pc" + r[0]).style.setProperty("--p", pct);
  });
  $("stOtherBox").style.display = c.other ? "" : "none";
}

/* ===== الفائزون ===== */
function renderWinners() {
  $("winnersCard").classList.toggle("hidden", !winners.length);
  $("wcount").textContent = winners.length;
  var html = "", lastRound = 0;
  winners.forEach(function (w, i) {
    if (w.round !== lastRound) { lastRound = w.round; html += '<div class="round">السحبة ' + w.round + "</div>"; }
    html += '<div class="item"><div class="avatar ' + (["gold", "silver", "bronze"][(w.rank || i + 1) - 1] || "gold") + '">' + ((w.rank || i + 1) <= 3 ? ["🥇", "🥈", "🥉"][(w.rank || i + 1) - 1] : (w.rank || i + 1)) + '</div>' +
      '<div class="info"><b>' + escapeHtml(w.name) + "</b><small>+" + w.num + "</small>" + (w.prize ? ' <span class="chip prize">🎁 ' + escapeHtml(w.prize) + "</span>" : "") + "</div>" +
      '<div class="acts"><button class="icon i-edit" data-prz="' + i + '">الجائزة</button><button class="icon i-wa' + (w.notified ? " done" : "") + '" data-win="' + i + '">' +
      (w.notified ? "✓ أُرسلت" : "إشعار واتساب") + "</button></div></div>";
  });
  $("winList").innerHTML = html;
  var pending = winners.filter(function (w) { return !w.notified; }).length;
  $("notifyBtn").textContent = pending ? "📲 إشعار التالي (" + pending + " متبقٍ)" : "✓ تم إشعار الجميع";
}
$("clearWinBtn").onclick = function () {
  if (confirm("سيتم مسح نتائج السحب، ويصبح الجميع مؤهلين من جديد. هل أنت متأكد؟")) {
    winners = []; persistWinners(); renderWinners();
    toast("تم مسح النتائج (سجل السحوبات محفوظ)");
  }
};

/* ===== إشعار الفائزين ===== */
var WIN_MSG_KEY = "draw-win-message";
var DEFAULT_WIN_MESSAGE =
  "مبروك! معكم قسم الإكسسوارات لشركة كلمات المصطفى للاتصالات.\n" +
  "يسعدنا إبلاغكم بأنكم فزتم في السحب.\n" +
  "جائزتكم: {prize}\n" +
  "يرجى مراجعة القسم لاستلام جائزتكم.";
var savedWin = null;
try { savedWin = localStorage.getItem(WIN_MSG_KEY); } catch (e) {}
$("winMessage").value = savedWin || DEFAULT_WIN_MESSAGE;
$("winMessage").addEventListener("input", function () {
  try { localStorage.setItem(WIN_MSG_KEY, $("winMessage").value); } catch (e) {}
  saveMsgCloud();
});

function notifyWinner(i) {
  var w = winners[i];
  if (!w) return;
  openWhatsApp(w.num, winMsgFor(w));
  w.notified = true;
  persistWinners();
  renderWinners();
}
$("winList").onclick = function (ev) {
  var p = ev.target.getAttribute("data-prz");
  if (p !== null) {
    var pw = winners[Number(p)];
    var v = prompt("جائزة " + pw.name + ":", pw.prize || "");
    if (v !== null) { pw.prize = v.trim(); persistWinners(); renderWinners(); }
    return;
  }
  var i = ev.target.getAttribute("data-win");
  if (i !== null) notifyWinner(Number(i));
};
$("notifyBtn").onclick = function () {
  var next = -1;
  for (var i = 0; i < winners.length; i++) { if (!winners[i].notified) { next = i; break; } }
  if (next < 0) {
    if (winners.length && confirm("تم إشعار جميع الفائزين. هل تريد إعادة الإرسال من البداية؟")) {
      winners.forEach(function (w) { w.notified = false; });
      persistWinners(); renderWinners();
    }
    return;
  }
  notifyWinner(next);
};

/* ===== النسخ الاحتياطي والتصدير ===== */
function pad(n) { return n < 10 ? "0" + n : "" + n; }
function stamp() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function dataMsg(t) { $("dataMsg").textContent = t; }
function downloadBlob(name, blob) {
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
}

$("backupBtn").onclick = function () {
  var data = { app: "kalimat-draw", version: 2, exportedAt: new Date().toISOString(), entries: entries, winners: winners, log: drawLog, seq: seq, settings: settings };
  downloadBlob("backup-" + stamp() + ".json", new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
  dataMsg("تم حفظ النسخة الاحتياطية (" + entries.length + " مشارك، " + winners.length + " فائز) ✓");
};

$("restoreBtn").onclick = function () { $("restoreFile").click(); };
$("restoreFile").onchange = function () {
  var f = this.files[0];
  var input = this;
  if (!f) return;
  var r = new FileReader();
  r.onload = function () {
    try {
      var d = JSON.parse(r.result);
      if (d.app !== "kalimat-draw" || !Array.isArray(d.entries)) throw new Error("bad");
      var addedE = 0, addedW = 0;
      d.entries.forEach(function (e) {
        if (!e || !e.name || !e.num) return;
        var ex = entries.filter(function (x) { return x.num === e.num && (x.id === String(e.id) || x.code === e.code); })[0];
        if (ex) { if ((e.times || 1) > (ex.times || 1)) ex.times = e.times; if (e.used && !ex.used) { ex.used = true; ex.usedAt = e.usedAt || Date.now(); } return; }
        var id = String(e.id || Date.now());
        while (entries.some(function (x) { return x.id === id; })) id = String(Number(id) + 1);
        var cd = e.code && !entries.some(function (x) { return x.code === e.code; }) ? String(e.code) : nextCode();
        bumpSeq(cd);
        entries.push({ id: id, name: String(e.name), num: String(e.num), code: cd, used: !!e.used, usedAt: e.usedAt || 0, times: Number(e.times) || 1 });
        addedE++;
      });
      (Array.isArray(d.winners) ? d.winners : []).forEach(function (w) {
        if (!w || !w.num || winners.some(function (x) { return x.num === w.num; })) return;
        winners.push(w);
        addedW++;
      });
      (Array.isArray(d.log) ? d.log : []).forEach(function (hh) {
        if (hh && hh.at && !drawLog.some(function (x) { return x.at === hh.at; })) drawLog.push(hh);
      });
      drawLog.sort(function (a, b) { return a.at - b.at; });
      persistLog();
      persist(); persistWinners(); render();
      dataMsg("تمت الاستعادة: أضيف " + addedE + " مشارك و" + addedW + " فائز (الموجود سابقاً لم يتكرر) ✓");
    } catch (e) {
      dataMsg("الملف غير صالح. اختر ملف نسخة احتياطية تم حفظه من هذه الصفحة.");
    }
    input.value = "";
  };
  r.readAsText(f);
};

/* ===== تنسيق ملف Excel ===== */
/* نسخة من مكتبة Excel تدعم الألوان، وإن تعذر تحميلها يُصدّر الملف بدون تنسيق */
(function () {
  var sc = document.createElement("script");
  sc.src = "https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js";
  document.head.appendChild(sc);
})();

function styledSheet(title, rows, widths) {
  var now = new Date();
  var sub = "شركة كلمات المصطفى للاتصالات · تاريخ التصدير: " + regDate({ id: now.getTime() }) + " · العدد: " + (rows.length - 1);
  var ws = XLSX.utils.aoa_to_sheet([[title], [sub]].concat(rows));
  var last = widths.length - 1, line = { style: "thin", color: { rgb: "BFDDEA" } };
  var border = { top: line, bottom: line, left: line, right: line };
  function fill(c) { return { patternType: "solid", fgColor: { rgb: c } }; }
  for (var r = 0; r < rows.length + 2; r++) {
    for (var c = 0; c <= last; c++) {
      var ref = XLSX.utils.encode_cell({ r: r, c: c });
      var cell = ws[ref] || (ws[ref] = { t: "s", v: "" });
      var st = { font: { name: "Arial", sz: 11, color: { rgb: "12333D" } }, alignment: { horizontal: "center", vertical: "center", wrapText: true, readingOrder: 2 }, border: border };
      if (r === 0) { st.font = { name: "Arial", sz: 18, bold: true, color: { rgb: "FFFFFF" } }; st.fill = fill("1B8FB8"); }
      else if (r === 1) { st.font.color = { rgb: "58595B" }; st.fill = fill("E4F5FB"); }
      else if (r === 2) { st.font = { name: "Arial", sz: 12, bold: true, color: { rgb: "FFFFFF" } }; st.fill = fill("0E8F8A"); }
      else {
        st.fill = fill(r % 2 ? "FFFFFF" : "F1F9FC");
        var head = rows[0][c], v = cell.v;
        if (head === "الاسم") st.font.bold = true;
        if (head === "رقم القسيمة") st.font = { name: "Arial", sz: 11, bold: true, color: { rgb: "1B8FB8" } };
        if (head === "حالة القسيمة") { st.fill = fill(v === "مستخدمة" ? "FDE2E1" : "E2F5E9"); st.font.color = { rgb: v === "مستخدمة" ? "A32D2D" : "1D6B43" }; }
        if ((head === "فائز" && v === "نعم") || head === "الجائزة" && v || (head === "عدد المشاركات" && v > 1)) { st.fill = fill("FFF0C2"); st.font = { name: "Arial", sz: 11, bold: true, color: { rgb: "8A5A00" } }; }
      }
      cell.s = st;
    }
  }
  ws["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: last } }, { s: { r: 1, c: 0 }, e: { r: 1, c: last } }];
  ws["!cols"] = widths.map(function (w) { return { wch: w }; });
  ws["!rows"] = [{ hpt: 34 }, { hpt: 22 }, { hpt: 26 }].concat(rows.slice(1).map(function (row) {
    var lines = Math.max.apply(null, row.map(function (v, i) { return Math.ceil(String(v == null ? "" : v).length / widths[i]) || 1; }));
    return { hpt: Math.max(22, lines * 16) };
  }));
  ws["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { r: 2, c: 0 }, e: { r: rows.length + 1, c: last } }) };
  return ws;
}

var NET_NAMES = { zain: "زين", asia: "آسيا سيل", korek: "كورك", other: "أخرى" };
function regDate(e) {
  var t = Number(e.id);
  if (!t) return "";
  var d = new Date(t);
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
}

$("excelBtn").onclick = function () {
  if (!entries.length) { dataMsg("لا توجد بيانات للتصدير."); return; }
  var isWin = function (num) { return winners.some(function (w) { return w.num === num; }); };
  var pRows = [["#", "الاسم", "رقم الهاتف", "الشبكة", "تاريخ التسجيل", "فائز", "رقم القسيمة", "حالة القسيمة", "تاريخ الاستخدام", "عدد المشاركات"]].concat(
    entries.map(function (e, i) {
      return [i + 1, e.name, "0" + e.num.slice(3), NET_NAMES[network(e.num)], regDate(e), isWin(e.num) ? "نعم" : "", e.code, e.used ? "مستخدمة" : "غير مستخدمة", e.used ? regDate({ id: e.usedAt }) : "", timesOf(e.num)];
    }));
  var wRows = [["#", "الاسم", "رقم الهاتف", "السحبة", "الترتيب", "الجائزة", "رقم القسيمة", "تم الإشعار"]].concat(
    winners.map(function (w, i) {
      return [i + 1, w.name, "0" + w.num.slice(3), w.round, w.rank || "", w.prize || "", w.code || "", w.notified ? "نعم" : ""];
    }));

  if (window.XLSX) {
    var wb = XLSX.utils.book_new();
    wb.Workbook = { Views: [{ RTL: true }] };
    var s1 = styledSheet("سحب كلمات · قسم الإكسسوارات · قائمة المشاركين", pRows, [6, 28, 17, 13, 19, 8, 14, 16, 19, 16]);
    XLSX.utils.book_append_sheet(wb, s1, "المشاركون");
    if (winners.length) {
      var s2 = styledSheet("سحب كلمات · قسم الإكسسوارات · الفائزون", wRows, [6, 28, 17, 10, 9, 24, 14, 13]);
      XLSX.utils.book_append_sheet(wb, s2, "الفائزون");
    }
    if (drawLog.length) {
      var s3 = styledSheet("سحب كلمات · قسم الإكسسوارات · سجل السحوبات", [["السحبة", "التاريخ", "عدد الفائزين", "الفائزون"]].concat(drawLog.map(function (hh) {
        return [hh.round, regDate({ id: hh.at }), hh.n, hh.winners.map(function (w) { return w.rank + ". " + w.name + (w.prize ? " (" + w.prize + ")" : ""); }).join(" | ")];
      })), [9, 20, 14, 90]);
      XLSX.utils.book_append_sheet(wb, s3, "سجل السحوبات");
    }
    XLSX.writeFile(wb, "participants-" + stamp() + ".xlsx");
    dataMsg("تم تصدير ملف Excel ✓");
  } else {
    var csv = "\uFEFF" + pRows.map(function (r) {
      return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(",");
    }).join("\r\n");
    downloadBlob("participants-" + stamp() + ".csv", new Blob([csv], { type: "text/csv;charset=utf-8" }));
    dataMsg("تعذر تحميل مكتبة Excel (لا يوجد إنترنت)، فتم تصدير ملف CSV يفتح في Excel ✓");
  }
};

/* ===== تسجيل الدخول (Firebase) ===== */
var auth = null;
try { firebase.initializeApp(FIREBASE_CONFIG); auth = firebase.auth(); } catch (e) {}
var authEl = { user: $("authUser"), pass: $("authPass"), err: $("authErr") };
$("authLogo").src = document.querySelector(".logo").src;
function authError(t) {
  authEl.err.textContent = t;
  var card = document.querySelector(".auth-card");
  card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake");
}
function unlock() {
  authEl.pass.value = ""; authEl.err.textContent = "";
  if (!document.body.classList.contains("locked")) return;
  document.body.classList.remove("locked");
  document.body.classList.add("auth-leave");
  setTimeout(function () { document.body.classList.remove("auth-leave"); }, 650);
}
function authGo() {
  var u = authEl.user.value.trim(), p = authEl.pass.value, b = $("authBtn");
  if (!auth) { authError("تعذر تحميل خدمة الدخول. تحقق من الإنترنت وأعد المحاولة."); return; }
  if (!u || !p) { authError("اكتب اسم المستخدم وكلمة المرور."); return; }
  if (u.indexOf("@") < 0) {
    var alias = window.USER_ALIASES || {};
    var norm = function (x) { return x.replace(/[أإآ]/g, "ا").replace(/\s+/g, "").toLowerCase(); };
    var k = norm(u), hit = null;
    Object.keys(alias).forEach(function (n) { if (norm(n) === k) hit = alias[n]; });
    u = (hit || u).toLowerCase() + "@kalimat.app";
  }
  b.classList.add("loading");
  auth.signInWithEmailAndPassword(u, p).catch(function (e) {
    authError({ "auth/invalid-credential": "اسم المستخدم أو كلمة المرور غير صحيحة.", "auth/invalid-email": "اسم المستخدم يكتب بحروف إنجليزية وأرقام فقط.",
      "auth/too-many-requests": "محاولات كثيرة. حاول بعد قليل.", "auth/network-request-failed": "لا يوجد اتصال بالإنترنت." }[e.code] || "تعذر تسجيل الدخول.");
  }).then(function () { b.classList.remove("loading"); });
}
$("authBtn").onclick = authGo;
["authUser", "authPass"].forEach(function (id) {
  $(id).addEventListener("keydown", function (ev) { if (ev.key === "Enter") authGo(); });
});
$("pwToggle").onclick = function () {
  var show = authEl.pass.type === "password";
  authEl.pass.type = show ? "text" : "password";
  this.textContent = show ? "🙈 إخفاء كلمة المرور" : "👁 إظهار كلمة المرور";
};
$("logoutBtn").onclick = function () {
  ["draw-entries", "draw-winners", "draw-log"].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
  (auth ? auth.signOut() : Promise.resolve()).then(function () { location.reload(); });
};
if (auth) auth.onAuthStateChanged(function (u) { if (u) { who = u.email || ""; unlock(); startSync(); greet(); } else document.body.classList.add("locked"); });

/* ===== مزامنة البيانات ===== */
function byNum(a, b) { return Number(a.id) - Number(b.id); }
function vals(v) { return Object.keys(v || {}).map(function (k) { return v[k]; }); }
function cache(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function startSync() {
  if (db) return;
  db = firebase.database();
  db.ref("entries").on("value", function (sn) {
    var v = sn.val() || {};
    if (!cloudReady) {
      var seen = false;
      try { seen = !!localStorage.getItem("draw-cloud-seen"); } catch (e) {}
      if (!seen && (entries.length || winners.length)) {
        try { localStorage.setItem("draw-legacy-backup", JSON.stringify({ entries: entries, winners: winners, log: drawLog, seq: seq, settings: settings })); } catch (e) {}
        if (!Object.keys(v).length && confirm("وُجدت على هذا الجهاز بيانات محفوظة سابقاً (" + entries.length + " مشارك). هل ترفعها إلى السحابة لتظهر على كل الأجهزة؟")) {
          cloudReady = true;
          persist(); persistWinners(); persistLog(); persistSet(); saveSeq();
          try { localStorage.setItem("draw-cloud-seen", "1"); } catch (e) {}
          attachRest();
          return;
        }
      }
      try { localStorage.setItem("draw-cloud-seen", "1"); } catch (e) {}
      cloudReady = true;
      attachRest();
    }
    lastSnap.entries = clone(v);
    entries = vals(v).sort(byNum);
    cache(STORE_KEY, entries);
    render();
  }, function () { toast("لا صلاحية للوصول إلى البيانات. راجع قواعد قاعدة البيانات.", "err"); });
}
var restAttached = false;
function attachRest() {
  if (restAttached) return;
  restAttached = true;
  db.ref("winners").on("value", function (sn) {
    var wv = sn.val() || {};
    lastSnap.winners = clone(wv);
    winners = vals(wv).sort(function (a, b) { return (a.round - b.round) || ((a.rank || 0) - (b.rank || 0)); });
    cache(WIN_KEY, winners); renderWinners();
  });
  db.ref("log").on("value", function (sn) {
    var lv = sn.val() || {};
    lastSnap.log = clone(lv);
    drawLog = vals(lv).sort(function (a, b) { return a.at - b.at; });
    cache("draw-log", drawLog); renderHistory();
  });
  db.ref("settings").on("value", function (sn) {
    var v = sn.val();
    if (!v) return;
    var n = { count: Math.min(100, Math.max(1, Number(v.count) || 10)), prizes: (Array.isArray(v.prizes) ? v.prizes : []).map(function (x) { return x || ""; }), prizeDef: v.prizeDef || "" };
    var cur = { count: settings.count, prizes: [], prizeDef: settings.prizeDef };
    for (var i = 0; i < settings.count; i++) cur.prizes.push(settings.prizes[i] || "");
    if (JSON.stringify(n) !== JSON.stringify(cur)) { settings = n; cache("draw-settings", settings); renderDrawUI(); }
  });
  db.ref("messages").on("value", function (sn) {
    var v = sn.val();
    if (!v) { saveMsgCloud(); return; }
    if (typeof v.wa === "string" && document.activeElement !== $("message")) {
      $("message").value = v.wa; try { localStorage.setItem(MSG_KEY, v.wa); } catch (e) {}
    }
    if (typeof v.win === "string" && document.activeElement !== $("winMessage")) {
      $("winMessage").value = v.win; try { localStorage.setItem(WIN_MSG_KEY, v.win); } catch (e) {}
    }
  });
  db.ref("seq").on("value", function (sn) {
    var n = Number(sn.val()) || 0;
    if (n >= seq) { seq = n + 1; try { localStorage.setItem("draw-seq", String(seq)); } catch (e) {} }
  });
}

/* ===== حفظ نصوص الرسائل في السحابة ===== */
var msgTimer = null;
function saveMsgCloud() {
  if (!cloudReady) return;
  clearTimeout(msgTimer);
  msgTimer = setTimeout(function () {
    db.ref("messages").update({ wa: $("message").value, win: $("winMessage").value }).catch(function () {});
  }, 600);
}

/* ===== إشعارات منبثقة ===== */
var flashId = null, toastTimer = null;
function toast(msg, type) {
  var t = $("toast");
  var ico = type === "err"
    ? '<svg class="tk" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'
    : '<svg class="tk" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg>';
  t.innerHTML = ico + "<span>" + escapeHtml(msg) + "</span>";
  t.className = "toast show" + (type === "err" ? " bad" : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2600);
}

/* ===== عدّاد الأرقام ===== */
var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
function animateNumber(el, to) {
  var from = Number(el.getAttribute("data-v")) || 0;
  el.setAttribute("data-v", to);
  el._tk = (el._tk || 0) + 1;
  var tk = el._tk;
  if (reduceMotion || from === to) { el.textContent = to; return; }
  var t0 = performance.now(), dur = 800;
  (function step(t) {
    if (tk !== el._tk) return;
    var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(from + (to - from) * e);
    if (p < 1) requestAnimationFrame(step);
  })(t0);
}

/* ===== الصوت ===== */
var soundOn = true, audioCtx = null;
function beep(freq, dur, type, vol) {
  if (!soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    var o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime;
    o.type = type || "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(t); o.stop(t + dur);
  } catch (e) {}
}
function fanfare() {
  [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { beep(f, 0.45, "triangle", 0.18); }, i * 140); });
}
$("soundBtn").onclick = function () {
  soundOn = !soundOn;
  this.textContent = soundOn ? "🔊" : "🔇";
};

/* ===== الألعاب النارية ===== */
var fxParts = [], fxRun = false;
function burst(x, y, n) {
  var cols = ["#7fd0f5", "#14b8b0", "#ffd166", "#ffffff", "#ff8fab"];
  for (var i = 0; i < n; i++) {
    var a = Math.random() * 6.283, s = 2 + Math.random() * 5;
    fxParts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, c: cols[i % cols.length] });
  }
  if (!fxRun) { fxRun = true; requestAnimationFrame(fxLoop); }
}
function fxLoop() {
  var cv = $("fx"), ctx = cv.getContext && cv.getContext("2d");
  if (!ctx) { fxRun = false; fxParts = []; return; }
  if (cv.width !== window.innerWidth || cv.height !== window.innerHeight) { cv.width = window.innerWidth; cv.height = window.innerHeight; }
  ctx.clearRect(0, 0, cv.width, cv.height);
  fxParts = fxParts.filter(function (p) { return p.life > 0; });
  fxParts.forEach(function (p) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.vx *= 0.985; p.life -= 0.014;
    ctx.globalAlpha = Math.max(p.life, 0);
    ctx.fillStyle = p.c;
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.8, 0, 6.283); ctx.fill();
  });
  ctx.globalAlpha = 1;
  if (fxParts.length) requestAnimationFrame(fxLoop); else fxRun = false;
}

/* ===== شاشة السحب ===== */
var stageToken = 0, drawFinished = false;
function mask(num) { var l = "0" + num.slice(3); return l.slice(0, 4) + " *** " + l.slice(-3); }

function closeStage() {
  stageToken++; mascot.mood("idle");
  if (drawFinished) { drawFinished = false; setTimeout(function () { mascot.tip(); }, 1200); }
  $("stage").classList.remove("on");
  document.body.classList.remove("staging");
  $("drawBtn").disabled = false;
  if (winners.length) $("winnersCard").scrollIntoView({ behavior: "smooth" });
}
$("stageClose").onclick = closeStage;
document.addEventListener("keydown", function (ev) {
  if (ev.key === "Escape" && $("stage").classList.contains("on")) closeStage();
});

function runDraw(pool, n) {
  var token = ++stageToken; drawFinished = false;
  mascot.mood("dance"); mascot.say("الله يوفق واحد! 🎁", 3000);
  for (var i = pool.length - 1; i > 0; i--) {
    var k = Math.floor(Math.random() * (i + 1)), t = pool[i]; pool[i] = pool[k]; pool[k] = t;
  }
  var seen = {};
  /* الخلط مع تكرار القسيمة بعدد مشاركاتها يجعل الأكثر مشاركة أوفر حظاً */
  var order = pool.filter(function (e) { if (seen[e.num]) return false; seen[e.num] = true; return true; });
  var multi = order.filter(function (e) { return timesOf(e.num) > 1; });
  var single = order.filter(function (e) { return timesOf(e.num) <= 1; });
  /* المراتب الخمس الأولى للمكررين، والبقية لمن شارك مرة واحدة، مع سد النقص من الفئة الأخرى */
  var picks = multi.slice(0, Math.min(5, n));
  picks = picks.concat(single.slice(0, n - picks.length));
  picks = picks.concat(multi.slice(Math.min(5, n), Math.min(5, n) + n - picks.length));

  $("stage").classList.add("on");
  document.body.classList.add("staging");
  $("drawBtn").disabled = true;
  $("stageCards").innerHTML = "";
  $("stageTitle").classList.add("hidden");
  $("skipBtn").classList.add("hidden");
  $("stageRoll").classList.add("hidden");
  var cnt = $("stageCount");
  cnt.classList.remove("hidden");

  var steps = ["3", "2", "1", "🎉"], si = 0;
  (function tick() {
    if (token !== stageToken) return;
    cnt.textContent = steps[si];
    cnt.classList.remove("pop"); void cnt.offsetWidth; cnt.classList.add("pop");
    beep(si < 3 ? 520 : 880, 0.25, "sine", 0.18);
    si++;
    if (si < steps.length) setTimeout(tick, 900);
    else setTimeout(function () { if (token === stageToken) spinBox(pool, picks, token, function () { reveal(picks, token, pool); }); }, 800);
  })();
}

/* ===== صندوق القسائم ===== */
function spinBox(pool, picks, token, done) {
  var old = $("drawBox"); if (old) old.remove();
  $("stageCount").classList.add("hidden");
  var el = document.createElement("div"); el.id = "drawBox";
  el.innerHTML = '<div class="bx-info"></div><div class="bx-scene"><div class="bx-rays"></div><div class="bx-win"></div><div class="bx-body"><div class="bx-lid"></div><div class="bx-glass"></div><div class="bx-plate"><img alt=""></div></div></div><button type="button">تخطي</button>';
  $("stageCards").parentNode.insertBefore(el, $("stageCards"));
  var info = el.querySelector(".bx-info"), win = el.querySelector(".bx-win"), glass = el.querySelector(".bx-glass");
  var i = 0, over = false, left = pool.length;
  el.querySelector(".bx-plate img").src = document.querySelector(".hero .logo").src;

  /* قسيمة صغيرة متطايرة لكل مشارك، بحد أقصى 36 */
  pool.slice(0, 36).forEach(function (e) {
    var c = document.createElement("span"); c.textContent = e.code || e.name;
    c.style.left = Math.random() * 76 + "%"; c.style.top = Math.random() * 84 + "%";
    c.style.setProperty("--x", (Math.random() * 160 - 80) + "px");
    c.style.setProperty("--y", (Math.random() * 140 - 70) + "px");
    c.style.setProperty("--r", (Math.random() * 140 - 70) + "deg");
    c.style.animationDelay = -Math.random() + "s";
    glass.appendChild(c);
  });

  function alive() {
    if (!over && token === stageToken) return true;
    if (!over) el.remove();
    return false;
  }
  function finish() { if (over) return; over = true; el.remove(); if (token === stageToken) done(); }
  el.querySelector("button").onclick = finish;

  function next() {
    if (!alive()) return;
    var e = picks[i], pz = settings.prizes[i] || settings.prizeDef || "";
    info.textContent = "السحب على الفائز " + (i + 1) + " من " + picks.length + " — الفرص في الصندوق: " + left;
    win.className = "bx-win"; win.innerHTML = ""; el.classList.remove("open");
    el.classList.add("mix");
    var t = 0, dur = i ? 1800 : 4000;
    (function rattle() {
      if (!alive() || t >= dur) return;
      beep(380 + Math.random() * 300, .03, "square", .05);
      t += 130; setTimeout(rattle, 130);
    })();
    setTimeout(function () {
      if (!alive()) return;
      el.classList.remove("mix");
      win.innerHTML = '<small dir="ltr">' + escapeHtml(e.code || "") + "</small><b>" + escapeHtml(e.name) + '</b><small dir="ltr">' + mask(e.num) + "</small>" + (pz ? "<em>🎁 " + escapeHtml(pz) + "</em>" : "");
      win.className = "bx-win out"; el.classList.add("open");
      beep(784, .35, "triangle", .18); beep(1046, .4, "triangle", .14);
      setTimeout(function () { if (alive()) confetti(); }, 500);
      left -= pool.filter(function (x) { return x.num === e.num; }).length;
      setTimeout(function () {
        if (!alive()) return;
        if (++i >= picks.length) return finish();
        next();
      }, 2600);
    }, dur);
  }
  next();
}

function reveal(picks, token, pool) {
  var wb = $("drawBox"); if (wb) wb.remove();
  $("stageCount").classList.add("hidden");
  $("stageTitle").classList.remove("hidden");

  var round = Math.max(maxRound(winners), maxRound(drawLog)) + 1;
  var pz = picks.map(function (e, i) { return settings.prizes[i] || settings.prizeDef || ""; });
  var ranked = picks.map(function (e, i) { return { id: e.id, name: e.name, num: e.num, code: e.code, round: round, rank: i + 1, prize: pz[i] }; });
  ranked.forEach(function (w) { winners.push(w); });
  drawLog.push({ round: round, at: Date.now(), n: ranked.length, winners: ranked.map(function (w) { return { name: w.name, num: w.num, code: w.code, rank: w.rank, prize: w.prize }; }) });
  persistLog(); persistWinners();
  renderWinners(); renderHistory();

  var box = $("stageCards");
  box.innerHTML = picks.map(function (e, i) {
    return '<div class="fcard" style="animation-delay:' + (i * 60) + 'ms"><div class="fin">' +
      '<div class="face back">🎁</div>' +
      '<div class="face front"><span class="rk">' + (i + 1) + "</span><b>" + escapeHtml(e.name) + "</b><small>" + mask(e.num) + "</small>" + (pz[i] ? '<em class="pz">🎁 ' + escapeHtml(pz[i]) + "</em>" : "") + "</div>" +
      "</div></div>";
  }).join("");

  /* العجلة هي الاختيار، لذلك تظهر قائمة الفائزين مباشرة */
  $("stageRoll").classList.add("hidden");
  [].forEach.call(box.children, function (c) { c.classList.add("on"); });
  finish();

  function finish() {
    drawFinished = true;
    mascot.mood("happy", 4000); mascot.say("مبروك للفائزين! 🎉", 3500);
    $("skipBtn").classList.add("hidden");
    $("drawBtn").disabled = false;
    fanfare();
    for (var s = 0; s < 6; s++) {
      setTimeout(function () { burst(Math.random() * window.innerWidth, Math.random() * window.innerHeight * 0.6, 34); }, s * 350);
    }
    confetti();
  }
}

/* ===== التحقق من القسيمة ===== */
function normCode(t) {
  var d = t.replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 1632; }).replace(/\D/g, "");
  return d ? code4(Number(d)) : "";
}
function checkCode() {
  var c = normCode($("vcode").value), box = $("vResult");
  if (!c) { box.innerHTML = '<div class="vres bad">اكتب رقم القسيمة، مثال: ACC-0001</div>'; return; }
  var e = entries.filter(function (x) { return x.code === c; })[0];
  if (!e) { box.innerHTML = '<div class="vres bad">❌ القسيمة <b dir="ltr">' + c + "</b> غير موجودة.</div>"; return; }
  var info = "<b>" + escapeHtml(e.name) + '</b><small dir="ltr">' + c + " · 0" + e.num.slice(3) + "</small>";
  box.innerHTML = e.used
    ? '<div class="vres warn">⚠️ مستخدمة سابقاً (' + regDate({ id: e.usedAt }) + ")" + info + "</div>"
    : '<div class="vres ok">✅ صالحة ولم تُستخدم' + info + '<button class="btn primary" data-use="' + e.id + '">تم الاستخدام</button></div>';
}
$("vBtn").onclick = checkCode;
$("vcode").addEventListener("keydown", function (ev) { if (ev.key === "Enter") checkCode(); });
$("vResult").onclick = function (ev) {
  var id = ev.target.getAttribute("data-use");
  if (!id) return;
  var e = entries.filter(function (x) { return x.id === id; })[0];
  if (!e || e.used) { checkCode(); return; }
  if (!confirm("تأكيد استخدام القسيمة " + e.code + " للزبون " + e.name + "؟ لا يمكن التراجع.")) return;
  e.used = true; e.usedAt = Date.now();
  persist(); render(); checkCode();
  toast("تم تسجيل استخدام " + e.code);
};

/* ===== إعدادات السحب ===== */
function renderDrawUI() {
  WIN_COUNT = settings.count;
  $("winCount").value = settings.count;
  $("prizeDef").value = settings.prizeDef;
  $("drawBtn").textContent = "🎲 سحب " + settings.count + " فائزين";
  var h = "";
  for (var i = 0; i < settings.count; i++) {
    h += '<div><label>المرتبة ' + (i + 1) + '</label><input type="text" data-pz="' + i + '" value="' + escapeHtml(settings.prizes[i] || "") + '" placeholder="مثال: قسيمة 100 ألف"></div>';
  }
  $("prizeList").innerHTML = h;
}
$("winCount").onchange = function () {
  settings.count = Math.min(100, Math.max(1, Math.round(Number(this.value)) || 10));
  persistSet(); renderDrawUI();
};
$("prizeList").onchange = function (ev) {
  var i = ev.target.getAttribute("data-pz");
  if (i === null) return;
  settings.prizes[Number(i)] = ev.target.value.trim(); persistSet();
};
$("prizeDef").onchange = function () { settings.prizeDef = this.value.trim(); persistSet(); };
renderDrawUI();

/* ===== سجل السحوبات ===== */
function renderHistory() {
  $("histCard").classList.toggle("hidden", !drawLog.length);
  $("hcount").textContent = drawLog.length;
  $("histList").innerHTML = drawLog.slice().reverse().map(function (h) {
    return '<details class="hist-item"><summary>السحبة ' + h.round + " · " + regDate({ id: h.at }) + " · " + h.n + " فائز</summary><ol>" +
      h.winners.map(function (w) {
        return "<li>" + escapeHtml(w.name) + ' <span class="chip">' + escapeHtml(w.code || "") + "</span>" + (w.prize ? ' <span class="chip prize">🎁 ' + escapeHtml(w.prize) + "</span>" : "") + "</li>";
      }).join("") + "</ol></details>";
  }).join("");
}
$("clearHistBtn").onclick = function () {
  if (confirm("سيتم مسح سجل السحوبات نهائياً. هل أنت متأكد؟")) { drawLog = []; persistLog(); renderHistory(); }
};
renderHistory();

/* ===== الوضع الليلي ===== */
(function () {
  var SUN_SVG = '<svg class="hi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON_SVG = '<svg class="hi" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var b = $("themeBtn"), root = document.documentElement;
  function set(t) {
    root.setAttribute("data-theme", t);
    b.innerHTML = t === "dark" ? SUN_SVG : MOON_SVG;
    try { localStorage.setItem("draw-theme", t); } catch (e) {}
  }
  set(root.getAttribute("data-theme") || "light");
  var busy = false;
  var PHRASES = {
    dark: ["تدلل المهندس راح يحولها"],
    light: ["تدلل المهندس راح يحولها"]
  };
  var rays = "";
  for (var ra = 0; ra < 360; ra += 30) rays += '<rect x="56" y="3" width="8" height="17" rx="4" fill="#ffb300" transform="rotate(' + ra + ' 60 60)"/>';
  var SUN_CHAR = '<svg class="char" viewBox="0 0 120 120" aria-hidden="true"><g class="rays">' + rays + '</g>' +
    '<circle cx="60" cy="60" r="34" fill="#ffd23f" stroke="#f5a300" stroke-width="3"/>' +
    '<circle cx="38" cy="72" r="6" fill="#ff8f9c" opacity=".75"/><circle cx="82" cy="72" r="6" fill="#ff8f9c" opacity=".75"/>' +
    '<rect x="31" y="47" width="26" height="17" rx="8" fill="#1f1f24"/><rect x="63" y="47" width="26" height="17" rx="8" fill="#1f1f24"/><path d="M57 54h6" stroke="#1f1f24" stroke-width="3"/>' +
    '<path d="M36 52h7M68 52h7" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".6"/>' +
    '<path d="M42 73Q60 94 78 73Z" fill="#fff" stroke="#7a3b00" stroke-width="3" stroke-linejoin="round"/><path d="M52 83Q60 91 68 83Q60 79 52 83Z" fill="#ff6b81"/></svg>';
  var MOON_CHAR = '<svg class="char" viewBox="0 0 120 120" aria-hidden="true">' +
    '<circle cx="60" cy="68" r="36" fill="#f6f2d2" stroke="#d8d29c" stroke-width="3"/>' +
    '<circle cx="82" cy="86" r="6" fill="#e6e1b4"/><circle cx="40" cy="88" r="4" fill="#e6e1b4"/><circle cx="84" cy="60" r="3.5" fill="#e6e1b4"/>' +
    '<path d="M38 68q7 7 14 0M68 68q7 7 14 0" stroke="#444" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<circle cx="36" cy="78" r="5.5" fill="#ff9aa8" opacity=".7"/><circle cx="84" cy="78" r="5.5" fill="#ff9aa8" opacity=".7"/>' +
    '<ellipse class="snore" cx="60" cy="82" rx="5" ry="4.5" fill="#b9787f"/>' +
    '<path d="M27 54Q48 4 98 34L91 55Q62 38 34 61Z" fill="#4f7cff"/><path d="M30 57Q62 40 91 55" stroke="#fff" stroke-width="4" fill="none" opacity=".85"/><circle cx="102" cy="34" r="8" fill="#fff"/></svg>' +
    '<b class="zz z1">Z</b><b class="zz z2">z</b><b class="zz z3">Z</b>';
  var CHAR = { dark: MOON_CHAR, light: SUN_CHAR };
  b.onclick = function () {
    if (busy) return;
    var to = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { set(to); return; }
    busy = true;
    var r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var W = window.innerWidth, H = window.innerHeight;
    var R = Math.max(Math.hypot(cx, cy), Math.hypot(W - cx, cy), Math.hypot(cx, H - cy), Math.hypot(W - cx, H - cy));
    var ph = PHRASES[to][Math.floor(Math.random() * PHRASES[to].length)];
    var fx = document.createElement("div");
    fx.className = "tfx " + to;
    var stars = "";
    if (to === "dark") for (var i = 0; i < 22; i++) stars += '<span class="tstar" style="left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 100).toFixed(1) + '%;animation-delay:' + (Math.random() * 1.2).toFixed(2) + 's"></span>';
    var extra = to === "dark" ? '<i class="shoot"></i>' : '<i class="cloud c1"></i><i class="cloud c2"></i><i class="cloud c3"></i>';
    fx.innerHTML = '<i class="tfx-circle" style="left:' + cx + 'px;top:' + cy + 'px;--k:' + (R / 40 + 1).toFixed(2) + '"></i>' + stars + extra +
      '<div class="tfx-msg"><div class="tfx-ic">' + CHAR[to] + '</div><div class="tfx-txt">' + ph + '</div><small>' + (to === "dark" ? "الوضع الليلي" : "الوضع النهاري") + "</small></div>";
    document.body.appendChild(fx);
    requestAnimationFrame(function () { fx.classList.add("go"); });
    setTimeout(function () { root.classList.add("theming"); set(to); }, 520);
    setTimeout(function () { fx.classList.add("out"); root.classList.remove("theming"); }, 2300);
    setTimeout(function () { fx.remove(); busy = false; }, 2900);
  };
})();

/* ===== تثبيت الصفحة كتطبيق ===== */
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(function () {});
var deferredInstall = null;
window.addEventListener("beforeinstallprompt", function (ev) { ev.preventDefault(); deferredInstall = ev; $("installBtn").classList.remove("hidden"); });
window.addEventListener("appinstalled", function () { $("installBtn").classList.add("hidden"); });
$("installBtn").onclick = function () { if (deferredInstall) { deferredInstall.prompt(); deferredInstall = null; } };

/* ===== تعليمات تثبيت التطبيق على الآيفون ===== */
(function () {
  var ua = navigator.userAgent || "";
  var isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var standalone = window.navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
  if (!isIOS || standalone) return;
  var modal = $("iosModal"), btn = $("installBtn");
  function openIos() { modal.classList.add("show"); }
  function closeIos() { modal.classList.remove("show"); try { localStorage.setItem("ios-install-seen", "1"); } catch (e) {} }
  btn.classList.remove("hidden");
  btn.onclick = openIos;
  $("iosClose").onclick = closeIos;
  modal.addEventListener("click", function (ev) { if (ev.target === modal) closeIos(); });
  /* تظهر التعليمات تلقائياً مرة واحدة بعد تسجيل الدخول */
  var seen = false;
  try { seen = !!localStorage.getItem("ios-install-seen"); } catch (e) {}
  if (!seen) {
    var shown = false;
    var check = function () {
      if (shown || document.body.classList.contains("locked")) return;
      shown = true; obs.disconnect();
      setTimeout(openIos, 1200);
    };
    var obs = new MutationObserver(check);
    obs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    check();
  }
})();

/* ===== المساعد الصغير + اللمسات المرحة ===== */
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
var ADD_PH = ["زين! واحد جديد 💪", "الله يكثّر من أمثالك 🙏", "تدلل، انضاف المشارك 😎", "يا هلا بيه! 🎉", "ضربة معلم! 👏", "واحد ورا واحد... الحمد لله 🤩", "ما قصّرت يا بطل 💙", "سجلناه وبالغالي 😍"];
var TALK = ["هاا شنو تريد؟ 😎", "لا تضغط عليّ هواي، أستحي 🙈", "اشتغل يا وحش، أنا أراقبك 👀", "أكو سحب اليوم؟ 🎁", "تعبت؟ خذ استراحة وشاي ☕", "المهندس يسلّم عليك 😄"];
function avatarColor(name) {
  var P = ["#14b8b0", "#2db4e3", "#8e7cf3", "#f59e0b", "#ef6b73", "#22c55e", "#ec4899", "#0ea5a4"];
  var c = (name || "?").charCodeAt(0) || 0;
  var a = P[c % P.length], b = P[(c + 3) % P.length];
  return "linear-gradient(135deg," + a + "," + b + ")";
}

var mascot = (function () {
  var el = $("mascot"), bub = $("mBubble"), tm, sayT, idleT;
  function set(m) { el.setAttribute("data-mood", m); }
  function say(t, ms) { bub.textContent = t; bub.classList.add("on"); clearTimeout(sayT); sayT = setTimeout(function () { bub.classList.remove("on"); }, ms || 2600); }
  function mood(m, ms) {
    set(m); clearTimeout(tm);
    if (m !== "idle" && m !== "sleep" && m !== "dance") tm = setTimeout(function () { set("idle"); }, ms || 1800);
  }
  function wake() {
    clearTimeout(idleT);
    if (el.getAttribute("data-mood") === "sleep") { mood("wow", 900); say("آآه! نمت شوية 😅", 2200); }
    idleT = setTimeout(function () { set("sleep"); }, 180000);
  }
  ["pointerdown", "keydown", "scroll"].forEach(function (ev) { document.addEventListener(ev, wake, { passive: true }); });
  /* ردود مختلفة عند اللمس المتكرر */
  var ANGRY = ["قلت لك خفف! 😤", "خلاص زعلت! 💢", "إيدك ثقيلة والله! 😠"], taps = 0, tapT;
  el.onclick = function () {
    taps++; clearTimeout(tapT);
    tapT = setTimeout(function () { if (taps >= 4) say("خلاص سامحتك 😌", 2400); taps = 0; }, 5000);
    if (taps === 1) { say(Math.random() < .5 ? "نعم؟" : pick(TALK), 2400); mood("happy", 1300); }
    else if (taps === 2) { say("أنا مشغول 😅", 2200); mood("wow", 900); }
    else if (taps === 3) { say("طيب بس خفف 🙏", 2400); mood("wow", 900); }
    else { say(pick(ANGRY), 2800); mood("angry", 2600); if (taps > 7) taps = 4; }
  };
  wake();

  /* عناصر إضافية: نوتات موسيقية، علامة الغضب، اللافتة */
  var notes = document.createElement("div"); notes.className = "m-notes"; notes.innerHTML = "<i>♪</i><i>♫</i><i>♪</i>"; el.appendChild(notes);
  var rage = document.createElement("span"); rage.className = "m-rage"; rage.textContent = "💢"; el.appendChild(rage);
  var SIGNS = ["أنا في إجازة (كاذب)", "أنتظر الراتب 💸", "الشغل لا يتعب من يلاحقه", "ممنوع الإزعاج... مسموح التشجيع", "على وشك أن أبدأ"], si = 0;
  var sign = document.createElement("div"); sign.className = "m-sign"; sign.textContent = SIGNS[0]; el.appendChild(sign);
  setInterval(function () {
    if (document.hidden) return;
    sign.classList.add("swap");
    setTimeout(function () { si = (si + 1) % SIGNS.length; sign.textContent = SIGNS[si]; sign.classList.remove("swap"); }, 350);
  }, 20000);

  /* عطسة وغناء في أوقات عشوائية */
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, SONGS = ["لا لا لا~ 🎵", "تررم تررم~ 🎶", "هيّا هيّا~ ♪"];
  function dust() {
    var r = el.getBoundingClientRect(), o = document.createElement("div"), cols = ["#b9cbd6", "#8fb3c7", "#d8c9a3", "#e8eef2"], p = "";
    o.className = "okpop"; o.style.left = (r.left + r.width * .8) + "px"; o.style.top = (r.top + r.height * .6) + "px";
    for (var i = 0; i < 12; i++) {
      var a = -0.9 + Math.random() * 1.8, d = 30 + Math.random() * 45;
      p += '<i style="--dx:' + (Math.cos(a) * d).toFixed(0) + 'px;--dy:' + (Math.sin(a) * d * .7).toFixed(0) + 'px;width:5px;height:5px;border-radius:50%;background:' + cols[i % 4] + '"></i>';
    }
    o.innerHTML = p; document.body.appendChild(o); setTimeout(function () { o.remove(); }, 1200);
  }
  function sneeze() { mood("sneeze", 1700); setTimeout(function () { dust(); say("عفواً! الغبار جاء من الإحصائيات 🤧", 3400); }, 750); }
  function sing() { mood("sing", 5200); say(pick(SONGS), 3400); }
  function later() {
    setTimeout(function () {
      if (!document.hidden && !document.body.classList.contains("locked") && el.getAttribute("data-mood") === "idle" && !bub.classList.contains("on")) (Math.random() < .5 ? sneeze : sing)();
      later();
    }, 30000 + Math.random() * 40000);
  }
  if (!reduce) later();
  /* العينان تتبعان الإصبع أو المؤشر */
  var lookRaf = 0, lookT, px = 0, py = 0;
  function look() {
    lookRaf = 0;
    var r = el.getBoundingClientRect(), dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160) * 4.5;
    el.style.setProperty("--ex", (dx / d * k).toFixed(2) + "px"); el.style.setProperty("--ey", (dy / d * k).toFixed(2) + "px");
    clearTimeout(lookT); lookT = setTimeout(function () { el.style.setProperty("--ex", "0px"); el.style.setProperty("--ey", "0px"); }, 3500);
  }
  function track(ev) { if (reduce) return; px = ev.clientX; py = ev.clientY; if (!lookRaf) lookRaf = requestAnimationFrame(look); }
  document.addEventListener("pointermove", track, { passive: true });
  document.addEventListener("pointerdown", track, { passive: true });

  /* عناصر: اليدان على العينين، دمعة، إصبع يشير، يد البقشيش */
  var cover = document.createElement("div"); cover.className = "m-cover"; cover.innerHTML = "<i></i><i></i>"; el.appendChild(cover);
  [["m-tear", "💧"], ["m-point", "☝️"], ["m-tip", "🤲"]].forEach(function (a) {
    var s = document.createElement("span"); s.className = a[0]; s.textContent = a[1]; el.appendChild(s);
  });

  /* خائف عند الحذف، حزين بعده */
  function fear() { mood("shy", 7000); say("لا أنظر! أخبرني عندما ينتهي 🙈", 6500); }
  function calm() { mood("idle"); }
  function farewell() { mood("sad", 3800); say("وداعاً يا سجل... كنت عزيزاً علينا 😢", 3800); }
  /* يشير إلى الحقل الفارغ */
  function nudge(field, text) {
    mood("think", 2800); say(text, 3200);
    field.classList.remove("m-nudge"); void field.offsetWidth; field.classList.add("m-nudge");
    setTimeout(function () { field.classList.remove("m-nudge"); }, 1600);
  }
  /* يطلب بقشيشاً */
  function tip() { mood("tip", 4200); say("عمولة بسيطة؟ ابتسامة تكفي 😄", 4200); }
  return { mood: mood, say: say, fear: fear, calm: calm, farewell: farewell, nudge: nudge, tip: tip };
})();

/* تعليقات المساعد على الأسماء أثناء الكتابة */
(function () {
  var C = ["اسم جميل! 😍", "هل هذا ابن خال المدير؟ 🤫", "اسم يليق بزبون مهم 👌", "أعرف شخصاً بنفس الاسم... وكان ظريفاً 😄", "مممم... اسم مشبوه بالجمال 🧐"], t, last = 0, lastVal = "";
  nameEl.addEventListener("input", function () {
    clearTimeout(t);
    t = setTimeout(function () {
      var v = nameEl.value.trim();
      if (v.length < 4 || v === lastVal || Date.now() - last < 15000 || Math.random() > .7) return;
      lastVal = v; last = Date.now(); mascot.say(pick(C), 3000); mascot.mood("happy", 1200);
    }, 1400);
  });
})();

/* زر "لا تضغط" في ذيل الصفحة */
(function () {
  var foot = document.querySelector(".foot"); if (!foot) return;
  var b = document.createElement("button"); b.type = "button"; b.className = "nopress"; b.textContent = "لا تضغط"; foot.appendChild(b);
  b.onclick = function () {
    var box = document.createElement("div"), cols = ["#14b8b0", "#2db4e3", "#ffd166", "#ff8fab", "#8e7cf3", "#22c55e"], p = "";
    box.className = "nofall";
    for (var i = 0; i < 70; i++) {
      p += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + cols[i % cols.length] + ';animation-duration:' + (2.2 + Math.random() * 2).toFixed(2) + 's;animation-delay:' + (Math.random() * .8).toFixed(2) + 's;--r:' + Math.round(240 + Math.random() * 480) + 'deg;--s:' + Math.round(-40 + Math.random() * 80) + 'px"></i>';
    }
    box.innerHTML = p; document.body.appendChild(box); setTimeout(function () { box.remove(); }, 5200);
    toast("قلت لك لا تضغط! 😤", "err"); mascot.mood("wow", 1500); mascot.say("أنا حذّرتك! 🙄", 2600);
  };
})();

/* علامة نجاح مع رذاذ قصاصات عند الإضافة */
function okAnim() {
  var r = saveBtn.getBoundingClientRect(), o = document.createElement("div");
  o.className = "okpop"; o.style.left = (r.left + r.width / 2) + "px"; o.style.top = (r.top + r.height / 2) + "px";
  var cols = ["#14b8b0", "#2db4e3", "#ffd166", "#ff8fab", "#8e7cf3"], p = "";
  for (var i = 0; i < 14; i++) {
    var a = (i / 14) * 6.283, d = 46 + Math.random() * 30;
    p += '<i style="--dx:' + (Math.cos(a) * d).toFixed(0) + 'px;--dy:' + (Math.sin(a) * d).toFixed(0) + 'px;background:' + cols[i % 5] + '"></i>';
  }
  o.innerHTML = '<svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="23"/><path d="M15 27l8 8 14-16"/></svg>' + p;
  document.body.appendChild(o);
  setTimeout(function () { o.remove(); }, 1300);
}

/* شخصية شاشة الدخول: تغطي عينيها عند كتابة كلمة المرور */
(function () {
  var pal = $("authPal"), pass = $("authPass");
  function upd() { pal.classList.toggle("cover", document.activeElement === pass && pass.type === "password"); }
  pass.addEventListener("focus", upd); pass.addEventListener("blur", upd);
  $("pwToggle").addEventListener("click", function () { setTimeout(upd, 0); });
  $("authUser").addEventListener("input", function () { pal.classList.add("look"); setTimeout(function () { pal.classList.remove("look"); }, 700); });
})();

/* السر المخفي: ضغطة واحدة على الشعار */
(function () {
  var logo = document.querySelector(".hero .logo");
  logo.style.cursor = "pointer";
  logo.addEventListener("click", function () {
    if (!document.querySelector(".secret-msg")) secretShow(); /* لا تتكرر وهي ظاهرة */
  });
  function secretShow() {
    var cv = document.createElement("canvas"), box = document.createElement("div");
    cv.className = "secret-fx"; cv.width = innerWidth; cv.height = innerHeight;
    box.className = "secret-msg"; box.innerHTML = "<b>🎉 اكتشفت السر!</b><span>تدلل... المهندس يرسل لك تحياته 💙</span><small>كلمات · مصدر ثقتكم</small>";
    document.body.appendChild(cv); document.body.appendChild(box);
    mascot.mood("happy", 5000); mascot.say("برافو! لقطتني 😎", 4000);
    var ctx = cv.getContext("2d"), parts = [], cols = ["#7fd0f5", "#14b8b0", "#ffd166", "#fff", "#ff8fab", "#b69cff"], t0 = Date.now();
    function boom() {
      var x = innerWidth * (.15 + Math.random() * .7), y = innerHeight * (.12 + Math.random() * .4), c = cols[Math.floor(Math.random() * cols.length)];
      for (var i = 0; i < 46; i++) { var a = Math.random() * 6.283, s = 1.5 + Math.random() * 5; parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, c: c }); }
    }
    var bt = setInterval(boom, 380); boom();
    (function loop() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      parts = parts.filter(function (p) { return p.l > 0; });
      parts.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.vy += .07; p.vx *= .985; p.l -= .013; ctx.globalAlpha = Math.max(p.l, 0); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, 6.283); ctx.fill(); });
      if (Date.now() - t0 < 4200 || parts.length) requestAnimationFrame(loop);
      else { cv.remove(); }
    })();
    setTimeout(function () { clearInterval(bt); }, 3600);
    setTimeout(function () { box.classList.add("out"); }, 4200);
    setTimeout(function () { box.remove(); }, 4800);
  }
})();

/* ===== قسيمة بشكل تذكرة (صورة قابلة للحفظ والمشاركة) ===== */
var tkCanvas = null, tkName = "", tkText = "";
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function drawTicket(e) {
  var W = 1000, H = 600, S = 2, cv = document.createElement("canvas");
  cv.width = W * S; cv.height = H * S;
  var c = cv.getContext("2d"); c.scale(S, S);
  var F = '"Tajawal","Cairo","Segoe UI",Tahoma,sans-serif';
  var g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#2db4e3"); g.addColorStop(1, "#14b8b0");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = "rgba(255,255,255,.14)";
  for (var x = 14; x < W; x += 30) for (var y = 14; y < H; y += 30) { c.beginPath(); c.arc(x, y, 1.6, 0, 6.283); c.fill(); }
  /* جسم التذكرة مع الحواف المثقّبة */
  var L = document.createElement("canvas"); L.width = W * S; L.height = H * S;
  var t = L.getContext("2d"); t.scale(S, S);
  var X0 = 50, Y0 = 50, TW = W - 100, TH = H - 100, SEP = Y0 + 292;
  t.fillStyle = "#fff"; rr(t, X0, Y0, TW, TH, 30); t.fill();
  t.globalCompositeOperation = "destination-out";
  [X0, X0 + TW].forEach(function (nx) { t.beginPath(); t.arc(nx, SEP, 26, 0, 6.283); t.fill(); });
  c.save(); c.shadowColor = "rgba(0,40,70,.35)"; c.shadowBlur = 36; c.shadowOffsetY = 12; c.drawImage(L, 0, 0, W, H); c.restore();
  /* الشعار */
  var lg = document.querySelector(".hero .logo");
  if (lg && lg.naturalWidth) { var lw = 190, lh = lw * lg.naturalHeight / lg.naturalWidth; c.drawImage(lg, X0 + TW - lw - 44, Y0 + 30, lw, lh); }
  /* العنوان والاسم */
  c.direction = "rtl"; c.textAlign = "right";
  c.fillStyle = "#14b8b0"; c.font = "800 26px " + F; c.fillText("قسيمة سحب · قسم الإكسسوارات", X0 + TW - 44, Y0 + 150);
  c.fillStyle = "#4a4a4a"; var fs = 60; c.font = "800 " + fs + "px " + F;
  while (c.measureText(e.name).width > TW - 90 && fs > 28) { fs -= 2; c.font = "800 " + fs + "px " + F; }
  c.fillText(e.name, X0 + TW - 44, Y0 + 225);
  c.fillStyle = "#7a8b94"; c.font = "600 24px " + F; c.direction = "ltr"; c.textAlign = "left";
  c.fillText(mask(e.num), X0 + 44, Y0 + 225);
  /* خط التقطيع */
  c.setLineDash([12, 10]); c.lineWidth = 3; c.strokeStyle = "#b9d6e2";
  c.beginPath(); c.moveTo(X0 + 40, SEP); c.lineTo(X0 + TW - 40, SEP); c.stroke(); c.setLineDash([]);
  /* الكود */
  c.direction = "rtl"; c.textAlign = "center"; c.fillStyle = "#7a8b94"; c.font = "700 24px " + F;
  c.fillText("رقم القسيمة", W / 2, SEP + 52);
  c.direction = "ltr"; c.fillStyle = "#1b8fb8"; c.font = "800 104px " + F;
  if ("letterSpacing" in c) c.letterSpacing = "6px";
  c.fillText(e.code || "", W / 2, SEP + 160);
  if ("letterSpacing" in c) c.letterSpacing = "0px";
  c.direction = "rtl"; c.fillStyle = "#9fb3bd"; c.font = "600 21px " + F;
  c.fillText("كلمات · مصدر ثقتكم", W / 2, Y0 + TH - 26);
  var times = timesOf(e.num);
  if (times > 1) {
    c.direction = "rtl"; c.textAlign = "center";
    c.fillStyle = "#fff3cf"; rr(c, X0 + 26, SEP + 68, 160, 100, 18); c.fill();
    c.fillStyle = "#8a5a00"; c.font = "700 24px " + F; c.fillText("مشارك", X0 + 106, SEP + 104);
    c.font = "800 36px " + F; c.fillText(timesText(times), X0 + 106, SEP + 148);
  }
  if (e.used) {
    c.save(); c.translate(X0 + 185, Y0 + 100); c.rotate(-0.16);
    c.strokeStyle = "#e0524a"; c.fillStyle = "#e0524a"; c.lineWidth = 6; rr(c, -110, -38, 220, 76, 14); c.stroke();
    c.textAlign = "center"; c.font = "800 40px " + F; c.fillText("مستخدمة", 0, 14); c.restore();
  }
  return cv;
}
/* ===== ختم شعار الشركة على القسيمة ===== */
function drawStamp() {
  var lg = document.querySelector(".hero .logo");
  if (!lg || !lg.naturalWidth) return null;
  var D = 170, S = 2, cv = document.createElement("canvas");
  cv.width = cv.height = D * S;
  var c = cv.getContext("2d"); c.scale(S, S); c.translate(D / 2, D / 2);
  c.strokeStyle = "#1b8fb8";
  [[80, 6], [69, 2]].forEach(function (r) { c.lineWidth = r[1]; c.beginPath(); c.arc(0, 0, r[0], 0, 6.283); c.stroke(); });
  c.lineWidth = 3; c.setLineDash([2, 7]); c.beginPath(); c.arc(0, 0, 74.5, 0, 6.283); c.stroke(); c.setLineDash([]);
  var w = 120, h = w * lg.naturalHeight / lg.naturalWidth;
  c.drawImage(lg, -w / 2, -h / 2, w, h);
  return cv;
}
function showStamp(stamp) {
  var wrap = $("tkImg").parentNode;
  if (!wrap.classList.contains("tk-paper")) {
    wrap = document.createElement("div"); wrap.className = "tk-paper";
    $("tkImg").parentNode.insertBefore(wrap, $("tkImg"));
    wrap.appendChild($("tkImg"));
    var im = document.createElement("img"); im.className = "tk-stamp"; im.alt = "ختم الشركة";
    wrap.appendChild(im);
  }
  var el = wrap.querySelector(".tk-stamp");
  wrap.classList.remove("stamping");
  el.hidden = !stamp;
  if (!stamp) return;
  el.src = stamp.toDataURL("image/png");
  void wrap.offsetWidth; /* إعادة تشغيل الحركة في كل مرة */
  wrap.classList.add("stamping");
}
function canShareImage() {
  try { return !!navigator.canShare && navigator.canShare({ files: [new File([""], "t.png", { type: "image/png" })] }); } catch (e) { return false; }
}
function openTicket(e, after) {
  tkText = msgFor(e);
  var show = function () {
    tkCanvas = drawTicket(e); tkName = "kalimat-" + (e.code || "ticket") + ".png";
    $("tkImg").src = tkCanvas.toDataURL("image/png");
    /* المعاينة بدون ختم ليظهر بالحركة، والصورة المحفوظة/المشاركة تحتويه */
    var stamp = drawStamp();
    showStamp(stamp);
    if (stamp) { var c = tkCanvas.getContext("2d"); c.save(); c.setTransform(2, 0, 0, 2, 0, 0); c.translate(845, 440); c.rotate(-0.21); c.globalAlpha = .92; c.drawImage(stamp, -85, -85, 170, 170); c.restore(); }
    $("tkShare").classList.toggle("hidden", !navigator.share);
    $("tkModal").classList.add("on");
    if (after) after();
  };
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load("800 40px Tajawal"), document.fonts.load("600 20px Tajawal")]).then(show, show); else show();
}
function tkDownload() { var a = document.createElement("a"); a.href = tkCanvas.toDataURL("image/png"); a.download = tkName; document.body.appendChild(a); a.click(); a.remove(); }
$("tkSave").onclick = tkDownload;
function shareTicket() {
  tkCanvas.toBlob(function (b) {
    var f = new File([b], tkName, { type: "image/png" });
    if (!canShareImage()) { tkDownload(); return; }
    /* نسخة من النص احتياطاً إن أسقطه التطبيق المستقبِل */
    if (navigator.clipboard) navigator.clipboard.writeText(tkText).catch(function () {});
    navigator.share({ files: [f], text: tkText }).catch(function (err) {
      if (err && err.name === "NotAllowedError") toast("اضغط زر المشاركة لإرسال القسيمة", "err");
    });
  }, "image/png");
}
$("tkShare").onclick = shareTicket;
function closeTicket() { $("tkModal").classList.remove("on"); }
$("tkClose").onclick = closeTicket;
$("tkModal").addEventListener("click", function (ev) { if (ev.target === this) closeTicket(); });

/* ===== ترحيب شخصي بعد الدخول ===== */
var who = "", greeted = false;
function sprayAt(x, y) {
  var o = document.createElement("div"); o.className = "okpop"; o.style.left = x + "px"; o.style.top = y + "px";
  var cols = ["#14b8b0", "#2db4e3", "#ffd166", "#ff8fab", "#8e7cf3"], p = "";
  for (var i = 0; i < 16; i++) { var a = (i / 16) * 6.283, d = 50 + Math.random() * 40; p += '<i style="--dx:' + (Math.cos(a) * d).toFixed(0) + 'px;--dy:' + (Math.sin(a) * d - 20).toFixed(0) + 'px;background:' + cols[i % 5] + '"></i>'; }
  o.innerHTML = p; document.body.appendChild(o); setTimeout(function () { o.remove(); }, 1200);
}
function greet() {
  if (greeted) return; greeted = true;
  var local = (who.split("@")[0] || "").toLowerCase(), nm = local;
  try { for (var k in USER_ALIASES) if (USER_ALIASES[k] === local) nm = k; } catch (e) {}
  setTimeout(function () {
    mascot.mood("wave", 3600); mascot.say("أهلاً يا " + (nm || "صديقي") + " 👋", 3600);
    var r = $("mascot").getBoundingClientRect(); sprayAt(r.left + r.width / 2, r.top + r.height / 2);
  }, 900);
}

/* ===== سحب للأسفل للتحديث (المساعد يشدّ الصفحة) ===== */
(function () {
  var hero = document.querySelector(".hero"), wrap = document.querySelector(".wrap");
  var ptr = document.createElement("div"); ptr.className = "ptr";
  ptr.innerHTML = '<div class="mascot ptr-m" data-mood="idle"></div><span>اسحب للتحديث</span>';
  ptr.firstChild.appendChild($("mascot").querySelector("svg").cloneNode(true));
  document.body.appendChild(ptr);
  var pm = ptr.firstChild, tx = ptr.lastChild, y0 = 0, pulling = false, dy = 0, busy = false, TH = 64;
  function apply(v) { ptr.style.transform = "translateY(" + (v - 86) + "px)"; hero.style.translate = wrap.style.translate = "0 " + (v * .55) + "px"; }
  function snap(on) { [ptr, hero, wrap].forEach(function (e) { e.classList.toggle("snap", on); }); }
  document.addEventListener("touchstart", function (ev) {
    if (busy || window.scrollY > 0 || ev.touches.length !== 1) return;
    if (document.body.classList.contains("locked") || document.querySelector(".stage.on,.tk-modal.on,.ios-modal.show")) return;
    if (ev.target.closest && ev.target.closest("textarea,input")) return;
    y0 = ev.touches[0].clientY; pulling = true; dy = 0; snap(false);
  }, { passive: true });
  document.addEventListener("touchmove", function (ev) {
    if (!pulling) return;
    var d = ev.touches[0].clientY - y0;
    if (d <= 0 || window.scrollY > 0) { if (dy > 0) { dy = 0; apply(0); } return; }
    if (ev.cancelable) ev.preventDefault();
    dy = Math.min(d * .5, 130); apply(dy);
    var ready = dy >= TH; pm.setAttribute("data-mood", ready ? "wow" : "idle"); tx.textContent = ready ? "أفلت للتحديث! 😮" : "اسحب للتحديث";
  }, { passive: false });
  function end() {
    if (!pulling) return; pulling = false; snap(true);
    if (dy >= TH) { busy = true; pm.setAttribute("data-mood", "happy"); tx.textContent = "جاري التحديث... 🔄"; apply(70); setTimeout(function () { location.reload(); }, 700); }
    else { apply(0); setTimeout(function () { hero.style.translate = wrap.style.translate = ""; }, 380); }
  }
  document.addEventListener("touchend", end); document.addEventListener("touchcancel", end);
})();