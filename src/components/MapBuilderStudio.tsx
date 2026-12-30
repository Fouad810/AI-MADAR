import React, { useEffect, useRef, useState } from "react";
import { Download, Eraser, Play, Square, Trash2 } from "lucide-react";

const COLS = 18;
const ROWS = 10;

// 0 empty, 1 ground, 2 coin, 3 hazard, 4 spawn, 5 goal
type Tile = 0 | 1 | 2 | 3 | 4 | 5;

const BRUSHES: Array<{ id: Tile; label: string; color: string }> = [
  { id: 1, label: "أرض / منصة", color: "#5c4d3c" },
  { id: 2, label: "عملة", color: "#e8b449" },
  { id: 3, label: "فخ / شوك", color: "#c24141" },
  { id: 4, label: "بداية اللاعب", color: "#3b82c4" },
  { id: 5, label: "بوابة الفوز", color: "#2c8a56" },
  { id: 0, label: "ممحاة", color: "#e4dcd0" },
];

function createBlankMap(): Tile[][] {
  const g: Tile[][] = Array.from({ length: ROWS }, () => Array<Tile>(COLS).fill(0));
  for (let x = 0; x < COLS; x++) g[ROWS - 1][x] = 1;
  g[ROWS - 2][1] = 4;
  g[ROWS - 2][COLS - 2] = 5;
  return g;
}

