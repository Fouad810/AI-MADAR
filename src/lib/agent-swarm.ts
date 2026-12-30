import type { GameSpec } from "@/src/types/madar";

export interface SwarmContext {
  prompt: string;
  spec: GameSpec;
  visualMeta?: {
    particles?: number;
    cameraShake?: number;
  };
  sfxProfile?: unknown;
}

export interface AgentDivision {
  id: string;
  label: string;
  domain: "design" | "game" | "shared";
  rangeStart: number;
  rangeEnd: number;
  count: number;
  titleAr: string;
  specialty: string;
  directives: string[];
}

export interface SwarmAgentEntry {
  id: number;
  name: string;
  role: string;
  division: string;
  rangeLabel: string;
  squadSize: number;
}

export const SWARM_CORE_AGENTS = 50;
export const SWARM_ADDED_AGENTS = 4900;
export const SWARM_TOTAL_AGENTS = SWARM_CORE_AGENTS + SWARM_ADDED_AGENTS; // 4950

export const AGENT_DIVISIONS: AgentDivision[] = [
  {
    id: "div-architecture",
    label: "التخطيط والهندسة",
    domain: "shared",
    rangeStart: 1,
    rangeEnd: 200,
    count: 200,
    titleAr: "وكلاء التخطيط والهندسة المعمارية",
    specialty: "تحليل الطلب وبناء المخطط الكامل وتفاصيل النظام تلقائيًا",
    directives: [
      "Expand even short prompts into complete multi-system architecture with clear start, active loop, progression, and finish/export flow.",
      "Ensure zero missing edge-case states, responsive desktop + mobile layout, and crisp RTL Arabic typography.",
    ],
  },
  {
    id: "div-blender-3d",
    label: "النمذجة 3D وBlender",
    domain: "design",
    rangeStart: 201,
    rangeEnd: 450,
    count: 250,
    titleAr: "وكلاء النمذجة 3D وخامات Blender PBR",
    specialty: "مجسمات متعددة الأجزاء، خامات معدنية وخشونة، وإضاءة استوديو",
    directives: [
      "Build multi-part sculpted beveled geometry (ExtrudeGeometry/LatheGeometry with proper wheel-well clearances — never plain single-box shapes or clipping wheels), directional rim+key shading, specular highlights, and realistic metallic/roughness material contrast.",
      "Support smooth 3D perspective/isometric camera presentation and dark luxury showroom stage lighting.",
    ],
  },
  {
    id: "div-brand-vector",
    label: "الشعارات والهوية SVG",
    domain: "design",
    rangeStart: 451,
    rangeEnd: 700,
    count: 250,
    titleAr: "وكلاء الهوية البصرية والشعارات SVG",
    specialty: "تصميم شعارات هندسية دقيقة بنسبة ذهبية وتوازن بصري",
    directives: [
      "Craft crisp bespoke multi-layer inline SVG emblems with balanced negative space, sharp curves, and harmonious Arabic wordmarks.",
      "Include dark/light backdrop previews, stationery/app mockups, and one-click SVG/PNG export.",
    ],
  },
  {
    id: "div-color-lighting",
    label: "الألوان والإضاءة",
    domain: "shared",
    rangeStart: 701,
    rangeEnd: 950,
    count: 250,
    titleAr: "وكلاء الألوان والإضاءة السينمائية",
    specialty: "تدرجات غنية، تباين لوني مريح، وضباب عمق سينمائي",
    directives: [
      "Use curated high-contrast accessible color palettes, soft atmospheric glow, depth fog, and live palette switching controls.",
    ],
  },
  {
    id: "div-ui-export",
    label: "الواجهات والتصدير",
    domain: "design",
    rangeStart: 951,
    rangeEnd: 1100,
    count: 150,
    titleAr: "وكلاء الواجهات والموك آب والتصدير",
    specialty: "أدوات تعديل حية داخل الصفحة وتصدير PNG/SVG عالي الدقة",
    directives: [
      "Include live inline text/color editing controls and crisp Canvas-serialized PNG/SVG download buttons with zero external dependencies.",
    ],
  },
  {
    id: "div-game-engine",
    label: "محرك اللعب 2D/3D",
    domain: "game",
    rangeStart: 1101,
    rangeEnd: 1400,
    count: 300,
    titleAr: "وكلاء محرك اللعب 2D و3D",
    specialty: "حلقات 60fps، إسقاط منظوري 3D، وتتبع كاميرا سلس",
    directives: [
      "Run smooth clamped delta-time 60fps loops on HiDPI Canvas (1280x720 scaled by devicePixelRatio) with crisp anti-aliased rendering.",
    ],
  },
  {
    id: "div-physics-hud",
    label: "الفيزياء والعدادات",
    domain: "game",
    rangeStart: 1401,
    rangeEnd: 1650,
    count: 250,
    titleAr: "وكلاء الفيزياء وعدادات السرعة والذكاء",
    specialty: "تصادم دقيق، عدادات سرعة، نيترو، ومنافسون أذكياء",
    directives: [
      "Implement solid collision clamping, responsive acceleration/braking/jumping, rival AI, speedometer/RPM/nitro gauges for vehicles, and mobile touch controls.",
    ],
  },
  {
    id: "div-levels-progression",
    label: "المراحل والنهاية",
    domain: "game",
    rangeStart: 1651,
    rangeEnd: 1850,
    count: 200,
    titleAr: "وكلاء المراحل والبداية والنهاية",
    specialty: "شاشات البداية، العد التنازلي، نقاط التفتيش، وخط النهاية",
    directives: [
      "Include animated Start overlay, 3-2-1 countdown, checkpoints/waves, Victory Finish line or Boss progression, and detailed end-screen stats with instant replay.",
    ],
  },
  {
    id: "div-audio-vfx",
    label: "الصوتيات والمؤثرات",
    domain: "shared",
    rangeStart: 1851,
    rangeEnd: 1950,
    count: 100,
    titleAr: "وكلاء الصوتيات WebAudio والمؤثرات",
    specialty: "مؤثرات صوتية مركبة برمجيًا وجسيمات واهتزاز سينمائي",
    directives: [
      "Synthesize clean WebAudio SFX (chimes, engine hum, boost, win fanfare) unlocked on first gesture with a mute toggle and particle bursts.",
    ],
  },
  {
    id: "div-qa-security",
    label: "الجودة والأمان QA",
    domain: "shared",
    rangeStart: 1951,
    rangeEnd: 2050,
    count: 100,
    titleAr: "وكلاء الفحص الحي والأمان والجودة",
    specialty: "اختبار صياغة JS، تشغيل 20 إطارًا آليًا، وعزل CSP",
    directives: [
      "Guarantee zero syntax/runtime errors across 20-frame headless smoke testing, zero external CDN URLs, zero alert/confirm/prompt, and clean sandbox safety.",
    ],
  },
  {
    id: "div-procedural-instancing",
    label: "التوليد الإجرائي Instancing",
    domain: "design",
    rangeStart: 2051,
    rangeEnd: 2550,
    count: 500,
    titleAr: "وكلاء التوليد الإجرائي (Procedural Instancing)",
    specialty: "آلاف العناصر المعمارية والمسامير والغبار الضوئي عبر InstancedMesh بأداء فائق",
    directives: [
      "Populate rich environments using THREE.InstancedMesh (via stage.createInstancedScatter): curved cyclorama ribs, machined floor studs, glowing perimeter markers, trees/rocks/lampposts, and floating atmospheric dust motes — zero cloned draw-call spam.",
    ],
  },
  {
    id: "div-pbr-textures",
    label: "خامات PBR وNormal Maps",
    domain: "design",
    rangeStart: 2551,
    rangeEnd: 3150,
    count: 600,
    titleAr: "وكلاء خامات PBR الواقعية وخرائط النورمال",
    specialty: "توليد Sobel normalMap وroughnessMap وanisotropy وclearcoat وكاربون فايبر",
    directives: [
      "Use real Sobel tangent-space normalMap + roughnessMap textures (via stage.makePhysicalMat & stage.pbrMaps): metallic micro-flake car paint with clearcoat 0.95+, brushed anisotropic metal, 2x2 twill carbon fiber, and wet/dry tiled showroom concrete.",
    ],
  },
  {
    id: "div-planar-reflections",
    label: "الانعكاسات الأرضية Planar",
    domain: "design",
    rangeStart: 3151,
    rangeEnd: 3600,
    count: 450,
    titleAr: "وكلاء الانعكاسات الأرضية المرآتية (Planar Reflections)",
    specialty: "مرايا Reflector بدقة 1024x1024 تحت أرضية شبه شفافة لامعة",
    directives: [
      "Layer a crisp 1024x1024 Reflector planar mirror (stage.addPlanarMirror) directly beneath a translucent glossy concrete/wet-carbon coat (opacity 0.32–0.38, depthWrite: false, roughnessMap variation) so hero bodies, wheels, LEDs, and softboxes reflect cleanly.",
    ],
  },
  {
    id: "div-bloom-postfx",
    label: "توهج Emissive Bloom",
    domain: "shared",
    rangeStart: 3601,
    rangeEnd: 4050,
    count: 450,
    titleAr: "وكلاء التوهج الضوئي الانتقائي (Emissive Bloom)",
    specialty: "معايرة UnrealBloomPass على الأضواء والمصابيح HDR بدون طمس الأجسام",
    directives: [
      "Calibrate selective UnrealBloomPass (threshold 0.95–0.98, strength 0.36–0.42, radius 0.55) so only HDR emissive LEDs (emissiveIntensity 2.4–3.5), arc cores, and softbox bars bloom crisply with zero muddy haze on painted surfaces.",
    ],
  },
  {
    id: "div-volumetric-light",
    label: "الإضاءة الحجمية Volumetric",
    domain: "shared",
    rangeStart: 4051,
    rangeEnd: 4500,
    count: 450,
    titleAr: "وكلاء الإضاءة الحجمية وأشعة God-Rays",
    specialty: "مخاريط GLSL مزدوجة Fresnel بتلاشي ناعم وذرات ضوء متحركة",
    directives: [
      "Add layered additive GLSL volumetric light cones (stage.addVolumetricBeam) paired with physical HDR overhead softbox fixtures and drifting dust motes for believable cinematic showroom depth.",
    ],
  },
  {
    id: "div-color-grading",
    label: "التدريج اللوني Color Grading",
    domain: "shared",
    rangeStart: 4501,
    rangeEnd: 4950,
    count: 450,
    titleAr: "وكلاء التدريج اللوني السينمائي (Filmic Color Grading)",
    specialty: "تطبيق ShaderPass في فضاء sRGB بعد OutputPass مع split-toning وتباين ACES",
    directives: [
      "ALWAYS place OutputPass BEFORE ShaderPass(ColorGrading) so ACES Filmic tone mapping runs in linear HDR first and contrast/saturation/split-toning/vignette grade cleanly in perceptual sRGB display space (never muddy crushed shadows).",
    ],
  },
];

