:root {
  --sky: #7fd0f5;
  --sky-soft: #e8f7fe;
  --teal: #14b8b0;
  --teal-dark: #0e8f8a;
  --ink: #12323f;
  --muted: #5f7f8c;
  --line: #d3ebf3;
  --white: #ffffff;
  --danger: #e0524a;
  --radius: 16px;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  font-family: "Tajawal", "Segoe UI", Tahoma, Arial, sans-serif;
  color: var(--ink);
  background: linear-gradient(180deg, var(--sky-soft) 0%, #f7fdfd 100%);
  min-height: 100vh;
  line-height: 1.7;
}

/* ===== Header ===== */
.hero {
  background: linear-gradient(135deg, var(--sky) 0%, var(--teal) 100%);
  color: var(--white);
  padding: 28px 16px 70px;
  border-radius: 0 0 36px 36px;
  box-shadow: 0 10px 30px rgba(20, 184, 176, .25);
}
.hero-inner {
  max-width: 760px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  gap: 16px;
}
.logo {
  width: 150px;
  height: 88px;
  border-radius: 20px;
  background: var(--white);
  padding: 8px;
  object-fit: contain;
  box-shadow: 0 6px 18px rgba(0, 0, 0, .15);
}
.hero h1 { margin: 0; font-size: 30px; font-weight: 800; }
.hero p { margin: 2px 0 0; opacity: .95; font-size: 15px; }

/* ===== Layout ===== */
.wrap {
  max-width: 760px;
  margin: -44px auto 0;
  padding: 0 16px 30px;
}
.card {
  background: var(--white);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 22px;
  margin-bottom: 18px;
  box-shadow: 0 8px 24px rgba(18, 50, 63, .07);
}
.card h2 { margin: 0 0 14px; font-size: 20px; color: var(--teal-dark); }

/* ===== Form ===== */
.field { margin-bottom: 12px; }
label { display: block; font-weight: 700; margin-bottom: 5px; font-size: 14px; }
input, textarea {
  width: 100%;
  font: inherit;
  padding: 12px 14px;
  border: 2px solid var(--line);
  border-radius: 12px;
  background: var(--sky-soft);
  color: var(--ink);
  transition: border-color .15s, box-shadow .15s, background .15s;
}
input:focus, textarea:focus {
  outline: none;
  border-color: var(--teal);
  background: var(--white);
  box-shadow: 0 0 0 4px rgba(20, 184, 176, .15);
}
input[type="tel"] { text-align: right; }
.error { color: var(--danger); min-height: 22px; margin: 6px 0; font-size: 14px; font-weight: 500; }

/* ===== Buttons ===== */
.btns { display: flex; gap: 10px; flex-wrap: wrap; }
.btn {
  font: inherit;
  font-weight: 700;
  border: 0;
  border-radius: 12px;
  padding: 11px 18px;
  cursor: pointer;
  transition: transform .1s, box-shadow .15s, background .15s;
}
.btn:active { transform: scale(.97); }
.primary {
  background: linear-gradient(135deg, var(--teal), var(--sky));
  color: var(--white);
  flex: 1;
  padding: 14px;
  font-size: 16px;
  box-shadow: 0 8px 18px rgba(20, 184, 176, .3);
}
.primary:hover { box-shadow: 0 10px 22px rgba(20, 184, 176, .4); }
.ghost { background: var(--white); border: 2px solid var(--line); color: var(--muted); }
.soft { background: var(--sky-soft); color: var(--teal-dark); }
.soft:hover { background: #d5f0fb; }
.accent { background: var(--teal); color: var(--white); }
.accent:hover { background: var(--teal-dark); }
.hidden { display: none; }

.msg-box { margin-top: 14px; color: var(--muted); }
.msg-box summary { cursor: pointer; font-weight: 500; }
.msg-box textarea { margin-top: 8px; resize: vertical; }

/* ===== List ===== */
.list-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 10px; }
.list-head h2 { margin: 0; }
.badge {
  display: inline-block;
  background: var(--teal);
  color: var(--white);
  border-radius: 999px;
  padding: 0 12px;
  font-size: 15px;
  margin-right: 6px;
}
.tools { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.tools input { width: 190px; padding: 9px 12px; }

.item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 8px;
  border-top: 1px solid var(--line);
}
.avatar {
  width: 42px; height: 42px;
  flex: none;
  border-radius: 50%;
  display: grid; place-items: center;
  font-weight: 800;
  color: var(--white);
  background: linear-gradient(135deg, var(--sky), var(--teal));
}
.info { flex: 1; min-width: 0; }
.info b { display: block; }
.info small { color: var(--muted); direction: ltr; unicode-bidi: embed; }
.acts { display: flex; gap: 6px; }
.icon {
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  border: 0;
  border-radius: 10px;
  padding: 8px 12px;
  cursor: pointer;
}
.i-wa { background: #dff8ea; color: #178a4c; }
.i-edit { background: var(--sky-soft); color: var(--teal-dark); }
.i-del { background: #fde8e6; color: var(--danger); }
.icon:hover { filter: brightness(.95); }

.empty { text-align: center; color: var(--muted); padding: 26px 0 8px; }

.winner {
  margin: 8px 0 12px;
  padding: 18px;
  text-align: center;
  border-radius: 14px;
  color: var(--white);
  font-size: 19px;
  font-weight: 800;
  background: linear-gradient(135deg, var(--teal), var(--sky));
  animation: pop .4s ease;
}
.winner small { display: block; font-weight: 500; opacity: .95; direction: ltr; }
@keyframes pop { from { transform: scale(.9); opacity: 0; } to { transform: scale(1); opacity: 1; } }

.foot { text-align: center; color: var(--muted); font-size: 13px; padding: 10px 16px 28px; }

@media (max-width: 560px) {
  .hero h1 { font-size: 24px; }
  .logo { width: 112px; height: 68px; }
  .tools input { width: 100%; }
  .item { flex-wrap: wrap; }
  .acts { width: 100%; justify-content: flex-end; }
}

/* ================= تحسينات التصميم والحركة ================= */
.hero {
  position: relative;
  overflow: hidden;
  background: linear-gradient(120deg, #7fd0f5, #14b8b0, #5cc8ee, #14b8b0);
  background-size: 300% 300%;
  animation: flow 14s ease infinite;
}
@keyframes flow { 0%,100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }

.bubble { position: absolute; border-radius: 50%; background: rgba(255,255,255,.16); animation: float 9s ease-in-out infinite; }
.b1 { width: 160px; height: 160px; top: -50px; left: 6%; }
.b2 { width: 90px; height: 90px; bottom: 10px; left: 32%; animation-delay: -3s; }
.b3 { width: 120px; height: 120px; top: 10px; right: 8%; animation-delay: -6s; }
@keyframes float { 0%,100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-18px) scale(1.06); } }

.hero-inner { position: relative; z-index: 1; animation: fadeUp .8s ease both; }
.logo { animation: bob 4s ease-in-out infinite; }
@keyframes bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
.hero h1 { text-shadow: 0 2px 12px rgba(0,0,0,.15); }

@keyframes fadeUp { from { opacity: 0; transform: translateY(22px); } to { opacity: 1; transform: none; } }
.card { animation: fadeUp .7s ease both; transition: transform .25s, box-shadow .25s; }
.card:nth-of-type(2) { animation-delay: .15s; }
.card:hover { transform: translateY(-3px); box-shadow: 0 14px 34px rgba(20,184,176,.16); }
.card h2 { position: relative; padding-right: 14px; }
.card h2::before { content: ""; position: absolute; right: 0; top: 6px; bottom: 6px; width: 5px; border-radius: 4px; background: linear-gradient(var(--sky), var(--teal)); }

.btn { position: relative; overflow: hidden; }
.btn::after { content: ""; position: absolute; top: 0; bottom: 0; width: 40%; left: -60%; background: linear-gradient(100deg, transparent, rgba(255,255,255,.45), transparent); transform: skewX(-20deg); transition: left .6s; }
.btn:hover::after { left: 130%; }
.btn:hover { transform: translateY(-2px); }
.print { background: #fff; color: var(--teal-dark); border: 2px solid var(--teal); }
.print:hover { background: var(--teal); color: #fff; }

.item { animation: slideIn .5s ease both; transition: background .2s, transform .2s, opacity .3s; border-radius: 12px; }
.item:hover { background: var(--sky-soft); transform: translateX(-4px); }
@keyframes slideIn { from { opacity: 0; transform: translateX(24px); } to { opacity: 1; transform: none; } }
.item.removing { opacity: 0; transform: translateX(-60px) scale(.96); }
.avatar { box-shadow: 0 4px 10px rgba(20,184,176,.3); transition: transform .25s; }
.item:hover .avatar { transform: rotate(-8deg) scale(1.08); }
.badge { animation: pulse 2.4s ease infinite; }
@keyframes pulse { 0%,100% { box-shadow: 0 0 0 0 rgba(20,184,176,.45); } 50% { box-shadow: 0 0 0 8px rgba(20,184,176,0); } }

.confetti { position: fixed; top: -14px; width: 10px; height: 16px; border-radius: 2px; z-index: 99; pointer-events: none; animation: fall linear forwards; }
@keyframes fall { to { transform: translateY(105vh) rotate(720deg); opacity: .8; } }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}

/* ================= الطباعة ================= */
#printArea { display: none; }

@page { size: A4; margin: 12mm; }
@media print {
  body { background: #fff !important; min-height: 0; }
  .hero, .wrap, .foot, .confetti { display: none !important; }
  #printArea { display: block; direction: rtl; color: #12323f; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }

  .p-head { display: flex; align-items: center; gap: 16px; padding: 14px 18px; border-radius: 16px; color: #fff; background: linear-gradient(120deg, #7fd0f5, #14b8b0); }
  .p-head img { width: 120px; height: 66px; object-fit: contain; background: #fff; border-radius: 12px; padding: 6px; }
  .p-head h1 { margin: 0; font-size: 24px; }
  .p-head p { margin: 2px 0 0; font-size: 13px; opacity: .95; }

  .p-title { text-align: center; font-size: 20px; font-weight: 800; color: #0e8f8a; margin: 18px 0 6px; }
  .p-title::after { content: ""; display: block; width: 90px; height: 4px; margin: 6px auto 0; border-radius: 4px; background: linear-gradient(90deg, #7fd0f5, #14b8b0); }
  .p-meta { display: flex; justify-content: space-between; font-size: 13px; color: #5f7f8c; margin: 10px 4px 10px; }

  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  thead th { background: #14b8b0; color: #fff; padding: 9px 10px; text-align: right; }
  thead th:first-child { border-radius: 0 10px 0 0; }
  thead th:last-child { border-radius: 10px 0 0 0; }
  tbody td { padding: 9px 10px; border-bottom: 1px solid #d3ebf3; }
  tbody tr:nth-child(even) td { background: #e8f7fe; }
  tr { page-break-inside: avoid; }
  .c { width: 44px; text-align: center !important; }
  .ph { direction: ltr; text-align: right; font-variant-numeric: tabular-nums; }
  td:last-child { width: 28%; }

  .p-foot { margin-top: 18px; padding-top: 10px; border-top: 3px solid #7fd0f5; text-align: center; font-size: 12px; color: #5f7f8c; }
}

/* ================= الإحصائيات والفائزون ================= */
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(112px, 1fr)); gap: 12px; margin-bottom: 18px; }
.stat {
  background: var(--white); border: 1px solid var(--line); border-radius: var(--radius);
  padding: 14px 10px; text-align: center; box-shadow: 0 6px 18px rgba(18,50,63,.06);
  animation: fadeUp .7s ease both; transition: transform .25s, box-shadow .25s;
}
.stat:nth-child(2) { animation-delay: .08s; } .stat:nth-child(3) { animation-delay: .16s; }
.stat:nth-child(4) { animation-delay: .24s; } .stat:nth-child(5) { animation-delay: .32s; }
.stat:hover { transform: translateY(-4px); box-shadow: 0 12px 26px rgba(20,184,176,.18); }
.stat b {
  display: block; font-size: 30px; font-weight: 800; line-height: 1.2;
  background: linear-gradient(135deg, var(--sky), var(--teal-dark));
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
.stat span { font-size: 13px; color: var(--muted); font-weight: 500; }
.dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-left: 5px; }
.dot.zain { background: #8cc63f; } .dot.asia { background: #e2231a; } .dot.korek { background: #f39200; }

.round {
  margin: 14px 0 4px; padding: 6px 14px; border-radius: 999px; display: inline-block;
  background: var(--sky-soft); color: var(--teal-dark); font-weight: 700; font-size: 13px;
}
.avatar.gold { background: linear-gradient(135deg, #ffd166, #f2a900); color: #5a3d00; box-shadow: 0 4px 10px rgba(242,169,0,.35); }
.winner.shuffle { animation: none; font-size: 22px; }
button:disabled { opacity: .6; cursor: wait; }

/* ================= إدارة البيانات ================= */
.hint { margin: 0 0 14px; color: var(--muted); font-size: 14px; }
.ok { min-height: 22px; margin: 12px 0 0; color: var(--teal-dark); font-weight: 700; font-size: 14px; }
.i-wa.done { background: var(--sky-soft); color: var(--muted); }
#dataCard .btn { flex: 1; min-width: 150px; }

/* ================= تسجيل الدخول ================= */
.auth {
  display: none; position: fixed; inset: 0; z-index: 200; padding: 16px; overflow-y: auto;
  align-items: center; justify-content: center;
  background: linear-gradient(120deg, #7fd0f5, #14b8b0, #5cc8ee, #14b8b0);
  background-size: 300% 300%; animation: flow 14s ease infinite;
}
body.locked .auth, body.authing .auth { display: flex; }
body.locked .hero, body.locked .wrap, body.locked .foot { display: none; }
.auth-card {
  width: 100%; max-width: 400px; margin: auto; background: var(--white); border-radius: 22px;
  padding: 26px 24px; box-shadow: 0 24px 60px rgba(8, 60, 70, .3); text-align: center; animation: fadeUp .7s ease both;
}
.auth-card .field { text-align: right; }
.auth-logo { width: 170px; max-width: 70%; margin: 0 auto 6px; display: block; }
.auth-card h2 { margin: 6px 0 2px; font-size: 22px; color: var(--teal-dark); }
.auth-card h2::before { display: none; }
.auth-card h2 { padding-right: 0; }
.auth-sub { margin: 0 0 16px; color: var(--muted); font-size: 14px; }
.link { background: none; border: 0; color: var(--teal-dark); font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; padding: 2px 0; }
.auth-card .error { text-align: center; }
.shake { animation: shake .45s ease; }
@keyframes shake { 20%, 60% { transform: translateX(-9px); } 40%, 80% { transform: translateX(9px); } }

.hero-tools { margin-inline-start: auto; display: flex; gap: 8px; flex-wrap: wrap; align-self: flex-start; }
.glass { background: rgba(255,255,255,.22); color: #fff; border: 1px solid rgba(255,255,255,.55); padding: 8px 14px; font-size: 13px; backdrop-filter: blur(6px); }
.glass:hover { background: rgba(255,255,255,.36); }
@media (max-width: 560px) { .hero-inner { flex-wrap: wrap; } .hero-tools { width: 100%; } }
@media print { .auth { display: none !important; } }

/* ================= (1) شاشة السحب ================= */
body.staging { overflow: hidden; }
.stage {
  display: none; position: fixed; inset: 0; z-index: 300; flex-direction: column; color: #fff;
  background: radial-gradient(circle at 50% 20%, #12a7b5 0%, #0a6c80 45%, #06364a 100%);
}
.stage.on { display: flex; animation: stageIn .5s ease both; }
@keyframes stageIn { from { opacity: 0; transform: scale(1.04); } to { opacity: 1; transform: none; } }
#fx { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 2; }
.stage-top { position: relative; z-index: 3; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; padding: 14px 18px; font-weight: 700; }
.stage-top div { display: flex; gap: 8px; }
.stage-body { position: relative; z-index: 3; flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 10px 16px 30px; overflow-y: auto; }
.count { font-size: clamp(110px, 26vw, 240px); font-weight: 800; line-height: 1; text-shadow: 0 10px 50px rgba(0,0,0,.35); }
.count.pop { animation: countPop .9s ease both; }
@keyframes countPop { 0% { transform: scale(.3); opacity: 0; } 35% { transform: scale(1.18); opacity: 1; } 100% { transform: scale(1); opacity: .95; } }
.stage-title { font-size: clamp(24px, 5vw, 42px); font-weight: 800; margin-bottom: 18px; animation: fadeUp .6s ease both; }
.cards { width: 100%; max-width: 1000px; display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; }
.fcard { perspective: 900px; height: 160px; animation: cardIn .6s ease both; }
@keyframes cardIn { from { opacity: 0; transform: translateY(28px) scale(.9); } to { opacity: 1; transform: none; } }
.fin { position: relative; width: 100%; height: 100%; transition: transform .8s cubic-bezier(.3,1.3,.5,1); transform-style: preserve-3d; }
.fcard.on .fin { transform: rotateY(180deg) scale(1.04); }
.face { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; border-radius: 18px; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 8px; text-align: center; box-shadow: 0 10px 28px rgba(0,0,0,.28); }
.face.back { background: linear-gradient(135deg, #7fd0f5, #14b8b0); font-size: 46px; }
.face.front { transform: rotateY(180deg); background: #fff; color: var(--ink); }
.face.front b { font-size: 16px; line-height: 1.3; word-break: break-word; }
.face.front small { color: var(--muted); direction: ltr; margin-top: 2px; }
.rk { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; font-weight: 800; font-size: 14px; margin-bottom: 6px; background: linear-gradient(135deg, #ffd166, #f2a900); color: #5a3d00; }
@media (max-width: 760px) { .cards { grid-template-columns: repeat(2, 1fr); } .fcard { height: 140px; } }
@media print { .stage, .toast { display: none !important; } }

/* ================= (2) الإحصائيات ================= */
.bar { display: block; height: 6px; margin: 8px 6px 2px; border-radius: 6px; background: var(--sky-soft); overflow: hidden; }
.bar u { display: block; height: 100%; width: 0; border-radius: 6px; text-decoration: none; transition: width 1s cubic-bezier(.2,.8,.2,1); }
.bar.zain u { background: #8cc63f; } .bar.asia u { background: #e2231a; } .bar.korek u { background: #f39200; }
.pc { display: block; font-size: 12px; color: var(--muted); }

/* ================= (3) ردود فعل التسجيل ================= */
.toast {
  position: fixed; top: 14px; left: 50%; z-index: 400; display: flex; align-items: center; gap: 10px;
  background: #fff; color: var(--ink); border: 1px solid var(--line); border-radius: 14px; padding: 11px 18px;
  font-weight: 700; box-shadow: 0 14px 34px rgba(18,50,63,.22); pointer-events: none;
  transform: translate(-50%, -150%); opacity: 0; transition: transform .45s cubic-bezier(.3,1.4,.5,1), opacity .3s;
}
.toast.show { transform: translate(-50%, 0); opacity: 1; }
.tk { width: 26px; height: 26px; padding: 4px; border-radius: 50%; background: var(--teal); flex: none; }
.toast.bad .tk { background: var(--danger); }
.tk path { fill: none; stroke: #fff; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 30; stroke-dashoffset: 30; }
.toast.show .tk path { animation: draw .5s .15s ease forwards; }
@keyframes draw { to { stroke-dashoffset: 0; } }

.item.flash { animation: slideIn .5s ease both, flash 1.6s ease; }
@keyframes flash { 0%, 60% { background: rgba(20,184,176,.28); } 100% { background: transparent; } }
.btn.success { background: linear-gradient(135deg, #22c55e, #14b8b0) !important; }
.btn.loading { pointer-events: none; color: transparent !important; }
.btn.loading::before { content: ""; position: absolute; left: 50%; top: 50%; width: 20px; height: 20px; margin: -10px 0 0 -10px; border: 3px solid rgba(255,255,255,.45); border-top-color: #fff; border-radius: 50%; animation: spin .7s linear infinite; z-index: 2; }
@keyframes spin { to { transform: rotate(360deg); } }

/* ================= (4) شاشة الدخول ================= */
.auth .bubble { background: rgba(255,255,255,.18); }
.auth-card { position: relative; z-index: 1; }
.auth-logo-wrap { position: relative; width: 190px; max-width: 75%; margin: 0 auto 6px; overflow: hidden; border-radius: 14px; }
.auth-logo { width: 100%; margin: 0; }
.auth-logo-wrap::after { content: ""; position: absolute; top: 0; bottom: 0; width: 45%; left: -60%; background: linear-gradient(100deg, transparent, rgba(255,255,255,.85), transparent); transform: skewX(-20deg); animation: shine 3.4s ease-in-out 1s infinite; }
@keyframes shine { 0% { left: -60%; } 45%, 100% { left: 140%; } }
body.auth-leave .auth { display: flex; pointer-events: none; animation: authOut .6s ease forwards; }
body.auth-leave .auth-card { animation: cardOut .55s ease forwards; }
@keyframes authOut { to { opacity: 0; } }
@keyframes cardOut { to { transform: scale(1.12) translateY(-20px); opacity: 0; } }
/* ================= القسائم والإعدادات والسجل ================= */
.chip { display: inline-block; margin-inline-start: 6px; padding: 1px 10px; border-radius: 999px; background: var(--sky-soft); color: var(--teal-dark); font-size: 12px; font-weight: 700; direction: ltr; unicode-bidi: embed; }
.chip.used, .chip.prize { background: #fdecc8; color: #8a5a00; direction: rtl; }
.vrow { display: flex; gap: 8px; }
.vrow input { flex: 1; text-transform: uppercase; }
.vres { margin-top: 12px; padding: 14px; border-radius: 12px; font-weight: 700; }
.vres b { display: block; font-size: 18px; }
.vres small { display: block; font-weight: 500; margin: 2px 0 10px; }
.vres.ok { background: #dff8ea; color: #178a4c; }
.vres.warn { background: #fdecc8; color: #8a5a00; }
.vres.bad { background: #fde8e6; color: var(--danger); }
.vres .btn { width: 100%; }
.prizes { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 8px; margin: 10px 0; }
.prizes label { font-size: 12px; margin-bottom: 2px; }
.hist-item summary { cursor: pointer; font-weight: 700; padding: 10px 4px; border-top: 1px solid var(--line); }
.hist-item ol { margin: 4px 0 10px; padding-inline-start: 26px; color: var(--muted); }
.pz { font-style: normal; font-size: 12px; font-weight: 700; color: #8a5a00; margin-top: 3px; line-height: 1.2; }
html.theming * { transition: background-color .4s, color .4s, border-color .4s !important; }

/* ================= الوضع الليلي ================= */
html[data-theme="dark"] { color-scheme: dark; --sky-soft: #14303b; --ink: #e4f2f6; --muted: #8fb2bf; --line: #254552; --teal-dark: #3fd0c8; }
[data-theme="dark"] body { background: linear-gradient(180deg, #0b1d25 0%, #0a161c 100%); }
[data-theme="dark"] .card, [data-theme="dark"] .stat, [data-theme="dark"] .auth-card, [data-theme="dark"] .toast, [data-theme="dark"] .face.front, [data-theme="dark"] .ghost, [data-theme="dark"] .print { background: #112832; }
[data-theme="dark"] .print:hover { background: var(--teal); }
[data-theme="dark"] input:focus, [data-theme="dark"] textarea:focus { background: #0e222b; }
[data-theme="dark"] .soft:hover { background: #1c3f4d; }
[data-theme="dark"] .i-wa, [data-theme="dark"] .vres.ok { background: #123a2a; color: #4cd68a; }
[data-theme="dark"] .i-del, [data-theme="dark"] .vres.bad { background: #3a1c1a; }
[data-theme="dark"] .chip.used, [data-theme="dark"] .chip.prize, [data-theme="dark"] .vres.warn { background: #3b2f10; color: #ffd166; }
[data-theme="dark"] .pz { color: #8a5a00; }
[data-theme="dark"] .i-wa.done { background: var(--sky-soft); color: var(--muted); }

/* ===== تعليمات تثبيت التطبيق على الآيفون ===== */
.ios-modal { display: none; position: fixed; inset: 0; z-index: 500; align-items: flex-end; justify-content: center; padding: 16px; background: rgba(8, 28, 36, .55); }
.ios-modal.show { display: flex; }
.ios-box { width: 100%; max-width: 440px; background: var(--white); color: var(--ink); border-radius: 22px; padding: 22px 20px; box-shadow: 0 20px 50px rgba(0,0,0,.3); animation: fadeUp .35s ease both; }
.ios-box h3 { margin: 0 0 6px; font-size: 19px; color: var(--teal-dark); }
.ios-sub { margin: 0 0 10px; color: var(--muted); font-size: 14px; }
.ios-steps { margin: 0 0 12px; padding: 0 20px 0 0; font-size: 15px; }
.ios-steps li { margin-bottom: 8px; }
.ios-ic { display: inline-block; min-width: 26px; text-align: center; background: var(--sky-soft); border-radius: 8px; }
.ios-note { margin: 0 0 14px; font-size: 13px; color: var(--muted); }
[data-theme="dark"] .ios-box { background: #112832; }

/* ===== تحسينات التصميم ===== */
html { scroll-behavior: smooth; }
.btns .btn { flex: 1 1 140px; }

/* زر عرض الكل */
.more-btn { display: block; width: 100%; margin-top: 10px; padding: 10px; border: 1px dashed var(--teal); border-radius: 12px; background: var(--sky-soft); color: var(--teal-dark); font: inherit; font-weight: 700; cursor: pointer; transition: background .2s, transform .2s; }
.more-btn:hover { background: var(--line); }
.more-btn:active { transform: scale(.98); }

/* شارة الشبكة */
.net { display: inline-block; margin-inline-start: 6px; padding: 1px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; color: #fff; }
.net.zain { background: #8cc63f; } .net.asia { background: #e2231a; } .net.korek { background: #f39200; } .net.other { background: #8fb2bf; }

/* إحصاءات دائرية */
.stat .bar { display: none; }
.pc { display: grid; place-items: center; width: 56px; height: 56px; margin: 8px auto 0; border-radius: 50%; font-weight: 800; color: var(--ink);
  background: radial-gradient(circle closest-side, var(--inner, #fff) 66%, transparent 68%), conic-gradient(var(--c, var(--teal)) calc(var(--p, 0) * 1%), var(--sky-soft) 0); }
#pcZain { --c: #8cc63f; } #pcAsia { --c: #e2231a; } #pcKorek { --c: #f39200; }
[data-theme="dark"] .pc { --inner: #112832; }

/* ميداليات الفائزين */
.avatar.silver { background: linear-gradient(135deg, #e6edf0, #aab7be); color: #3b4a52; box-shadow: 0 4px 10px rgba(130,150,160,.35); }
.avatar.bronze { background: linear-gradient(135deg, #f0b27a, #b9692b); color: #4a2606; box-shadow: 0 4px 10px rgba(185,105,43,.35); }

/* شريط التنقل السفلي للجوال */
.bnav { display: none; }
@media (max-width: 700px) {
  body { padding-bottom: 72px; }
  .bnav { display: flex; position: fixed; bottom: 0; left: 0; right: 0; z-index: 100; justify-content: space-around; padding: 6px 4px calc(6px + env(safe-area-inset-bottom)); background: var(--white); border-top: 1px solid var(--line); box-shadow: 0 -6px 18px rgba(20,184,176,.12); }
  .bnav a { flex: 1; text-align: center; text-decoration: none; color: var(--muted); font-size: 12px; font-weight: 700; line-height: 1.3; padding: 4px 0; border-radius: 10px; }
  .bnav a i { display: block; font-style: normal; font-size: 18px; }
  .bnav a:active { background: var(--sky-soft); color: var(--teal-dark); }
  body.locked .bnav { display: none; }
}
[data-theme="dark"] .bnav { background: #112832; }
