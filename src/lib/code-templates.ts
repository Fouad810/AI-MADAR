import type { CodeArtifact } from "@/src/types/madar";

export interface CodeTemplate {
  id: string;
  label: string;
  keywords: string[];
  language: "html" | "javascript";
  title: string;
  code: string;
}

export const CODE_TEMPLATES: CodeTemplate[] = [
  {
    id: "landing",
    label: "صفحة هبوط حديثة",
    keywords: ["موقع", "صفحه", "صفحة", "هبوط", "شركه", "متجر", "بورتفوليو", "تعريفيه", "landing", "website", "page", "portfolio"],
    language: "html",
    title: "صفحة هبوط عربية أنيقة",
    code: `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>استوديو أفق الرقمي</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: "IBM Plex Sans Arabic", Tahoma, sans-serif;
      background: #fbf9f5;
      color: #1e1c19;
      line-height: 1.7;
    }
    header {
      max-width: 1080px; margin: 0 auto; padding: 24px 20px;
      display: flex; align-items: center; justify-content: space-between;
      border-bottom: 1px solid #e4dcd0;
    }
    .brand { font-weight: 700; font-size: 20px; }
    nav a { margin-right: 20px; color: #5c554c; text-decoration: none; font-size: 14px; }
    .hero { max-width: 780px; margin: 76px auto 64px; padding: 0 20px; text-align: center; }
    .hero h1 { font-size: clamp(32px, 5vw, 52px); line-height: 1.25; margin-bottom: 18px; }
    .hero p { color: #5c554c; font-size: 18px; margin-bottom: 28px; }
    .cta {
      display: inline-block; background: #b45334; color: #fff;
      padding: 12px 28px; border-radius: 10px; border: 0; font-size: 15px; cursor: pointer;
    }
    .cta:hover { background: #964227; }
    .grid {
      max-width: 1080px; margin: 0 auto 80px; padding: 0 20px;
      display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px;
    }
    .card {
      background: #fff; border: 1px solid #e4dcd0; border-radius: 14px; padding: 24px;
    }
    .card h3 { margin-bottom: 8px; font-size: 18px; }
    .card p { color: #6a635a; font-size: 14px; }
    #notice { text-align: center; margin-top: 16px; color: #b45334; font-size: 14px; min-height: 24px; }
  </style>
</head>
<body>
  <header>
    <div class="brand">أفق</div>
    <nav>
      <a href="#services">الخدمات</a>
      <a href="#work">الأعمال</a>
      <a href="#contact">تواصل</a>
    </nav>
  </header>
  <main>
    <section class="hero">
      <h1>نبني تجارب رقمية بسيطة وسريعة تدوم</h1>
      <p>نصمم ونطور مواقع ومنتجات عربية تجمع بين وضوح القراءة وسرعة الأداء.</p>
      <button class="cta" id="startBtn">ابدأ مشروعك الآن</button>
      <div id="notice"></div>
    </section>
    <section id="services" class="grid">
      <article class="card"><h3>تصميم الواجهات</h3><p>تجربة استخدام عربية مريحة ومتجاوبة مع الجوال والكمبيوتر.</p></article>
      <article class="card"><h3>التطوير الهندسي</h3><p>شيفرة نظيفة وسريعة تسهل صيانتها وتوسيعها لاحقًا.</p></article>
      <article class="card"><h3>الأداء والوصول</h3><p>تحسين سرعة التحميل والتباين اللوني لراحة كل الزوار.</p></article>
    </section>
  </main>
  <script>
    document.getElementById("startBtn").addEventListener("click", () => {
      document.getElementById("notice").textContent = "تم استلام رغبتك في البدء — خصّص هذا النص من المحرر في مدار ستوديو.";
    });
  </script>
</body>
</html>`
  },
  {
    id: "calculator",
    label: "آلة حاسبة تفاعلية",
    keywords: ["حاسبه", "حاسبة", "calculator", "calc"],
    language: "html",
    title: "آلة حاسبة عربية",
    code: `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>آلة حاسبة</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0; min-height: 100vh; display: grid; place-items: center;
      background: #f2ede6; font-family: "IBM Plex Mono", monospace;
    }
    .calc {
      width: 310px; background: #fff; padding: 20px;
      border-radius: 18px; border: 1px solid #e4dcd0;
      box-shadow: 0 12px 32px rgba(30,28,25,.08);
    }
    .screen {
      background: #fbf9f5; border: 1px solid #e4dcd0; border-radius: 12px;
      padding: 16px; text-align: left; font-size: 28px; color: #1e1c19;
      margin-bottom: 14px; overflow: hidden; min-height: 64px;
    }
    .keys { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
    button {
      height: 52px; border-radius: 10px; border: 1px solid #e4dcd0;
      background: #fbf9f5; font-size: 18px; cursor: pointer; color: #1e1c19;
    }
    button:hover { background: #eae3d9; }
    .op { background: #f5e6df; color: #964227; border-color: #ebd0c4; }
    .eq { background: #b45334; color: #fff; border: 0; grid-column: span 2; }
  </style>
</head>
<body>
  <div class="calc">
    <div class="screen" id="screen">0</div>
    <div class="keys">
      <button onclick="clearAll()">C</button>
      <button onclick="back()">⌫</button>
      <button class="op" onclick="put('/')">÷</button>
      <button class="op" onclick="put('*')">×</button>
      <button onclick="put('7')">7</button><button onclick="put('8')">8</button><button onclick="put('9')">9</button><button class="op" onclick="put('-')">−</button>
      <button onclick="put('4')">4</button><button onclick="put('5')">5</button><button onclick="put('6')">6</button><button class="op" onclick="put('+')">+</button>
      <button onclick="put('1')">1</button><button onclick="put('2')">2</button><button onclick="put('3')">3</button><button onclick="put('.')">.</button>
      <button onclick="put('0')">0</button><button onclick="put('00')">00</button><button class="eq" onclick="solve()">=</button>
    </div>
  </div>
  <script>
    let expr = "";
    const screen = document.getElementById("screen");
    const render = () => screen.textContent = expr || "0";
    function put(v) { expr += v; render(); }
    function clearAll() { expr = ""; render(); }
    function back() { expr = expr.slice(0, -1); render(); }
    function solve() {
      try {
        if (!/^[0-9+\\-*/. ()]+$/.test(expr)) return;
        const val = Function("return (" + expr + ")")();
        expr = Number.isFinite(val) ? String(Number(val.toFixed(10))) : "";
        render();
      } catch { screen.textContent = "خطأ"; expr = ""; }
    }
  </script>
</body>
</html>`
  },
  {
    id: "todo",
    label: "قائمة مهام يومية",
    keywords: ["مهام", "قائمه", "قائمة", "تنظيم", "todo", "tasks"],
    language: "html",
    title: "منظم المهام اليومية",
    code: `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>مهامي اليومية</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 36px 16px; background: #fbf9f5; font-family: Tahoma, sans-serif; color: #1e1c19; }
    .box { max-width: 520px; margin: 0 auto; background: #fff; border: 1px solid #e4dcd0; border-radius: 16px; padding: 24px; }
    h1 { margin: 0 0 16px; font-size: 22px; }
    form { display: flex; gap: 8px; margin-bottom: 18px; }
    input { flex: 1; padding: 11px 14px; border: 1px solid #d3c9ba; border-radius: 10px; font-size: 14px; }
    button { background: #b45334; color: #fff; border: 0; border-radius: 10px; padding: 0 18px; cursor: pointer; }
    ul { list-style: none; padding: 0; margin: 0; }
    li { display: flex; align-items: center; justify-content: space-between; padding: 11px 0; border-bottom: 1px solid #efe9df; gap: 8px; }
    li.done span { text-decoration: line-through; color: #8c8478; }
    .del { background: transparent; color: #a63434; padding: 4px 8px; font-size: 13px; }
    .count { margin-top: 14px; font-size: 13px; color: #6a635a; }
  </style>
</head>
<body>
  <div class="box">
    <h1>مهامي اليومية</h1>
    <form id="form">
      <input id="input" placeholder="اكتب مهمة جديدة..." />
      <button type="submit">إضافة</button>
    </form>
    <ul id="list"></ul>
    <div class="count" id="count"></div>
  </div>
  <script>
    const tasks = [{ text: "إنهاء تصميم الواجهة", done: false }, { text: "تجربة لعبة مدار", done: true }];
    const list = document.getElementById("list");
    const count = document.getElementById("count");
    function draw() {
      list.innerHTML = "";
      tasks.forEach((t, i) => {
        const li = document.createElement("li");
        if (t.done) li.className = "done";
        const left = document.createElement("label");
        left.style.cssText = "display:flex;align-items:center;gap:10px;cursor:pointer;flex:1";
        const cb = document.createElement("input");
        cb.type = "checkbox"; cb.checked = t.done;
        cb.onchange = () => { t.done = cb.checked; draw(); };
        const span = document.createElement("span");
        span.textContent = t.text;
        left.append(cb, span);
        const del = document.createElement("button");
        del.className = "del"; del.textContent = "حذف";
        del.onclick = () => { tasks.splice(i, 1); draw(); };
        li.append(left, del); list.append(li);
      });
      const leftCount = tasks.filter(t => !t.done).length;
      count.textContent = "المتبقي: " + leftCount + " من " + tasks.length;
    }
    document.getElementById("form").onsubmit = e => {
      e.preventDefault();
      const input = document.getElementById("input");
      if (!input.value.trim()) return;
      tasks.unshift({ text: input.value.trim(), done: false });
      input.value = ""; draw();
    };
    draw();
  </script>
</body>
</html>`
  },
  {
    id: "timer",
    label: "مؤقت تركيز بومودورو",
    keywords: ["مؤقت", "ساعه", "ساعة", "تركيز", "بومودورو", "timer", "clock", "pomodoro"],
    language: "html",
    title: "مؤقت التركيز الهادئ",
    code: `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>مؤقت التركيز</title>
  <style>
    body {
      margin: 0; min-height: 100vh; display: grid; place-items: center;
      background: #1e1c19; color: #f0ebe3; font-family: Tahoma, sans-serif; text-align: center;
    }
    .panel { padding: 40px 48px; border: 1px solid #36322d; border-radius: 24px; background: #262420; }
    .time { font-family: monospace; font-size: 64px; letter-spacing: 2px; margin: 12px 0 24px; }
    .btns { display: flex; gap: 10px; justify-content: center; }
    button { padding: 10px 22px; border-radius: 10px; border: 1px solid #4a453e; background: #2d2a25; color: #f0ebe3; cursor: pointer; font-size: 14px; }
    .primary { background: #d47454; border-color: #d47454; color: #191816; font-weight: 700; }
  </style>
</head>
<body>
  <div class="panel">
    <div id="mode">جلسة تركيز — 25 دقيقة</div>
    <div class="time" id="display">25:00</div>
    <div class="btns">
      <button class="primary" id="toggle">ابدأ</button>
      <button id="reset">إعادة</button>
      <button id="short">استراحة 5 دقائق</button>
    </div>
  </div>
  <script>
    let seconds = 25 * 60, timer = null;
    const display = document.getElementById("display");
    const toggle = document.getElementById("toggle");
    const mode = document.getElementById("mode");
    const fmt = s => String(Math.floor(s/60)).padStart(2,"0") + ":" + String(s%60).padStart(2,"0");
    const draw = () => display.textContent = fmt(seconds);
    toggle.onclick = () => {
      if (timer) { clearInterval(timer); timer = null; toggle.textContent = "استكمال"; return; }
      toggle.textContent = "إيقاف مؤقت";
      timer = setInterval(() => {
        if (seconds > 0) { seconds--; draw(); }
        else { clearInterval(timer); timer = null; mode.textContent = "انتهت الجلسة — أحسنت!"; toggle.textContent = "ابدأ"; }
      }, 1000);
    };
    document.getElementById("reset").onclick = () => { clearInterval(timer); timer = null; seconds = 25 * 60; mode.textContent = "جلسة تركيز — 25 دقيقة"; toggle.textContent = "ابدأ"; draw(); };
    document.getElementById("short").onclick = () => { clearInterval(timer); timer = null; seconds = 5 * 60; mode.textContent = "استراحة قصيرة — 5 دقائق"; toggle.textContent = "ابدأ"; draw(); };
    draw();
  </script>
</body>
</html>`
  },
  {
    id: "quiz",
    label: "اختبار معلومات تفاعلي",
    keywords: ["اختبار", "مسابقه", "مسابقة", "اسئله", "اسئلة", "quiz"],
    language: "html",
    title: "اختبار سريع تفاعلي",
    code: `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>اختبار سريع</title>
  <style>
    body { margin: 0; padding: 32px 16px; background: #fbf9f5; font-family: Tahoma, sans-serif; color: #1e1c19; }
    .card { max-width: 520px; margin: 0 auto; background: #fff; border: 1px solid #e4dcd0; border-radius: 16px; padding: 28px; }
    h2 { margin-top: 0; font-size: 20px; }
    .opt { display: block; width: 100%; text-align: right; margin: 8px 0; padding: 12px 16px; border-radius: 10px; border: 1px solid #d3c9ba; background: #fbf9f5; cursor: pointer; font-size: 15px; }
    .opt:hover { background: #f2ede6; }
    .info { margin-top: 14px; font-size: 14px; color: #5c554c; }
    .btn { margin-top: 14px; padding: 10px 20px; border: 0; border-radius: 10px; background: #b45334; color: #fff; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card" id="app"></div>
  <script>
    const qs = [
      { q: "ما عاصمة اليابان؟", a: ["أوساكا", "طوكيو", "كيوتو", "سابورو"], ok: 1 },
      { q: "ما الرمز الكيميائي للذهب؟", a: ["Ag", "Gd", "Au", "Go"], ok: 2 },
      { q: "كم عدد قارات العالم التقليدية؟", a: ["5", "6", "7", "8"], ok: 2 }
    ];
    let i = 0, score = 0;
    const app = document.getElementById("app");
    function render() {
      if (i >= qs.length) {
        app.innerHTML = '<h2>انتهى الاختبار</h2><p class="info">نتيجتك: ' + score + ' من ' + qs.length + '</p><button class="btn" id="again">إعادة المحاولة</button>';
        document.getElementById("again").onclick = () => { i = 0; score = 0; render(); };
        return;
      }
      const cur = qs[i];
      app.innerHTML = '<div class="info">سؤال ' + (i + 1) + ' من ' + qs.length + '</div><h2>' + cur.q + '</h2>';
      cur.a.forEach((opt, idx) => {
        const b = document.createElement("button");
        b.className = "opt"; b.textContent = opt;
        b.onclick = () => { if (idx === cur.ok) score++; i++; render(); };
        app.append(b);
      });
    }
    render();
  </script>
</body>
</html>`
  }
];

export function matchCodeTemplate(query: string): CodeArtifact | null {
  const q = query.toLowerCase();
  const isCodeIntent = /(كود|برمج|صمم|اصنع|سوي|انشئ|ابني|html|css|javascript|js|موقع|صفحه|صفحة|تطبيق|حاسبه|حاسبة|مؤقت|قائمه مهام|قائمة مهام|اختبار تفاعلي)/iu.test(q);
  if (!isCodeIntent) return null;
  // Don't hijack explicit game/video requests
  if (/(لعبه|لعبة|game|فيديو|مقطع|مشهد|video)/iu.test(q)) return null;

  const hit = CODE_TEMPLATES.find((t) => t.keywords.some((kw) => q.includes(kw))) || (/(كود|html|css|javascript|موقع|صفحه|صفحة)/iu.test(q) ? CODE_TEMPLATES[0] : null);
  if (!hit) return null;
  return {
    id: "code-" + Date.now(),
    title: hit.title,
    language: hit.language,
    code: hit.code,
    createdAt: Date.now(),
  };
}