// Squad representatives covering all 4,950 agents across the 16 divisions (each entry leads a squad of specialists)
export const GAME_AGENTS: SwarmAgentEntry[] = AGENT_DIVISIONS.flatMap((div) => {
  const squads = 5;
  const perSquad = Math.floor(div.count / squads);
  return Array.from({ length: squads }, (_, idx) => {
    const start = div.rangeStart + idx * perSquad;
    const end = idx === squads - 1 ? div.rangeEnd : start + perSquad - 1;
    const size = end - start + 1;
    return {
      id: start,
      name: `${div.label} — كتيبة ${idx + 1}`,
      role: `${div.specialty} (${size} وكيل: #${start}–#${end})`,
      division: div.id,
      rangeLabel: `#${start}–#${end}`,
      squadSize: size,
    };
  });
});

export function getSwarmStats() {
  const designAgents = AGENT_DIVISIONS.filter((d) => d.domain === "design").reduce(
    (s, d) => s + d.count,
    0
  );
  const gameAgents = AGENT_DIVISIONS.filter((d) => d.domain === "game").reduce(
    (s, d) => s + d.count,
    0
  );
  const sharedAgents = AGENT_DIVISIONS.filter((d) => d.domain === "shared").reduce(
    (s, d) => s + d.count,
    0
  );
  return {
    coreAgents: SWARM_CORE_AGENTS,
    addedAgents: SWARM_ADDED_AGENTS,
    totalAgents: SWARM_TOTAL_AGENTS,
    designAgents: designAgents + Math.floor(sharedAgents / 2),
    gameAgents: gameAgents + Math.ceil(sharedAgents / 2),
    divisionsCount: AGENT_DIVISIONS.length,
  };
}