function buildStandaloneMapHTML(title: string, grid: Tile[][]): string {
  const safeGrid = JSON.stringify(grid);
  const safeTitle = title.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] || c));
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${safeTitle}</title>
  <style>
    body{margin:0;padding:24px;background:#1e1c19;color:#f0ebe3;font-family:Tahoma,sans-serif;text-align:center}
    canvas{width:min(100%,864px);border-radius:14px;border:1px solid #3c3730;background:#fbf9f5;touch-action:none}
    .bar{margin-top:12px;display:flex;justify-content:center;gap:8px;flex-wrap:wrap}
    button{padding:9px 18px;border:0;border-radius:8px;background:#b45334;color:#fff;cursor:pointer;font-size:14px}
  </style>
</head>
<body>
  <h2>${safeTitle}</h2>
  <canvas id="c" width="720" height="400"></canvas>
  <div id="info" style="margin-top:8px;font-size:14px">الأسهم أو WASD للحركة والمسافة للقفز</div>
  <div class="bar">
    <button onclick="resetGame()">إعادة</button>
    <button onpointerdown="keys.add('arrowright')" onpointerup="keys.delete('arrowright')" onpointerleave="keys.delete('arrowright')">يمين</button>
    <button onpointerdown="keys.add('arrowleft')" onpointerup="keys.delete('arrowleft')" onpointerleave="keys.delete('arrowleft')">يسار</button>
    <button onpointerdown="keys.add(' ')" onpointerup="keys.delete(' ')" onpointerleave="keys.delete(' ')">قفز</button>
  </div>
  <script>
    const grid=${safeGrid},T=40,COLS=${COLS},ROWS=${ROWS},cv=document.getElementById('c'),ctx=cv.getContext('2d'),info=document.getElementById('info');
    const keys=new Set();
    let coins=[],p={x:40,y:280,vx:0,vy:0,w:26,h:30,g:false},score=0,mode='play';
    function resetGame(){
      coins=[];score=0;mode='play';
      for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
        if(grid[y][x]===4)p={x:x*T+7,y:y*T+6,vx:0,vy:0,w:26,h:30,g:false};
        if(grid[y][x]===2)coins.push({x:x*T+20,y:y*T+20,got:false});
      }
      info.textContent='النقاط: 0 — الأسهم للحركة والمسافة للقفز';
    }
    const solid=(px,py)=>{const cx=Math.floor(px/T),cy=Math.floor(py/T);if(cx<0||cx>=COLS||cy<0||cy>=ROWS)return true;return grid[cy][cx]===1};
    const hitTile=(t)=>grid[Math.floor((p.y+p.h/2)/T)]?.[Math.floor((p.x+p.w/2)/T)]===t;
    window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowleft','arrowright','arrowup',' '].includes(k))e.preventDefault();keys.add(k)});
    window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
    function step(){
      if(mode==='play'){
        p.vx=(keys.has('arrowright')||keys.has('d')?3.5:0)-(keys.has('arrowleft')||keys.has('a')?3.5:0);
        if((keys.has(' ')||keys.has('arrowup')||keys.has('w'))&&p.g){p.vy=-10.2;p.g=false;}
        p.vy=Math.min(12,p.vy+0.48);
        p.x+=p.vx;
        if(solid(p.x,p.y+4)||solid(p.x+p.w,p.y+4)||solid(p.x,p.y+p.h-4)||solid(p.x+p.w,p.y+p.h-4))p.x-=p.vx;
        p.y+=p.vy;p.g=false;
        if(p.vy>0&&(solid(p.x+2,p.y+p.h)||solid(p.x+p.w-2,p.y+p.h))){p.y=Math.floor((p.y+p.h)/T)*T-p.h;p.vy=0;p.g=true;}
        if(p.vy<0&&(solid(p.x+2,p.y)||solid(p.x+p.w-2,p.y))){p.y=(Math.floor(p.y/T)+1)*T;p.vy=0;}
        coins.forEach(c=>{if(!c.got&&Math.hypot(p.x+p.w/2-c.x,p.y+p.h/2-c.y)<22){c.got=true;score++;info.textContent='النقاط: '+score;}});
        if(hitTile(3)){mode='lose';info.textContent='لمست فخًا! اضغط إعادة للمحاولة.';}
        if(hitTile(5)){mode='win';info.textContent='فزت بالمرحلة! النقاط: '+score;}
      }
      ctx.fillStyle='#fbf9f5';ctx.fillRect(0,0,720,400);
      for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
        const t=grid[y][x];
        if(t===1){ctx.fillStyle='#5c4d3c';ctx.fillRect(x*T,y*T,T-1,T-1);}
        if(t===3){ctx.fillStyle='#c24141';ctx.beginPath();ctx.moveTo(x*T+4,y*T+T);ctx.lineTo(x*T+T/2,y*T+8);ctx.lineTo(x*T+T-4,y*T+T);ctx.fill();}
        if(t===5){ctx.fillStyle='#2c8a56';ctx.fillRect(x*T+6,y*T+4,T-12,T-4);}
      }
      coins.forEach(c=>{if(!c.got){ctx.fillStyle='#e8b449';ctx.beginPath();ctx.arc(c.x,c.y,9,0,Math.PI*2);ctx.fill();}});
      ctx.fillStyle='#3b82c4';ctx.fillRect(p.x,p.y,p.w,p.h);
      requestAnimationFrame(step);
    }
    resetGame();step();
  </script>
</body>
</html>`;
}

interface MapBuilderStudioProps {
  onNotify: (msg: string) => void;
}

export const MapBuilderStudio: React.FC<MapBuilderStudioProps> = ({ onNotify }) => {
  const [title, setTitle] = useState("مرحلتي الخاصة");
  const [grid, setGrid] = useState<Tile[][]>(() => createBlankMap());
  const [brush, setBrush] = useState<Tile>(1);
  const [drawing, setDrawing] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [statusMsg, setStatusMsg] = useState("ارسم منصات وعملات وفخاخ بيدك ثم اضغط «جرّب خريطتك».");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const paintCell = (r: number, c: number) => {
    setGrid((prev) => {
      const next = prev.map((row) => [...row]);
      if (brush === 4 || brush === 5) {
        for (let y = 0; y < ROWS; y++) {
          for (let x = 0; x < COLS; x++) {
            if (next[y][x] === brush) next[y][x] = 0;
          }
        }
      }
      next[r][c] = brush;
      return next;
    });
  };

  useEffect(() => {
    if (!playing) return;
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const T = 40;
    const keys = new Set<string>();
    const coins: Array<{ x: number; y: number; got: boolean }> = [];
    let p = { x: 47, y: 326, vx: 0, vy: 0, w: 26, h: 30, g: false };
    let score = 0;
    let mode: "play" | "win" | "lose" = "play";

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (grid[y][x] === 4) p = { x: x * T + 7, y: y * T + 6, vx: 0, vy: 0, w: 26, h: 30, g: false };
        if (grid[y][x] === 2) coins.push({ x: x * T + 20, y: y * T + 20, got: false });
      }
    }

    const solid = (px: number, py: number) => {
      const cx = Math.floor(px / T);
      const cy = Math.floor(py / T);
      if (cx < 0 || cx >= COLS || cy < 0 || cy >= ROWS) return true;
      return grid[cy][cx] === 1;
    };
    const hitTile = (t: Tile) =>
      grid[Math.floor((p.y + p.h / 2) / T)]?.[Math.floor((p.x + p.w / 2) / T)] === t;

    const kd = (e: KeyboardEvent) => {
      if (/^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement)?.tagName || "")) return;
      const k = e.key.toLowerCase();
      if (["arrowleft", "arrowright", "arrowup", " "].includes(k)) e.preventDefault();
      keys.add(k);
    };
    const ku = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);

    let raf = 0;
    const loop = () => {
      if (mode === "play") {
        p.vx = (keys.has("arrowright") || keys.has("d") ? 3.5 : 0) - (keys.has("arrowleft") || keys.has("a") ? 3.5 : 0);
        if ((keys.has(" ") || keys.has("arrowup") || keys.has("w")) && p.g) {
          p.vy = -10.2;
          p.g = false;
        }
        p.vy = Math.min(12, p.vy + 0.48);
        p.x += p.vx;
        if (solid(p.x, p.y + 4) || solid(p.x + p.w, p.y + 4) || solid(p.x, p.y + p.h - 4) || solid(p.x + p.w, p.y + p.h - 4)) {
          p.x -= p.vx;
        }
        p.y += p.vy;
        p.g = false;
        if (p.vy > 0 && (solid(p.x + 2, p.y + p.h) || solid(p.x + p.w - 2, p.y + p.h))) {
          p.y = Math.floor((p.y + p.h) / T) * T - p.h;
          p.vy = 0;
          p.g = true;
        }
        if (p.vy < 0 && (solid(p.x + 2, p.y) || solid(p.x + p.w - 2, p.y))) {
          p.y = (Math.floor(p.y / T) + 1) * T;
          p.vy = 0;
        }
        for (const c of coins) {
          if (!c.got && Math.hypot(p.x + p.w / 2 - c.x, p.y + p.h / 2 - c.y) < 22) {
            c.got = true;
            score++;
            setStatusMsg(`النقاط: ${score} من ${coins.length}`);
          }
        }
        if (hitTile(3)) {
          mode = "lose";
          setStatusMsg("لمست فخًا! أوقف التجربة وعدّل خريطتك أو أعد التشغيل.");
        }
        if (hitTile(5)) {
          mode = "win";
          setStatusMsg(`وصلت لبوابة الفوز! جمعت ${score} عملة.`);
        }
      }

      ctx.fillStyle = "#fbf9f5";
      ctx.fillRect(0, 0, 720, 400);
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const t = grid[y][x];
          if (t === 1) {
            ctx.fillStyle = "#5c4d3c";
            ctx.fillRect(x * T, y * T, T - 1, T - 1);
          } else if (t === 3) {
            ctx.fillStyle = "#c24141";
            ctx.beginPath();
            ctx.moveTo(x * T + 4, y * T + T);
            ctx.lineTo(x * T + T / 2, y * T + 8);
            ctx.lineTo(x * T + T - 4, y * T + T);
            ctx.fill();
          } else if (t === 5) {
            ctx.fillStyle = "#2c8a56";
            ctx.fillRect(x * T + 6, y * T + 4, T - 12, T - 4);
          }
        }
      }
      for (const c of coins) {
        if (!c.got) {
          ctx.fillStyle = "#e8b449";
          ctx.beginPath();
          ctx.arc(c.x, c.y, 9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = "#3b82c4";
      ctx.fillRect(p.x, p.y, p.w, p.h);
      raf = requestAnimationFrame(loop);
    };
    setStatusMsg("الأسهم أو WASD للحركة، المسافة للقفز.");
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, [playing, grid]);

  const handleExport = () => {
    const html = buildStandaloneMapHTML(title, grid);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `madar-custom-map-${Date.now()}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify("تم تصدير خريطتك الخاصة كملف لعبة HTML مستقل.");
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="text-base font-semibold text-[var(--ink-primary)]">رسّام ومحرّر الخرائط الحر</h3>
        <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
          ابنِ لعبتك من الصفر خلية بخلية، وجرّبها باللعب الحقيقي ثم نزّلها كملف مستقل.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="اسم المرحلة"
          className="flex-1 min-w-[160px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm text-[var(--ink-primary)]"
        />
        <button
          onClick={() => setPlaying((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
        >
          {playing ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {playing ? "رجوع للرسم" : "جرّب خريطتك"}
        </button>
        <button
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          تصدير HTML
        </button>
      </div>

      {!playing && (
        <div className="flex flex-wrap items-center gap-1.5">
          {BRUSHES.map((b) => (
            <button
              key={b.id}
              onClick={() => setBrush(b.id)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs transition-colors whitespace-nowrap shrink-0 ${
                brush === b.id
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] font-medium text-[var(--accent)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: b.color }} />
              {b.id === 0 ? <Eraser className="h-3 w-3" /> : null}
              {b.label}
            </button>
          ))}
          <button
            onClick={() => setGrid(createBlankMap())}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs text-[var(--ink-muted)] hover:text-[var(--danger)] whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            مسح
          </button>
        </div>
      )}

      <div
        className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[#fbf9f5] select-none"
        onPointerUp={() => setDrawing(false)}
        onPointerLeave={() => setDrawing(false)}
      >
        {playing ? (
          <canvas ref={canvasRef} width={720} height={400} className="block aspect-[18/10] w-full" />
        ) : (
          <div
            className="grid aspect-[18/10] w-full"
            style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${ROWS}, minmax(0, 1fr))` }}
          >
            {grid.map((row, r) =>
              row.map((cell, c) => {
                const bg =
                  cell === 1
                    ? "#5c4d3c"
                    : cell === 2
                      ? "#e8b449"
                      : cell === 3
                        ? "#c24141"
                        : cell === 4
                          ? "#3b82c4"
                          : cell === 5
                            ? "#2c8a56"
                            : "transparent";
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onPointerDown={() => {
                      setDrawing(true);
                      paintCell(r, c);
                    }}
                    onPointerEnter={() => {
                      if (drawing) paintCell(r, c);
                    }}
                    className="border-[0.5px] border-[#e4dcd0]/80 p-0 transition-colors hover:brightness-95"
                    style={{ backgroundColor: bg }}
                    aria-label={`خلية ${r},${c}`}
                  />
                );
              })
            )}
          </div>
        )}
      </div>

      <p className="text-xs text-[var(--ink-muted)]">{statusMsg}</p>
    </div>
  );
};
