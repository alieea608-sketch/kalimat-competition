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
function cloudPush(name, arr, keyFn) {
  if (!cloudReady) return;
  var cur = {}, prev = lastSnap[name], upd = {};
  arr.forEach(function (x) { cur[keyFn(x)] = x; });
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
    return '<div class="item' + (e.id === flashId ? " flash" : "") + '" style="animation-delay:' + (Math.min(i, 12) * 45) + 'ms">' +
      '<div class="avatar">' + escapeHtml(e.name.charAt(0)) + "</div>" +
      '<div class="info"><b>' + escapeHtml(e.name) + "</b><small>+" + e.num + '</small> <span class="net ' + network(e.num) + '">' + NET_LABEL[network(e.num)] + '</span> <span class="chip' + (e.used ? " used" : "") + '">' + e.code + (e.used ? " · مستخدمة" : "") + "</span></div>" +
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

function doSave(sendWa) {
  var name = nameEl.value.trim();
  var num = normalizePhone(phoneEl.value);

  if (!name) { errorEl.textContent = "الرجاء كتابة اسم الزبون."; return; }
  if (!num) { errorEl.textContent = "رقم الهاتف غير صحيح. مثال: 07701234567"; return; }
  var dup = entries.filter(function (e) { return e.num === num && e.id !== editingId; })[0];
  if (dup) {
    errorEl.innerHTML = "هذا الرقم مسجل مسبقاً باسم <b>" + escapeHtml(dup.name) + "</b> · الكود: <b dir=\"ltr\">" + escapeHtml(dup.code || "") + "</b>" + (dup.used ? " (القسيمة مستخدمة)" : "") +
      ' <button type="button" class="dup-btn" id="dupShow" data-num="' + dup.num.slice(3) + '">عرضه في القائمة</button>';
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
      toast("تمت إضافة " + name + " · " + ne.code);
      if (sendWa) openWhatsApp(num, msgFor(ne));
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

/* ===== أزرار القائمة ===== */
$("list").onclick = function (ev) {
  var act = ev.target.getAttribute("data-act");
  var id = ev.target.getAttribute("data-id");
  if (!act) return;
  var item = entries.filter(function (e) { return e.id === id; })[0];
  if (!item) return;

  if (act === "wa") openWhatsApp(item.num, msgFor(item));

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
    if (confirm("هل تريد حذف \"" + item.name + "\" من القائمة؟")) {
      var row = ev.target.closest(".item");
      if (row) row.classList.add("removing");
      setTimeout(function () {
        entries = entries.filter(function (e) { return e.id !== id; });
        if (editingId === id) resetForm();
        persist(); render();
        toast("تم حذف المشارك");
      }, 320);
    }
  }
};

$("search").oninput = render;

/* ===== السحب والنسخ ===== */
$("drawBtn").onclick = function () {
  var pool = entries.filter(function (e) {
    return !winners.some(function (w) { return w.id === e.id || w.num === e.num; });
  });
  if (!pool.length) {
    alert(winners.length ? "لا يوجد مشاركون مؤهلون، فجميع المسجلين فازوا سابقاً." : "لا يوجد مشاركون في القائمة.");
    return;
  }
  var n = Math.min(WIN_COUNT, pool.length);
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
  var date = new Date().toLocaleDateString("ar-IQ", { year: "numeric", month: "long", day: "numeric" });
  var rows = list.map(function (e, i) {
    return "<tr><td class=\"c\">" + (i + 1) + "</td><td>" + escapeHtml(e.name) +
           "</td><td class=\"ph\">0" + e.num.slice(3) + "</td>" + (col ? "<td>" + escapeHtml(col[1](e) || "") + "</td>" : "") + "<td></td></tr>";
  }).join("");

  $("printArea").innerHTML =
    '<div class="p-head"><img src="' + document.querySelector(".logo").src + '" alt=""><div><h1>قسم الإكسسوارات</h1>' +
    "<p>شركة كلمات المصطفى للاتصالات</p></div></div>" +
    '<div class="p-title">' + title + '</div>' +
    '<div class="p-meta"><span>التاريخ: ' + date + "</span><span>" + label + ": " + list.length + "</span></div>" +
    '<table><thead><tr><th class="c">#</th><th>الاسم</th><th>رقم الهاتف</th>' + (col ? "<th>" + col[0] + "</th>" : "") + '<th>ملاحظات</th></tr></thead><tbody>' +
    rows + "</tbody></table>" +
    '<div class="p-foot">كلمات · مصدر ثقتكم</div>';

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
        var ex = entries.filter(function (x) { return x.num === e.num; })[0];
        if (ex) { if (e.used && !ex.used) { ex.used = true; ex.usedAt = e.usedAt || Date.now(); } return; }
        var id = String(e.id || Date.now());
        while (entries.some(function (x) { return x.id === id; })) id = String(Number(id) + 1);
        var cd = e.code && !entries.some(function (x) { return x.code === e.code; }) ? String(e.code) : nextCode();
        bumpSeq(cd);
        entries.push({ id: id, name: String(e.name), num: String(e.num), code: cd, used: !!e.used, usedAt: e.usedAt || 0 });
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
  var pRows = [["#", "الاسم", "رقم الهاتف", "الشبكة", "تاريخ التسجيل", "فائز", "رقم القسيمة", "حالة القسيمة", "تاريخ الاستخدام"]].concat(
    entries.map(function (e, i) {
      return [i + 1, e.name, "0" + e.num.slice(3), NET_NAMES[network(e.num)], regDate(e), isWin(e.num) ? "نعم" : "", e.code, e.used ? "مستخدمة" : "غير مستخدمة", e.used ? regDate({ id: e.usedAt }) : ""];
    }));
  var wRows = [["#", "الاسم", "رقم الهاتف", "السحبة", "الترتيب", "الجائزة", "رقم القسيمة", "تم الإشعار"]].concat(
    winners.map(function (w, i) {
      return [i + 1, w.name, "0" + w.num.slice(3), w.round, w.rank || "", w.prize || "", w.code || "", w.notified ? "نعم" : ""];
    }));

  if (window.XLSX) {
    var wb = XLSX.utils.book_new();
    wb.Workbook = { Views: [{ RTL: true }] };
    var s1 = XLSX.utils.aoa_to_sheet(pRows);
    s1["!cols"] = [{ wch: 5 }, { wch: 26 }, { wch: 16 }, { wch: 12 }, { wch: 18 }, { wch: 8 }, { wch: 12 }, { wch: 14 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, s1, "المشاركون");
    if (winners.length) {
      var s2 = XLSX.utils.aoa_to_sheet(wRows);
      s2["!cols"] = [{ wch: 5 }, { wch: 26 }, { wch: 16 }, { wch: 10 }, { wch: 8 }, { wch: 22 }, { wch: 12 }, { wch: 12 }];
      XLSX.utils.book_append_sheet(wb, s2, "الفائزون");
    }
    if (drawLog.length) {
      var s3 = XLSX.utils.aoa_to_sheet([["السحبة", "التاريخ", "عدد الفائزين", "الفائزون"]].concat(drawLog.map(function (hh) {
        return [hh.round, regDate({ id: hh.at }), hh.n, hh.winners.map(function (w) { return w.rank + ". " + w.name + (w.prize ? " (" + w.prize + ")" : ""); }).join(" | ")];
      })));
      s3["!cols"] = [{ wch: 8 }, { wch: 18 }, { wch: 12 }, { wch: 90 }];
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
if (auth) auth.onAuthStateChanged(function (u) { if (u) { unlock(); startSync(); } else document.body.classList.add("locked"); });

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
    lastSnap.entries = v;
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
    lastSnap.winners = sn.val() || {};
    winners = vals(lastSnap.winners).sort(function (a, b) { return (a.round - b.round) || ((a.rank || 0) - (b.rank || 0)); });
    cache(WIN_KEY, winners); renderWinners();
  });
  db.ref("log").on("value", function (sn) {
    lastSnap.log = sn.val() || {};
    drawLog = vals(lastSnap.log).sort(function (a, b) { return a.at - b.at; });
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
var stageToken = 0;
function mask(num) { var l = "0" + num.slice(3); return l.slice(0, 4) + " *** " + l.slice(-3); }

function closeStage() {
  stageToken++;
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
  var token = ++stageToken;
  for (var i = pool.length - 1; i > 0; i--) {
    var k = Math.floor(Math.random() * (i + 1)), t = pool[i]; pool[i] = pool[k]; pool[k] = t;
  }
  var picks = pool.slice(0, n);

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
    else setTimeout(function () { if (token === stageToken) reveal(picks, token, pool); }, 800);
  })();
}

function reveal(picks, token, pool) {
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

  var cards = box.children, k = 0, skipped = false;
  var n = picks.length;
  var maxD = n <= 3 ? 380 : n <= 10 ? 230 : 130;        /* كلما قلّ العدد طال التشويق */
  var lockWait = n <= 3 ? 850 : n <= 10 ? 550 : 280;
  var gap = n <= 10 ? 650 : 380;
  $("skipBtn").classList.remove("hidden");
  $("skipBtn").onclick = function () {
    skipped = true;
    $("stageRoll").classList.add("hidden");
    while (k < cards.length) { cards[k].classList.add("on"); k++; }
  };

  /* دوران الأسماء: يبدأ سريعاً ثم يتباطأ حتى يستقر على الفائز */
  function spin(idx, done) {
    var roll = $("stageRoll"), nm = $("rollName");
    roll.classList.remove("hidden", "lock");
    $("rollLabel").textContent = "المرتبة " + (idx + 1) + " من " + n;
    $("rollSub").textContent = pz[idx] ? "🎁 " + pz[idx] : "";
    var d = 45, last = "";
    (function tick() {
      if (token !== stageToken) return;
      if (skipped) { done(); return; }
      if (d >= maxD) {
        nm.textContent = picks[idx].name; nm.classList.remove("tick");
        roll.classList.add("lock");
        beep(784, 0.35, "triangle", 0.18); beep(1046, 0.4, "triangle", 0.14);
        setTimeout(done, lockWait);
        return;
      }
      var nme = last;
      for (var g = 0; g < 6 && nme === last; g++) nme = pool[Math.floor(Math.random() * pool.length)].name;
      last = nme;
      nm.textContent = nme;
      nm.classList.remove("tick"); void nm.offsetWidth; nm.classList.add("tick");
      beep(620 + (1 - d / maxD) * 500, 0.05, "square", 0.04);
      d *= 1.17;
      setTimeout(tick, d);
    })();
  }

  (function next() {
    if (token !== stageToken) return;
    if (k >= cards.length) { $("stageRoll").classList.add("hidden"); finish(); return; }
    var idx = k;
    spin(idx, function () {
      if (token !== stageToken) return;
      if (skipped || k !== idx) { next(); return; }
      var c = cards[k];
      c.classList.add("on");
      beep(520 + k * 60, 0.3, "triangle", 0.16);
      var r = c.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, 34);
      k++;
      setTimeout(next, gap);
    });
  })();

  function finish() {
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
  b.onclick = function () {
    root.classList.add("theming");
    set(root.getAttribute("data-theme") === "dark" ? "light" : "dark");
    setTimeout(function () { root.classList.remove("theming"); }, 500);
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