export function selectActiveDivisionsForTask(
  kind: "design" | "game",
  prompt: string
): AgentDivision[] {
  const is3D = /(?:3d|ثلاثي|بلندر|blender|مجسم|سيار|سباق|روبوت|منظور|واقعي|pbr|bloom|انعكاس|إضاء|اضاء)/i.test(prompt);
  const realismIds = new Set([
    "div-blender-3d",
    "div-procedural-instancing",
    "div-pbr-textures",
    "div-planar-reflections",
  ]);
  return AGENT_DIVISIONS.filter((d) => {
    if (d.domain === "shared" || d.domain === kind) return true;
    // When building a 3D game, enlist Blender 3D + all Procedural/PBR/Planar realism divisions too
    if (kind === "game" && is3D && realismIds.has(d.id)) return true;
    if (kind === "design" && /(?:لعب|كامل|تفاعلي|شخصي|حرك)/i.test(prompt) && d.id === "div-game-engine") {
      return true;
    }
    return false;
  });
}

export function formatSwarmDirective(kind: "design" | "game", prompt: string): string {
  const active = selectActiveDivisionsForTask(kind, prompt);
  const activeCount = active.reduce((sum, d) => sum + d.count, 0);
  const lines = active.map(
    (d) =>
      `- [${d.rangeStart}–${d.rangeEnd}] ${d.titleAr} (${d.count} وكيل): ${d.directives.join(" ")}`
  );
  return `ACTIVE ${SWARM_TOTAL_AGENTS}-AGENT CREATIVE SWARM (${activeCount} active specialists deployed for this ${kind}):\n${lines.join("\n")}`;
}
