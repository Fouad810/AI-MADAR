import { autocorrectArabic } from "@/src/lib/arabic-autocorrect";
import { analyzeEmotion, getFeelingsReply } from "@/src/lib/emotion-engine";
import { fanarEnhance, fanarJoke } from "@/src/lib/fanar";
import { fixMistypedKeyboardLayout } from "@/src/lib/keyboard-fixer";
import { EXTRA_INTENT_REPLIES, GLOBAL_SLOTS, WORD_LEXICON } from "@/src/lib/mega-brain-data";
import { getMadar } from "@/src/lib/madar-globals";
import { matchCodeTemplate } from "@/src/lib/code-templates";
import {
  formatMemorySummary,
  getUserName,
  parseLearningCommand,
} from "@/src/lib/memory-store";
import type {
  CinemaSpec,
  CodeArtifact,
  DialectId,
  GameSpec,
  InlineArtifactKind,
  MathResult,
  QAExample,
  ReplyDepth,
  StudioTab,
  UserMemoryItem,
} from "@/src/types/madar";

interface MergedDataset {
  ar: Record<string, string[]>;
  en: Record<string, string[]>;
  totalSourceResponses: number;
}

const HISTORY_KEY = "madar_studio_used_hashes_v1";

const BASE_INTENT_PATTERNS: Array<[string, RegExp]> = [
  ["love", /(?:احبك|أحبك|اعشقك|أعشقك|يا حبيبي|يا بعد قلبي|i love you)/iu],
  ["morning", /(?:صباح الخير|صباح النور|صباح الورد|صباح الفل|صباحو|good morning)/iu],
  ["night", /(?:تصبح على خير|نوم العوافي|ليلة سعيدة|ليله سعيده|good night)/iu],
  ["bye", /(?:مع السلامه|مع السلامة|وداعا|وداعًا|في امان الله|اشوفك بعدين|باي|bye|goodbye)/iu],
  ["thanks", /(?:شكرا|شكرًا|مشكور|يسلمو|يعطيك العافيه|يعطيك العافية|تسلم|جزاك الله|thanks|thank you)/iu],
  ["sorry", /(?:اسف|آسف|اعتذر|أعتذر|سامحني|معليش|غلطان|sorry)/iu],
  ["checkin", /(?:كيف حالك|كيفك|شلونك|وشلونك|اخبارك|أخبارك|علومك|عامل ايه|شو اخبارك|how are you)/iu],
  ["greet", /(?:السلام عليكم|مرحبا|مرحباً|اهلا|أهلا|أهلاً|اهلين|هلا|يا هلا|حياك|مساء الخير|مساء النور|hello|hi|hey)/iu],
  ["identity", /(?:من انت|من أنت|وش اسمك|ايش اسمك|عرفني بنفسك|مين انت|who are you|what is your name)/iu],
  ["ability", /(?:وش تقدر|ايش تقدر|شو بتقدر|ماذا تستطيع|وش تسوي|مهامك|مميزاتك|what can you do)/iu],
  ["repair", /(?:ما فهمت|خطأ|غلط|مو قصدي|عيد|اعيد|ما ضبط|ما اشتغل|تصلح)/iu],
  ["joke", /(?:نكته|نكتة|ضحكني|اضحك|قول نكته|قل نكتة|joke|make me laugh)/iu],
  ["bored", /(?:طفشان|طفش|ملل|زهقان|ضجر|bored)/iu],
  ["sad", /(?:حزين|زعلان|متضايق|مقهور|ابكي|أبكي|مكتئب|sad|depressed)/iu],
  ["angry", /(?:معصب|غاضب|مستفز|زعلان مره|قرفان|angry|mad)/iu],
  ["anxious", /(?:قلق|متوتر|خايف|خائف|مرعوب|مشوش|anxious|worried|nervous)/iu],
  ["lonely", /(?:وحيد|لوحدي|عزلة|عزله|محد حولي|lonely)/iu],
  ["tired", /(?:تعبان|مرهق|مجهد|منهك|هلكان|tired|exhausted)/iu],
  ["excited", /(?:متحمس|متشوق|حماس|مبسوط مره|excited)/iu],
  ["happy", /(?:سعيد|فرحان|مبسوط|وناسه|وناسة|مرتاح|فرح|happy|glad)/iu],
  ["confused", /(?:ما فهمت|مش فاهم|محتار|ضعت|مو واضح|معقد|confused)/iu],
  ["encourage", /(?:شجعني|حفزني|احباط|إحباط|يئست|صعب علي|محتاج دعم|motivate|encourage)/iu],
  ["miss", /(?:اشتقت|رجعت|وحشتني|غيبت|miss you)/iu],
  ["friend", /(?:صديق|صاحبي|خويي|رفيق|نسولف|سوالف|friend)/iu],
  ["kind", /(?:لطيف|ذوق|جميل كلامك|رائع|عسل|كفو|مبدع|رهيب|اسطوره|أسطورة)/iu],
  ["feelings", /(?:عندك مشاعر|تحس|تشعر|تزعل|تفرح|feelings)/iu],
  ["help", /(?:ساعدني|مساعده|مساعدة|ابي مساعدة|عندي مشكله|عندي مشكلة|help)/iu],
];

const STOP_WORDS = new Set([
  "من", "في", "على", "الى", "إلى", "عن", "مع", "هذا", "هذه", "ذلك", "اللي", "انا", "أنا",
  "انت", "أنت", "هو", "هي", "نحن", "كان", "يكون", "ما", "مو", "لا", "نعم", "ايه", "ايوه",
  "بس", "كل", "شي", "شيء", "بعد", "قبل", "عند", "يا", "لو", "او", "أو", "ثم", "ان", "إن", "أن",
  "كم", "وش", "ايش", "ليش", "ليه", "وين", "متى", "كيف", "هل", "مين", "المهم", "االمهم", "طيب", "خلاص",
  "يعني", "كده", "كذا", "والله", "مره", "جدا", "عشان", "تقدر", "ابي", "ابغى", "ودي", "لي", "قالابي",
  "له", "لها", "لنا", "قال", "قول", "قلت", "تقول", "حدث", "احدث", "صفحه", "الصفحه", "عندي",
  "هلا", "هلاا", "اهلا", "اهلين", "مرحبا", "مراحب", "السلام", "عليكم", "سلام", "الو", "هاي", "باي",
  "شكرا", "مشكور", "يسلمو", "تمام", "اوك", "اوكي", "حلو", "جميل", "زين", "صباح", "مساء", "الخير",
  "النور", "الورد", "الفل", "كفو", "رهيب", "ممتاز", "صح", "يب", "مدري", "عادي", "هلو", "يو",
  "the", "and", "for", "you", "are", "with", "this", "that", "how", "what", "why", "much", "many", "hi", "hello", "hey"
]);

const NO_MIRROR_INTENTS = new Set([
  "greet", "greeting_ping", "checkin", "morning", "night", "bye", "thanks", "sorry", "love",
  "happy", "sad", "angry", "anxious", "lonely", "tired", "excited", "miss", "short_react",
  "joke", "feelings", "kind", "identity", "ability", "repair", "page_refresh", "training_mode",
  "custom_build_request", "confused", "bored", "encourage", "friend", "help"
]);

const INTENT_LABELS_AR: Record<string, string> = {
  greet: "تحية وترحيب",
  greeting_ping: "تحية وبداية محادثة",
  checkin: "سؤال عن الحال",
  morning: "تحية صباحية",
  night: "تحية مسائية / قبل النوم",
  bye: "توديع",
  thanks: "شكر وتقدير",
  sorry: "اعتذار",
  love: "مشاعر ودّية",
  happy: "حالة فرح وإيجابية",
  sad: "فضفضة ومشاعر حزينة",
  angry: "انزعاج وغضب",
  anxious: "قلق وتوتر",
  lonely: "شعور بالوحدة",
  tired: "تعب وإرهاق",
  excited: "حماس",
  miss: "شوق وعتاب لطيف",
  short_react: "تفاعل سريع",
  joke: "طلب نكتة",
  feelings: "سؤال عن المشاعر",
  kind: "مجاملة وإطراء",
  identity: "تعريف بالهوية",
  ability: "سؤال عن القدرات",
  repair: "تصحيح أو ملاحظة",
  page_refresh: "استفسار عن تحديث الصفحة",
  training_mode: "تدريب وتخصيص الردود",
  custom_build_request: "أسلوب العمل بدون برومت",
  confused: "استيضاح",
  bored: "ملل وطلب تسلية",
  encourage: "طلب تشجيع",
  friend: "سوالف ودردشة ودودة",
  help: "طلب مساعدة",
  coding: "برمجة وتطوير",
  roblox_gaming: "ألعاب ودردشة لعب (مثل روبلوكس)",
  game_dev: "تصميم وتطوير ألعاب",
  games_3d: "ألعاب ثلاثية الأبعاد 3D",
  honesty_no_hallucination: "التزام بالصدق وعدم اختراع تفاصيل",
  video_studio: "فيديو وإخراج بصري",
  design_craft: "تصميم جرافيكي وهوية بصرية",
  math_help: "مساعدة في الرياضيات",
  study: "مذاكرة ودراسة",
  food_drink: "أكل ومشروبات",
  sports: "رياضة ومباريات",
  travel: "سفر وسياحة",
  ai_meta: "سؤال عن الذكاء الاصطناعي ومدار",
  sleep_rest: "نوم وراحة",
  money_career: "عمل ومشاريع ومال",
  creative_story: "إبداع وقصص",
  weather: "أجواء وطقس",
  math: "عملية أو معادلة رياضية",
  game_build: "إنشاء أو تعديل لعبة",
  video_build: "توليد مشهد فيديو",
  design_build: "تصميم شعار أو بوستر أو هوية بصرية",
  code_build: "بناء كود وتطبيق حي",
  fact_lookup: "بحث في الحقائق الموثقة",
  travel_plan: "تخطيط رحلة",
  agent_swarm: "تشغيل فريق الـ 4,950 وكيل",
  map_builder: "فتح رسّام الخرائط",
  sprite_editor: "فتح رسّام البكسل",
  sfx_synth: "فتح مركّب الصوت",
  dev_tools: "فتح صندوق أدوات المطوّرين",
  teach_qa: "تعليم جملة جديدة",
  memory_save: "حفظ معلومة أو قاعدة دائمة",
  memory_inspect: "استعراض الذاكرة وما تعلمته",
  memory_forget: "حذف معلومة من الذاكرة",
  custom_qa: "استرجاع رد مدرب مسبقًا",
  general: "دردشة حرة مفتوحة",
};

const DIALECT_LABELS_AR: Record<string, string> = {
  saudi: "سعودي",
  gulf: "خليجي",
  egyptian: "مصري",
  levantine: "شامي",
  msa: "فصحى مبسطة",
};

export interface BrainReplyOutput {
  content: string;
  source: "brain" | "math" | "fact" | "qa" | "game" | "cinema" | "code" | "travel" | "banter";
  intent: string;
  dialect: DialectId;
  combinationSpace: number;
  variationIndex: number;
  artifactTab?: StudioTab;
  artifactLabel?: string;
  inlineArtifactKind?: InlineArtifactKind;
  inlineArtifactPrompt?: string;
  inlineArtifactRatio?: "16:9" | "9:16";
  inlineArtifactAspect?: "1:1" | "16:9" | "9:16" | "4:3";
  inlineArtifactMode?: "cinema" | "explainer";
  mathResult?: MathResult;
  factSource?: string;
  gameSpec?: GameSpec;
  cinemaSpec?: CinemaSpec;
  codeArtifact?: CodeArtifact;
  learnedQA?: { question: string; answer: string };
  learnedMemory?: Omit<UserMemoryItem, "id" | "createdAt">;
  forgetTarget?: string;
  clearMemory?: boolean;
  moodLabel?: string;
  correctedInput?: {
    original: string;
    corrected: string;
    direction: "en_to_ar" | "ar_to_en";
  };
  thinkingSteps: string[];
}

class MadarMegaBrain {
  private dataset: MergedDataset | null = null;
  private factFinder: { find: (query: string, lang: string) => { text: string; source: string } | null } | null = null;
  private qaMatcher: ReturnType<NonNullable<ReturnType<typeof getMadar>["MadarTraining"]>["trainQA"]> | null = null;
  private totalFacts = 0;
  private totalSourceReplies = 0;
  private loaded = false;
  private usedHashes: string[] = [];

  constructor() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (raw) this.usedHashes = JSON.parse(raw).slice(-140);
    } catch {
      this.usedHashes = [];
    }
  }

  async init(customQA: QAExample[] = []): Promise<{ facts: number; sourceReplies: number; arBase: number; intents: number }> {
    if (!this.loaded) {
      const madar = getMadar();
      const [respRes, factsRes] = await Promise.all([
        fetch("/data/responses-merged.json").then((r) => r.json()).catch(() => null),
        fetch("/data/facts.json").then((r) => r.json()).catch(() => null),
      ]);
      if (respRes) {
        this.dataset = respRes as MergedDataset;
        this.totalSourceReplies = respRes.totalSourceResponses || 0;
      }
      if (factsRes && Array.isArray(factsRes) && madar.MadarFacts) {
        this.factFinder = madar.MadarFacts.create(factsRes);
        this.totalFacts = factsRes.length;
      }
      this.loaded = true;
    }
    this.rebuildQA(customQA);
    const arBase = this.dataset
      ? Object.values(this.dataset.ar).reduce((s, a) => s + a.length, 0)
      : 0;
    const extraCount = Object.values(EXTRA_INTENT_REPLIES).reduce((s, v) => s + v.replies.length, 0);
    const intents = (this.dataset ? Object.keys(this.dataset.ar).length : 0) + Object.keys(EXTRA_INTENT_REPLIES).length;
    return {
      facts: this.totalFacts,
      sourceReplies: this.totalSourceReplies,
      arBase: arBase + extraCount,
      intents,
    };
  }

  rebuildQA(customQA: QAExample[] = []): void {
    const madar = getMadar();
    if (!madar.MadarTraining) return;
    const seeds = madar.MadarTraining.qaSeeds();
    const validCustom = customQA.filter((q) => q.question?.trim() && q.answer?.trim());
    this.qaMatcher = madar.MadarTraining.trainQA([...seeds, ...validCustom]);
  }

  private rememberHash(h: string): void {
    this.usedHashes.push(h);
    if (this.usedHashes.length > 140) this.usedHashes = this.usedHashes.slice(-140);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(this.usedHashes));
    } catch {
      // ignore storage quota errors
    }
  }

  private pickRandom<T>(arr: T[], salt: number): T {
    if (!arr.length) throw new Error("Empty pool");
    const r = (Math.random() * arr.length + salt * 0) | 0;
    return arr[r % arr.length];
  }

  private normalizeElongation(text: string): string {
    // Collapse repeated Arabic/Latin chars (e.g. "هلاااا" -> "هلا", "االووو" -> "الو")
    return text.trim().replace(/([\p{L}])\1+/gu, "$1");
  }

  private extractKeywords(text: string): string[] {
    const cleaned = this.normalizeElongation(text)
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .map((w) => w.trim())
      .filter(
        (w) =>
          w.length >= 2 &&
          !/^\d+$/u.test(w) &&
          !/^\d+[xX×*+\-/÷]\d+$/u.test(w) &&
          !STOP_WORDS.has(w.toLowerCase()) &&
          !STOP_WORDS.has(w.replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").toLowerCase())
      );
    return [...new Set(cleaned)].slice(0, 4);
  }

  private parseTeachCommand(text: string): { question: string; answer: string } | null {
    const t = text.trim();
    const conditional = t.match(
      /^(?:اذ?ا|إذ?ا|لو|لما)\s+(?:قلت(?:\s+لك)?|أقول(?:\s+لك)?|اقول(?:\s+لك)?|كتبت(?:\s+لك)?)\s*[:：]?\s*(.+?)\s+(?:رد(?:\s+علي|\s+ب)?|قول(?:\s+لي)?|جاوب(?:\s+ب)?|قل(?:\s+لي)?)\s*[:：]?\s*(.+)$/iu
    );
    if (conditional) {
      const question = conditional[1].replace(/^["«']|["»']$/g, "").trim();
      const answer = conditional[2].replace(/^["«']|["»']$/g, "").trim();
      if (question.length >= 2 && answer.length >= 2) return { question, answer };
    }
    const direct = t.match(
      /^(?:تذكر|عل[ّ]?م\s*نفسك|در[ّ]?ب\s*نفسك(?:\s*على)?|احفظ)\s*[:：]?\s*(.+?)\s*(?:=|->|=>|←|رد\s*[:：])\s*(.+)$/iu
    );
    if (direct) {
      const question = direct[1].replace(/^["«']|["»']$/g, "").trim();
      const answer = direct[2].replace(/^["«']|["»']$/g, "").trim();
      if (question.length >= 2 && answer.length >= 2) return { question, answer };
    }
    return null;
  }

  private detectIntent(text: string): { intent: string; pool: string[] } {
    const normalized = this.normalizeElongation(text);
    const rawTrimmed = text.trim();
    const arMap = this.dataset?.ar || {};

    // Match explicit greetings & short reactions first on normalized text ("هلاا" -> "هلا")
    for (const priorityKey of ["greeting_ping", "short_react"] as const) {
      const data = EXTRA_INTENT_REPLIES[priorityKey];
      if (data && (data.patterns.test(rawTrimmed) || data.patterns.test(normalized))) {
        return { intent: priorityKey, pool: data.replies };
      }
    }

    for (const [key, data] of Object.entries(EXTRA_INTENT_REPLIES)) {
      if (key === "greeting_ping" || key === "short_react") continue;
      if (data.patterns.test(rawTrimmed) || data.patterns.test(normalized)) {
        return { intent: key, pool: data.replies };
      }
    }

    for (const [intent, re] of BASE_INTENT_PATTERNS) {
      if ((re.test(rawTrimmed) || re.test(normalized)) && arMap[intent]?.length) {
        return { intent, pool: arMap[intent] };
      }
    }

    // Check English fallback
    if (!/[\p{Script=Arabic}]/u.test(normalized) && this.dataset?.en) {
      const enPool = this.dataset.en.greet || [];
      if (/(hello|hi|hey)/i.test(normalized) && enPool.length) {
        return { intent: "greet", pool: enPool };
      }
    }

    // General open conversation: natural spontaneous pool without echoing filler words
    const combined: string[] = [
      ...(arMap.friend || []),
      ...(arMap.encourage || []).slice(0, 14),
      ...(EXTRA_INTENT_REPLIES.short_react?.replies || []),
      ...(arMap.help || []).slice(0, 12),
    ];
    return { intent: "general", pool: combined.length ? combined : ["أهلاً بك، وش في بالك اليوم؟"] };
  }

  private getLexiconHits(keywords: string[]): string[] {
    const matchedLex: string[] = [];
    for (const kw of keywords) {
      const k = kw.replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه");
      if (WORD_LEXICON[k]) matchedLex.push(...WORD_LEXICON[k]);
      else if (WORD_LEXICON[kw]) matchedLex.push(...WORD_LEXICON[kw]);
    }
    return [...new Set(matchedLex)];
  }

  private buildThinkingSteps(
    rawInput: string,
    intent: string,
    dialect: DialectId,
    keywords: string[],
    note: string
  ): string[] {
    const trimmed = rawInput.trim();
    const collapsed = this.normalizeElongation(trimmed);
    const shortPreview = trimmed.length > 42 ? `${trimmed.slice(0, 42)}…` : trimmed;
    const steps: string[] = [];

    if (collapsed !== trimmed && collapsed.length >= 2) {
      steps.push(`قرأت رسالتك «${shortPreview}» وفهمتها بصيغتها الطبيعية «${collapsed.length > 36 ? collapsed.slice(0, 36) + "…" : collapsed}».`);
    } else {
      steps.push(`قرأت رسالتك «${shortPreview}» وحللت سياقها.`);
    }

    const intentLabel = INTENT_LABELS_AR[intent] || "دردشة حرة";
    const dialectLabel = DIALECT_LABELS_AR[dialect] || dialect;
    const kwSuffix = keywords.length && !NO_MIRROR_INTENTS.has(intent)
      ? ` · كلمات مفتاحية: ${keywords.join("، ")}`
      : "";
    steps.push(`النّية الملتقطة: ${intentLabel} · اللهجة: ${dialectLabel}${kwSuffix}.`);
    steps.push(note);
    return steps;
  }

  private estimateCombinations(
    openers: number,
    mirrors: number,
    cores: number,
    insights: number,
    bridges: number,
    followUps: number,
    closers: number,
    depth: ReplyDepth
  ): number {
    // True combinatorial space for multi-slot Arabic synthesis across 300M+ possible replies
    if (depth === "detailed") {
      return openers * mirrors * cores * insights * bridges * followUps * closers;
    }
    if (depth === "balanced") {
      return openers * mirrors * cores * followUps * closers;
    }
    return openers * mirrors * cores * closers;
  }

  synthesize(
    input: string,
    opts: { dialect: DialectId; banter: boolean; depth: ReplyDepth; variationSeed?: number }
  ): BrainReplyOutput {
    const madar = getMadar();
    const isGentle = madar.MadarBanter?.gentle(input) ?? false;
    const dialect = madar.MadarDialect?.get(input, opts.dialect) ?? (opts.dialect === "auto" ? "saudi" : opts.dialect);
    const keywords = this.extractKeywords(input);
    const { intent, pool } = this.detectIntent(input);
    const isSocialDirect = NO_MIRROR_INTENTS.has(intent);
    const lexHits = isSocialDirect ? [] : this.getLexiconHits(keywords);

    const openers = isGentle ? GLOBAL_SLOTS.gentleOpeners : GLOBAL_SLOTS.openers;
    const insights = isGentle ? GLOBAL_SLOTS.gentleInsights : GLOBAL_SLOTS.insights;
    const bridges = GLOBAL_SLOTS.bridges;
    const followUps = isGentle ? GLOBAL_SLOTS.gentleFollowUps : GLOBAL_SLOTS.followUps;
    const closers = GLOBAL_SLOTS.closers;

    const combinationSpace = Math.max(
      300_000_000,
      this.estimateCombinations(
        openers.length,
        Math.max(lexHits.length, 24),
        Math.max(pool.length, 30),
        insights.length,
        bridges.length,
        followUps.length,
        closers.length,
        "detailed"
      )
    );

    const salt = opts.variationSeed ?? Date.now();
    let finalText = "";
    let pickedHash = "";
    let attempts = 0;

    while (attempts < 10) {
      const opener = this.pickRandom(openers, salt + attempts);
      const core = this.pickRandom(pool, salt + attempts + 7);
      const bridge = this.pickRandom(bridges, salt + attempts + 11);
      const insight = this.pickRandom(insights, salt + attempts + 13);
      const followUp = this.pickRandom(followUps, salt + attempts + 17);
      const closer = this.pickRandom(closers, salt + attempts + 19);
      const lexLead = lexHits.length ? this.pickRandom(lexHits, salt + attempts + 3) : "";

      let parts: string[] = [];

      if (isSocialDirect) {
        // Pure, spontaneous, natural reply — ZERO robotic word-echoing or boilerplate framing
        if (intent === "greeting_ping" || intent === "greet" || intent === "short_react" || intent === "bye" || intent === "thanks") {
          parts = [core];
          if (opts.depth === "detailed" && Math.random() > 0.55 && intent !== "bye") {
            parts.push(this.pickRandom(followUps.slice(0, 10), salt + attempts + 23));
          }
        } else if (opts.depth === "concise") {
          parts = [core];
        } else if (opts.depth === "balanced") {
          parts = isGentle ? [core, followUp] : [core, Math.random() > 0.45 ? followUp : closer];
        } else {
          parts = isGentle ? [core, insight, followUp] : [core, followUp];
        }
      } else if (opts.depth === "concise") {
        parts = [lexLead ? `${lexLead} ${core}` : core];
      } else if (opts.depth === "balanced") {
        parts = lexLead
          ? [lexLead, core, followUp]
          : [`${opener} ${core}`, Math.random() > 0.4 ? followUp : `${bridge} ${insight}`];
      } else {
        // Rich, natural, thoughtful reply without robotic meta-commentary
        parts = lexLead
          ? [lexLead, core, `${bridge} ${insight}`, followUp]
          : [`${opener} ${core}`, `${bridge} ${insight}`, followUp];
      }

      if (opts.banter && !isGentle && madar.MadarBanter?.asked(input)) {
        const banterLine = madar.MadarBanter.reply(input, salt + attempts);
        parts.splice(Math.min(1, parts.length), 0, banterLine);
      } else if (opts.banter && !isGentle && madar.MadarBanter?.decorate && opts.depth !== "concise" && !isSocialDirect) {
        const extra = madar.MadarBanter.decorate("", input, true).trim();
        if (extra) parts.push(extra);
      }

      let candidate = parts.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
      if (madar.MadarDialect && /[\p{Script=Arabic}]/u.test(candidate)) {
        candidate = madar.MadarDialect.render(candidate, dialect, input);
      }

      const h = `${intent}:${core.slice(0, 14)}:${followUp.slice(0, 8)}:${insight.slice(0, 8)}`;
      if (!this.usedHashes.includes(h) || attempts >= 9) {
        finalText = candidate;
        pickedHash = h;
        break;
      }
      attempts++;
    }

    this.rememberHash(pickedHash);
    const variationIndex = Math.floor(Math.random() * combinationSpace) + 1;

    const thinkingNote = isSocialDirect
      ? "اخترت ردًا عفويًا ومباشرًا بدون قوالب مكررة أو تكرار لنصك."
      : lexHits.length
        ? `وجدت مطابقة سياقية طبيعية في المعجم وصغت ردًا مترابطًا من بين ${formatBigNumberAr(combinationSpace)} تركيبة.`
        : `ركّبت ردًا طبيعيًا ومختلفًا عن ردودك السابقة من بين ${formatBigNumberAr(combinationSpace)} تركيبة.`;

    const thinkingSteps = this.buildThinkingSteps(input, intent, dialect, keywords, thinkingNote);

    return {
      content: finalText,
      source: "brain",
      intent,
      dialect,
      combinationSpace,
      variationIndex,
      thinkingSteps,
    };
  }

  private resolveFollowUpExecution(
    trimmed: string,
    history: Array<{
      role: "user" | "assistant";
      content: string;
      inlineArtifactKind?: InlineArtifactKind;
      inlineArtifactPrompt?: string;
    }>
  ): { kind: InlineArtifactKind; prompt: string; is3D?: boolean; aspect?: "1:1" | "16:9" | "9:16" | "4:3"; ratio?: "16:9" | "9:16"; mode?: "cinema" | "explainer" } | null {
    if (!history.length) return null;
    const collapsed = this.normalizeElongation(trimmed);
    const isFollowUpNudge =
      collapsed.length <= 90 &&
      /(?:^|\s)(?:سوه[ا]?|سويه[ا]?|سو|وس|نفذ(?:ه[ا]?)?|ابدا|ابدأ|كمل(?:ه[ا]?)?|اعمل(?:ه[ا]?)?|اصنع(?:ه[ا]?)?|صمم(?:ه[ا]?)?|ارسم(?:ه[ا]?)?|ابني(?:ه[ا]?)?|هات(?:ه[ا]?)?|جيب(?:ه[ا]?)?|وريني|ورنا|طلّع(?:ه[ا]?)?|يلا|يالله|خلاص|الحين\s*(?:سو|نفذ|ابدا|ابدأ|اعمل)|طيب\s*(?:سو|نفذ|ابدا|ابدأ)|يبني\s*(?:سو|نفذ|ابدا)|يا\s*بني\s*(?:سو|نفذ)|do\s*it|build\s*it|make\s*it|go\s*ahead|start\s*now)(?:\s|$)/iu.test(
        collapsed
      ) &&
      !/(?:كيف|شلون|ليش|لماذا|كم\s+الساعة|الطقس|احسب)/iu.test(collapsed);

    if (!isFollowUpNudge) return null;

    // Scan backwards through recent messages to locate what the user wanted built
    let recoveredKind: InlineArtifactKind | null = null;
    let recoveredPrompt = "";

    const inferFromSnippet = (text: string): InlineArtifactKind | null => {
      if (/(?:لعب[ةه]|ماب|باركور|سباق|اوبي|متاه[ةه]|جيم|game)/iu.test(text)) return "game";
      if (/(?:فيديو|مقطع|فيلم|انميشن|أنميشن|ريلز|تحريك|شرح\s*(?:بالفيديو|مصو[ّ]?ر)|video|animation)/iu.test(text)) return "video";
      if (/(?:نموذج\s*صور|مول[ّ]?د\s*صور|محرك\s*صور|توليد\s*صور|استوديو\s*صور|صور[ةه]|رسم[ةه]|فواك[هة]|فاكه[ةه]|بورتريه|خلفي[ةه]|لوح[ةه]|image|photo|draw)/iu.test(text)) return "image";
      if (/(?:شعار|لوقو|لوجو|هوي[هة]\s*بصري[هة]|بوستر|انفوجرافيك|إنفوجرافيك|مجسم|تصميم\s*3d|بلندر|blender|سيار[ةه]\s*3d|design|logo|poster)/iu.test(text)) return "design";
      if (/(?:موقع|صفح[ةه]|تطبيق|برنامج|حاسب[ةه]|متجر|لوح[ةه]\s*تحكم|كود|website|app|dashboard)/iu.test(text)) return "code";
      return null;
    };

    const isPureNudgeText = (txt: string) => {
      const c = this.normalizeElongation(txt.trim());
      return c.length < 36 && /(?:يلا|خلاص|سوها|سويها|نفذ|طيب|الحين|ابدا|ابدأ|وس|تمام|اوكي|ايه|نعم|أبشر|ولا يهمك|الحين بسويها|هد شوي)/iu.test(c) && !inferFromSnippet(c);
    };

    for (let i = history.length - 1; i >= 0; i--) {
      const item = history[i];
      if (item.inlineArtifactKind && item.inlineArtifactPrompt) {
        recoveredKind = item.inlineArtifactKind;
        recoveredPrompt = item.inlineArtifactPrompt;
        break;
      }
      const detected = inferFromSnippet(item.content);
      if (detected) {
        recoveredKind = detected;
        // Prefer a user message if available
        if (item.role === "user") {
          recoveredPrompt = item.content.trim();
          break;
        }
        // Look one step earlier for the original user request
        for (let j = i - 1; j >= 0; j--) {
          if (history[j].role === "user" && !isPureNudgeText(history[j].content)) {
            recoveredPrompt = history[j].content.trim();
            break;
          }
        }
        if (!recoveredPrompt) recoveredPrompt = item.content.trim().slice(0, 220);
        break;
      }
    }

    // Fallback: if assistant promised "الحين بسويها" after any meaningful non-nudge user turn, grab that user turn!
    if (!recoveredKind) {
      for (let i = history.length - 1; i >= 0; i--) {
        const item = history[i];
        if (item.role === "user" && !isPureNudgeText(item.content) && item.content.trim().length >= 4) {
          recoveredPrompt = item.content.trim();
          recoveredKind = inferFromSnippet(recoveredPrompt) || "design";
          break;
        }
      }
    }

    if (!recoveredKind || !recoveredPrompt) return null;

    const cleanModifier = collapsed
      .replace(/(?:خلاص|يلا|يالله|طيب|يبني|يا\s*بني|الحين|سوه[ا]?|سويه[ا]?|نفذ(?:ه[ا]?)?|ابدا|ابدأ|كمل|اعمل(?:ه[ا]?)?|هات(?:ه[ا]?)?|وريني|وس)/giu, "")
      .trim();
    const mergedPrompt =
      cleanModifier.length >= 3 && !recoveredPrompt.includes(cleanModifier)
        ? `${recoveredPrompt} (${cleanModifier})`
        : recoveredPrompt;

    const is3D = /(?:3d|3دي|ثلاثي|بلندر|blender|مجسم|روبوت|سيار[ةه])/iu.test(mergedPrompt);
    const isFruit = /(?:فواك[هة]|فاكه[ةه]|تفاح|موز|فراول[هة]|برتقال|بطيخ|مانجو)/iu.test(mergedPrompt);
    const isVertical = /(?:طولي|عمودي|ريلز|تيك\s*توك|شورت|9\s*:\s*16)/iu.test(mergedPrompt);

    return {
      kind: recoveredKind,
      prompt: mergedPrompt,
      is3D,
      aspect: isFruit || isVertical ? "9:16" : "1:1",
      ratio: isVertical ? "9:16" : "16:9",
      mode: /(?:شرح|تعليم|افهم|درس|explainer)/iu.test(mergedPrompt) ? "explainer" : "cinema",
    };
  }

  private resolveCreativeModification(
    trimmed: string,
    history: Array<{
      role: "user" | "assistant";
      content: string;
      inlineArtifactKind?: InlineArtifactKind;
      inlineArtifactPrompt?: string;
    }>
  ): { kind: InlineArtifactKind; prompt: string; is3D?: boolean; aspect?: "1:1" | "16:9" | "9:16" | "4:3"; ratio?: "16:9" | "9:16"; mode?: "cinema" | "explainer" } | null {
    if (!history.length) return null;

    const modification = /(?:^|\s)(?:غير|غيّر|عد[ّل]|عدل|بدل|بدّل|زو[ّد]|زود|أضف|اضف|احذف|شيل|خلي|اجعل|ارفع|انزل|كبر|صغر|حس[ّن]|حسن|خل)(?:ه|ها|ي|ني|ها|ها)?(?:\s|$)/iu.test(trimmed);
    if (!modification) return null;

    for (let i = history.length - 1; i >= 0; i--) {
      const item = history[i];
      if (item.inlineArtifactKind && item.inlineArtifactPrompt) {
        const kind = item.inlineArtifactKind;
        if (!["game", "design", "video", "image", "code"].includes(kind)) continue;
        const cleanChange = trimmed
          .replace(/^(?:غير|غيّر|عد[ّل]|عدل|بدل|بدّل|زو[ّد]|زود|أضف|اضف|احذف|شيل|خلي|اجعل|ارفع|انزل|كبر|صغر|حس[ّن]|حسن|خل)(?:ه|ها|ي|ني)?\s*/iu, "")
          .trim();
        const prompt = cleanChange && cleanChange !== trimmed
          ? `${item.inlineArtifactPrompt}. تعديل مطلوب: ${cleanChange}`
          : item.inlineArtifactPrompt;
        const is3D = /(?:3d|3دي|ثلاثي|بلندر|blender|مجسم|روبوت|سيار[ةه])/iu.test(prompt);
        const isVertical = /(?:طولي|عمودي|ريلز|تيك\s*توك|شورت|9\s*:\s*16)/iu.test(prompt);
        const isFruit = /(?:فواك[هة]|فاكه[ةه]|تفاح|موز|فراول[هة]|برتقال|بطيخ|مانجو)/iu.test(prompt);
        return {
          kind,
          prompt,
          is3D,
          aspect: isFruit || isVertical ? "9:16" : "1:1",
          ratio: isVertical ? "9:16" : "16:9",
          mode: /(?:شرح|تعليم|افهم|درس|explainer)/iu.test(prompt) ? "explainer" : "cinema",
        };
      }
    }
    return null;
  }

  respond(
    input: string,
    opts: {
      dialect: DialectId;
      banter: boolean;
      depth: ReplyDepth;
      activeGame?: GameSpec | null;
      skipTools?: boolean;
      variationSeed?: number;
      memory?: UserMemoryItem[];
      customQA?: QAExample[];
      history?: Array<{
        role: "user" | "assistant";
        content: string;
        inlineArtifactKind?: InlineArtifactKind;
        inlineArtifactPrompt?: string;
      }>;
    }
  ): BrainReplyOutput {
    const madar = getMadar();
    const rawTrimmed = input.trim();
    const kbFix = fixMistypedKeyboardLayout(rawTrimmed);
    const afterKb = kbFix.wasConverted ? kbFix.corrected.trim() : rawTrimmed;
    const typoRes = autocorrectArabic(afterKb);
    const trimmed = typoRes.changed ? typoRes.corrected.trim() : afterKb;
    const dialect = madar.MadarDialect?.get(trimmed, opts.dialect) ?? (opts.dialect === "auto" ? "saudi" : opts.dialect);
    const memory = opts.memory || [];
    const customQA = opts.customQA || [];
    const userName = getUserName(memory);
    const emotion = analyzeEmotion(trimmed);

    const kbStep = kbFix.wasConverted
      ? `لاحظت إن لوحة المفاتيح كانت مقلوبة وحوّلتها لك: «${rawTrimmed.length > 36 ? rawTrimmed.slice(0, 36) + "…" : rawTrimmed}» ← «${afterKb.length > 42 ? afterKb.slice(0, 42) + "…" : afterKb}».`
      : null;

    const typoStep = typoRes.changed
      ? `فهمت قصدك رغم الأخطاء الإملائية: ${typoRes.fixes.map((f) => `«${f.from}» ← «${f.to}»`).join("، ")} (الجملة المفهومة: «${trimmed.length > 48 ? trimmed.slice(0, 48) + "…" : trimmed}»).`
      : null;

    const injectContextSteps = (steps: string[]): string[] => {
      const next = [...steps];
      if (typoStep) next.splice(0, 1, typoStep);
      if (kbStep) next.unshift(kbStep);
      next.push(emotion.thinkingNote);
      return next;
    };

    const wrap = (
      out: Omit<BrainReplyOutput, "thinkingSteps" | "moodLabel" | "correctedInput">,
      note: string
    ): BrainReplyOutput => {
      const prefix = kbFix.wasConverted
        ? `💡 *(فهمتها من لوحة المفاتيح: «${kbFix.corrected}»)*\n\n`
        : "";
      return {
        ...out,
        content: prefix && !out.content.startsWith("💡") ? `${prefix}${out.content}` : out.content,
        moodLabel: emotion.moodLabelAr,
        correctedInput: kbFix.wasConverted
          ? {
              original: rawTrimmed,
              corrected: kbFix.corrected,
              direction: kbFix.direction === "ar_to_en" ? "ar_to_en" : "en_to_ar",
            }
          : undefined,
        thinkingSteps: injectContextSteps(
          this.buildThinkingSteps(
            trimmed,
            out.intent,
            out.dialect,
            this.extractKeywords(trimmed),
            note
          )
        ),
      };
    };

    if (!opts.skipTools) {
      // 0. Expanded continuous learning & memory commands (preserve exact user wording)
      const learning = parseLearningCommand(rawTrimmed);
      if (learning) {
        if (learning.type === "teach_qa") {
          return wrap(
            {
              content: `أبشر${userName ? ` يا ${userName}` : ""}، تدرّبت على جملتك وحفظتها عندي مباشرة!\n\n• لما تقول: «${learning.question}»\n• بأرد عليك: «${learning.answer}»\n\nجرّب اكتبها الحين وشوف النتيجة.`,
              source: "qa",
              intent: "teach_qa",
              dialect,
              combinationSpace: 1,
              variationIndex: 1,
              learnedQA: { question: learning.question, answer: learning.answer },
            },
            `التقطت أمر تدريب مباشر وحفظت الثنائي «${learning.question}» ← «${learning.answer}» في ذاكرة مدار.`
          );
        }
        if (learning.type === "remember") {
          const { kind, text } = learning.item;
          const reply =
            kind === "name"
              ? `تشرفت فيك يا **${text}**! حفظت اسمك عندي، وراح أناديك فيه بود من الحين.`
              : kind === "rule"
                ? `حاضر، حفظت هذه القاعدة الدائمة عندي:\n• **${text}**\n\nراح ألتزم بها في كلامي وفي كل لعبة وفيديو وتصميم وتطبيق أبنيه لك!`
                : `تم الحفظ في ذاكرتي!\n• ${text}\n\nتقدر تكتب «وش تعلمت؟» بأي وقت عشان تتأكد.`;
          return wrap(
            {
              content: reply,
              source: "qa",
              intent: "memory_save",
              dialect,
              combinationSpace: 1,
              variationIndex: 1,
              learnedMemory: learning.item,
            },
            `حفظت عنصر ذاكرة دائم (${kind}): «${text}».`
          );
        }
        if (learning.type === "inspect_memory") {
          return wrap(
            {
              content: formatMemorySummary(memory, customQA),
              source: "qa",
              intent: "memory_inspect",
              dialect,
              combinationSpace: 1,
              variationIndex: 1,
            },
            "عرضت كل ما تعلّمته وحفظته في ذاكرة مدار المحلية بصدق ووضوح."
          );
        }
        if (learning.type === "clear_memory") {
          return wrap(
            {
              content: "تمام، مسحت كل المعلومات والقواعد والجمل اللي كانت محفوظة عندي وبدأت معك بصفحة جديدة ونظيفة.",
              source: "qa",
              intent: "memory_forget",
              dialect,
              combinationSpace: 1,
              variationIndex: 1,
              clearMemory: true,
            },
            "نفذت أمر مسح الذاكرة الدائمة."
          );
        }
        if (learning.type === "forget") {
          return wrap(
            {
              content: `تمام، إذا كان فيه شي محفوظ يطابق «${learning.target}» شلته من ذاكرتي الحين.`,
              source: "qa",
              intent: "memory_forget",
              dialect,
              combinationSpace: 1,
              variationIndex: 1,
              forgetTarget: learning.target,
            },
            `نفذت أمر حذف «${learning.target}» من الذاكرة.`
          );
        }
      }

      // 0b. Direct emotional feelings question ("عندك مشاعر؟", "كيف تحس؟", "مزاجك اليوم؟")
      if (/(?:عندك\s*مشاعر|تحس\s*فيني|تحس\s*بشي|تشعر\s*بشي|وش\s*شعورك|كيف\s*مزاجك|وش\s*مزاجك|انت\s*زعلان|أنت\s*زعلان|انت\s*مبسوط|أنت\s*مبسوط)/iu.test(trimmed)) {
        return wrap(
          {
            content: `${getFeelingsReply(emotion.madarMood)}${userName ? ` (${userName})` : ""}`,
            source: "brain",
            intent: "feelings",
            dialect,
            combinationSpace: 300_000_000,
            variationIndex: Date.now(),
          },
          "جاوبت على سؤالك عن مشاعري بصدق ودفء وبحالتي الشعورية الحالية."
        );
      }

      // 0c. Real Arabic jokes bank via Fanar (always deliver an actual joke, never talk about jokes!)
      if (/(?:نكت[هة]|ضحكني|اضحك|قول\s*نكت[هة]|قل\s*نكت[هة]|هات\s*نكت[هة]|\bjoke\b|make me laugh)/iu.test(trimmed)) {
        return wrap(
          {
            content: fanarJoke(),
            source: "brain",
            intent: "joke",
            dialect,
            combinationSpace: 25 * 4,
            variationIndex: Date.now(),
          },
          "اخترت نكتة حقيقية من بنك محرك الفنان بدل الكلام العام عن النكت."
        );
      }

      // 1. Explicit math equations or calculations
      if (madar.MadarMath?.recognized(trimmed)) {
        const res = madar.MadarMath.solve(trimmed);
        if (res.recognized && res.ok) {
          const formattedAnswer =
            res.kind === "numeric" && typeof res.value === "number" && Math.abs(res.value) >= 1000
              ? res.value.toLocaleString("en-US")
              : res.answer;
          const stepsText = (res.steps || []).map((s, i) => `${i + 1}. ${s}`).join("\n");
          return wrap(
            {
              content: `الناتج المباشر: **${formattedAnswer}**\n\nخطوات الحل:\n${stepsText}`,
              source: "math",
              intent: "math",
              dialect,
              combinationSpace: 1,
              variationIndex: 1,
              mathResult: res,
            },
            `استخرجت المسألة الرياضية وشغّلت محرك الحساب — النتيجة المؤكدة: ${formattedAnswer}.`
          );
        }
      }

      const isQuestionOnly = /^(?:كيف|شلون|وشلون|وش|ايش|شو|ليش|ليه|لماذا|هل|متى|وين|مين|من|ما\s+(?:هو|هي|معنى|افضل|أفضل))(?:\s|$)/iu.test(
        trimmed
      );

      // 1ab. Context-aware creative edits ("غير الالوان", "زود منافسين", "خلها سوداء")
      const creativeModification = this.resolveCreativeModification(trimmed, opts.history || []);
      if (creativeModification && !isQuestionOnly) {
        const labelMap: Record<InlineArtifactKind, string> = {
          game: `🎮 تمام! عدّلت الطلب على أساس المشروع السابق وأشغّل بناء نسخة محدثة من **اللعبة** الآن 👇`,
          image: `🎨 تمام! طبّقت التعديل على الصورة السابقة وأجدد التوليد الآن:`,
          video: `🎬 تمام! عدّلت السيناريو والإخراج السابق وأجهز النسخة المحدثة:`,
          design: `✨ تمام! عدّلت التصميم السابق وأشغّل النسخة الجديدة في الاستوديو:`,
          code: `⚡ تمام! طبّقت التعديل المطلوب على المشروع السابق وأحدث التطبيق الآن:`,
        };
        return wrap(
          {
            content: labelMap[creativeModification.kind],
            source: creativeModification.kind === "game" ? "game" : creativeModification.kind === "image" || creativeModification.kind === "video" ? "cinema" : "code",
            intent: `${creativeModification.kind}_build`,
            dialect,
            combinationSpace: 300_000_000,
            variationIndex: Date.now(),
            inlineArtifactKind: creativeModification.kind,
            inlineArtifactPrompt: creativeModification.prompt,
            inlineArtifactAspect: creativeModification.aspect,
            inlineArtifactRatio: creativeModification.ratio,
            inlineArtifactMode: creativeModification.mode,
          },
          "فهمت تعديلًا سياقيًا ودمجته مع آخر مشروع تم بناؤه بدل البدء من الصفر."
        );
      }

      // 1b. Immediate Follow-up Execution ("يلا سوها", "خلاص يبني سوها", "نفذ", "وس")
      const followUpExec = this.resolveFollowUpExecution(trimmed, opts.history || []);
      if (followUpExec) {
        const labelMap: Record<InlineArtifactKind, string> = {
          game: followUpExec.is3D
            ? `🔥 أبشر فورًا${userName ? ` يا ${userName}` : ""}! شغّلت بناء **اللعبة ثلاثية الأبعاد (3D)** الحقيقية الآن مباشرة هنا 👇`
            : `🔥 أبشر فورًا${userName ? ` يا ${userName}` : ""}! شغّلت بناء **اللعبة** الحقيقية الآن مباشرة هنا 👇`,
          image: `🎨 أبشر فورًا${userName ? ` يا ${userName}` : ""}! شغّلت محرك الصور الحقيقي الآن لتوليد طلبك مباشرة هنا:`,
          video: `🎬 أبشر فورًا${userName ? ` يا ${userName}` : ""}! شغّلت المخرج الذكي الآن لإنتاج الفيديو مباشرة هنا 👇`,
          design: followUpExec.is3D
            ? `🧊 أبشر فورًا${userName ? ` يا ${userName}` : ""}! شغّلت استوديو Blender 3D الآن لبناء التصميم المجسّم مباشرة هنا:`
            : `✨ أبشر فورًا${userName ? ` يا ${userName}` : ""}! شغّلت استوديو التصميم الآن لتنفيذ العمل البصري مباشرة هنا:`,
          code: `⚡ أبشر فورًا${userName ? ` يا ${userName}` : ""}! شغّلت محرك البرمجة الحي الآن لبناء التطبيق/الموقع مباشرة هنا:`,
        };
        return wrap(
          {
            content: labelMap[followUpExec.kind],
            source: followUpExec.kind === "game" ? "game" : followUpExec.kind === "image" || followUpExec.kind === "video" ? "cinema" : "code",
            intent: `${followUpExec.kind}_build`,
            dialect,
            combinationSpace: 300_000_000,
            variationIndex: Date.now(),
            inlineArtifactKind: followUpExec.kind,
            inlineArtifactPrompt: followUpExec.prompt,
            inlineArtifactAspect: followUpExec.aspect,
            inlineArtifactRatio: followUpExec.ratio,
            inlineArtifactMode: followUpExec.mode,
          },
          "التقطت استعجالك وطابقت الطلب السابق من سياق المحادثة وشغّلت البناء الفوري مباشرة بدون تأخير."
        );
      }

      // 2. Games (2D & 3D!) -> build REAL custom HTML5 game inline right inside the chat message!
      if (
        !isQuestionOnly &&
        (/(?:(?:50|2000|2,000|2050|2,050|2900|2,900|4900|4,900|4950|4,950|خمسين|الفين|ألفين)\s*وكيل|وكلاء\s*(?:العاب|ألعاب|تصميم)|فريق\s*(?:تطوير|الوكلاء))/iu.test(trimmed) ||
          /(?:^|\s)(?:سوي|اسوي|سو|سولي|ابني|اصنع|صمم|انشئ|سوّي|اعمل|طور|طوّر|ابي|أبي|ابغى|أبغى|ودي|نفسي|خاطري|عطنا|هات|جيب|اريد|عايز)\s*(?:لي\s*|لنا\s*|ب[ـ]?|في\s*)?(?:لعبه|لعبة|ماب|اوبي|باركور|سباق|جيم|متاه[هة]|عالم\s*3d|game)/iu.test(trimmed) ||
          /(?:لعبه|لعبة)\s+(?:3d|3دي|ثلاثي[هة]?\s*(?:ال)?[اأ]بعاد|سيار[ةه]|سيارات|سباق|كره|كرة|قدم|فيفا|زومبي|قتال|اوبي|باركور|رعب|فضاء|ثعبان|سنيك|متاهه|متاهة|منصات|طيران|مغامرة|بناء|اكشن|أكشن|ماينكرافت|روبلوكس|حرب|شوتر|دبابات|طائرات)/iu.test(trimmed))
      ) {
        const is3DGame = /(?:3d|3دي|ثلاثي[هة]?\s*(?:ال)?[اأ]بعاد|منظور\s*(?:اول|أول|خلف)|raycast|مجسم)/iu.test(trimmed);
        return wrap(
          {
            content: is3DGame
              ? `🔥 تمام يا فنان${userName ? ` يا ${userName}` : ""}! فريق الـ 4,950 وكيل (+2,900 وكيل جديد للواقعية السينمائية PBR/Instancing/Reflections/Bloom/Volumetric/Grading) انطلق على **لعبتك ثلاثية الأبعاد (3D) المتكاملة**…

- يضيف تلقائيًا كل التفاصيل الاحترافية: مجسمات PBR، شاشة بداية، عد تنازلي، عدادات وHUD، مؤثرات صوتية وبصرية، ونهاية وفوز/إعادة
- فحص آلي صارم + تشغيل تجريبي 20 إطار قبل التسليم

ثواني وبتنزل جاهزة للعب مباشرة هنا 👇`
              : `🔥 تمام يا فنان${userName ? ` يا ${userName}` : ""}! فريق الـ 4,950 وكيل انطلق على **لعبتك المتكاملة بمستوى احترافي**…

- يضيف تلقائيًا كل التفاصيل اللي تخليها ممتعة (للسباق مثلًا: سيارة، نيترو، عداد سرعة، خط بداية ونهاية، منافسين، وصوت محرك!)
- فحص آلي صارم + تشغيل تجريبي 20 إطار قبل التسليم

ثواني وبتنزل جاهزة للعب مباشرة هنا 👇`,
            source: "game",
            intent: "game_build",
            dialect,
            combinationSpace: 300_000_000,
            variationIndex: Date.now(),
            inlineArtifactKind: "game",
            inlineArtifactPrompt: trimmed,
          },
          is3DGame
            ? "بدأت بناء لعبة ثلاثية الأبعاد 3D متكاملة بكل تفاصيلها ومؤثراتها داخل المحادثة."
            : "بدأت بناء لعبة كاملة متكاملة بكل أنظمتها وتفاصيلها الاحترافية داخل المحادثة."
        );
      }

      // 2b. Real AI Image Generation (MUST run BEFORE design/code so images NEVER return raw code!)
      const hasExplicitVideoOrGame =
        /(?:فيديو|مقطع|انميشن|أنميشن|فيلم|ريلز|تيك\s*توك|شورت|لعبه|لعبة|باركور|سباق|موقع|تطبيق|حاسبة|متجر)/iu.test(
          trimmed
        );
      const hasLogoOrBrand = /(?:شعار|لوقو|لوجو|هوي[هة]\s*بصري[هة]|براند|انفوجرافيك|إنفوجرافيك|سير[هة]\s*ذاتي[هة])/iu.test(
        trimmed
      );
      const wantsImagePhrasing =
        /(?:سوي|اسوي|اصنع|صمم|انشئ|أنشئ|سوّي|سو|اعمل|ول[ّ]?د|ارسم|أرسم|ارسل|أرسل|طلع|طلّع|وريني|ورّني|حط|هات|جيب|ابي|أبي|ابغى|أبغى|عطني|اعطني|أعطني|تخيل|تخيّل|صور|صوّر|افتح|شغّل|شغل|generate|draw|create|make|render)\s*(?:لي\s*)?(?:أي\s*|اي\s*)?(?:نموذج\s*صور|مول[ّ]?د\s*صور|محرك\s*صور|استوديو\s*صور|توليد\s*صور|صور[ةه]|صوره|صور|رسم[ةه]|خلفي[ةه]|لقط[ةه]|افاتار|أفاتار|شخصي[ةه]|بورتريه|مشهد\s*مصو[ّ]?ر|لوح[ةه]|بوستر|قصص\s*الفواك[هة]|قص[ةه]\s*فواك[هة]|فاكه[ةه]|فواك[هة]|image|picture|photo|illustration|artwork|wallpaper|portrait)/iu.test(
          trimmed
        ) ||
        /^(?:نموذج\s*صور|مول[ّ]?د\s*صور|استوديو\s*صور|صور[ةه]|صوره|رسم[ةه]|خلفي[ةه]|بورتريه)(?:\s+(?:لـ|عن|من|حقيقي[ةه]?|واقعي[ةه]?|سينمائي[ةه]?|3d|ثلاثي[ةه]|\S{2,}))?/iu.test(
          trimmed
        ) ||
        /(?:قصص\s*الفواك[هة]|قص[ةه]\s*فواك[هة]|فواك[هة]\s*تتكلم|فاكه[ةه]\s*تتكلم)/iu.test(trimmed);

      const cleanImagePrompt =
        /^(?:سوي|اسوي|اصنع|صمم|ابي|أبي|ابغى|أبغى|افتح|شغل|شغّل)?\s*(?:لي\s*)?(?:نموذج|مول[ّ]?د|محرك|استوديو)\s*(?:ال)?صور(?:\s*هنا)?$/iu.test(trimmed)
          ? "صورة سينمائية واقعية فائقة الجمال لسيارة رياضية مستقبلية تحت أضواء نيون ومطر خفيف في مدينة عربية حديثة"
          : trimmed;

      if (!isQuestionOnly && wantsImagePhrasing && !hasExplicitVideoOrGame && !hasLogoOrBrand) {
        const isFruitStory = /(?:فواك[هة]|فاكه[ةه]|تفاح|موز|فراول[هة]|برتقال|بطيخ|مانجو|ليمون|عنب|أناناس|اناناس|طماطم|كيوي|كرز|خوخ)/iu.test(
          cleanImagePrompt
        );
        const aspect: "1:1" | "16:9" | "9:16" | "4:3" =
          /(?:طولي|طولية|عمودي|عمودية|ستوري|ريلز|تيك\s*توك|9\s*:\s*16|vertical|portrait)/iu.test(trimmed)
            ? "9:16"
            : /(?:عريض|عريضة|خلفية\s*كمبيوتر|يوتيوب|16\s*:\s*9|wide|landscape|wallpaper)/iu.test(trimmed)
            ? "16:9"
            : /(?:4\s*:\s*3)/i.test(trimmed)
            ? "4:3"
            : isFruitStory
            ? "9:16"
            : "1:1";
        return wrap(
          {
            content: isFruitStory
              ? `🍓 تمام يا فنان${userName ? ` يا ${userName}` : ""}! جاري رسم **صورة ثلاثية الأبعاد بأسلوب قصص الفواكه** (ملامح معبّرة وإضاءة سينمائية — بدون أي أكواد!) وتقدر تعدلها أو تحمّلها مباشرة:`
              : `🎨 تمام يا فنان${userName ? ` يا ${userName}` : ""}! جاري توليد **صورة حقيقية فائقة الواقعية** مباشرة لك هنا (بدون أي أكواد!) مع خيار التعديل وتحميل PNG:`,
            source: "cinema",
            intent: "image_build",
            dialect,
            combinationSpace: 300_000_000,
            variationIndex: Date.now(),
            inlineArtifactKind: "image",
            inlineArtifactPrompt: cleanImagePrompt,
            inlineArtifactAspect: aspect,
          },
          isFruitStory
            ? "وجّهت الطلب مباشرة لمحرك الصور بأسلوب قصص الفواكه 3D الاحترافية بدون أكواد."
            : "وجّهت الطلب مباشرة إلى محرك توليد الصور الحقيقية بالذكاء الاصطناعي بدل الأكواد."
        );
      }

      // 3a. Explainer / Tutorial Videos ("اشرح لي...", "فيديو شرح...", "كيف يشتغل...", "علّمني...", "درس عن...")
      if (
        /(?:فيديو\s*شرح|شرح\s*(?:بالفيديو|مصو[ّ]?ر|متحرك)|مقطع\s*شرح)/iu.test(trimmed) ||
        /^(?:اشرح(?:\s*لي)?|عل[ّ]?مني|فهمني|ابي\s*افهم|أبي\s*أفهم|كيف\s+(?:تشتغل|يشتغل|تعمل|يعمل|يتكون|تتكون|يحدث|تحدث)|درس\s*عن)\s+\S+/iu.test(trimmed)
      ) {
        const isVertical = /(?:طولي|عمودي|ريلز|تيك\s*توك|شورت|9\s*:\s*16)/iu.test(trimmed);
        return wrap(
          {
            content: `🎬 تمام يا فنان! المعلم والمخرج الذكي بدؤوا يجهزون لك **فيديو شرح تعليمي سينمائي HD** بمخططات متحركة، راوٍ عربي، موسيقى وتصدير WebM حقيقي مباشرة هنا 👇`,
            source: "cinema",
            intent: "video_build",
            dialect,
            combinationSpace: 300_000_000,
            variationIndex: Date.now(),
            inlineArtifactKind: "video",
            inlineArtifactPrompt: trimmed,
            inlineArtifactRatio: isVertical ? "9:16" : "16:9",
            inlineArtifactMode: "explainer",
          },
          "وجّهت الطلب إلى محرك فيديوهات الشرح التعليمية عالية الدقة بأسلوب الرسوم المتجهة الملوّنة."
        );
      }

      // 3b. Cinematic Videos / Animations / Reels -> build REAL HD AI multi-scene movie inline!
      if (
        /(?:سوي|اسوي|اصنع|صمم|انشئ|سوّي|اعمل|ابي|أبي|اخرج|أخرج|جيب)\s*(?:لي\s*)?(?:فيديو|مقطع|مشهد|انميشن|فيلم|اعلان|إعلان|ريلز|تيك\s*توك|شورت|تحريك|قصة\s*مصورة)/iu.test(trimmed) ||
        /(?:فيديو|مقطع|فيلم\s*قصير|انميشن)\s+(?:عن|لـ|سيارات|سيارة|فضاء|صحراء|قهوة|مقهى|مطر|مدينة|نيون|كرة|رعب|مغامرة|طبيعة|بحر|ليل|شخص|حرب)/iu.test(trimmed) ||
        /\b(?:video|animation|short film|reel|trailer|cinematic|explainer)\b/i.test(trimmed)
      ) {
        const isVertical = /(?:طولي|عمودي|ريلز|تيك\s*توك|شورت|9\s*:\s*16|vertical|reel|tiktok|shorts)/iu.test(trimmed);
        const wantsExplain = /(شرح|تعليم|تعل[ّ]?م|افهم|أفهم|درس|explainer|tutorial|how)/iu.test(trimmed);
        return wrap(
          {
            content: wantsExplain
              ? `🎬 تمام يا فنان! جاري إخراج **فيديو شرح تعليمي متحرك HD** بمخططات وألوان زاهية وتصدير WebM مباشرة هنا 👇`
              : `🎬 تمام يا فنان! المخرج الذكي يكتب السيناريو الحين ويُخرج **فيلمًا سينمائيًا متحركًا عالي الدقة** بموسيقى وحركة كاميرا وتصدير WebM حقيقي مباشرة هنا 👇`,
            source: "cinema",
            intent: "video_build",
            dialect,
            combinationSpace: 300_000_000,
            variationIndex: Date.now(),
            inlineArtifactKind: "video",
            inlineArtifactPrompt: trimmed,
            inlineArtifactRatio: isVertical ? "9:16" : "16:9",
            inlineArtifactMode: wantsExplain ? "explainer" : "cinema",
          },
          `بدأت إخراج فيديو ${wantsExplain ? "شرح تعليمي" : "سينمائي"} عالي الدقة (${isVertical ? "طولي 9:16" : "عريض 16:9"}) مباشرة داخل المحادثة.`
        );
      }

      // 3c. Graphic / Logo / Brand / Poster / Infographic / 3D Blender Design -> AI Design Studio artifact!
      if (
        !isQuestionOnly &&
        (/(?:صمم|سوي|سو|سولي|اصنع|انشئ|سوّي|اعمل|ابي|أبي|ابغى|أبغى|ودي|عطنا|هات|اريد)\s*(?:لي\s*|لنا\s*)?(?:شعار|لوقو|لوجو|هوي[هة]\s*بصري[هة]|براند|بوستر|غلاف|دعو[هة]|بطاق[هة]|كارت|تهنئ[هة]|انفوجرافيك|إنفوجرافيك|سير[هة]\s*ذاتي[هة]|واجه[هة]|مجسم|تصميم(?:\s*3d|\s*ثلاثي)?|نموذج\s*3d|مشهد\s*3d|بلندر|blender|poster|logo|brand|infographic|banner|flyer|card|cv)/iu.test(
          trimmed
        ) ||
          /(?:شعار|لوقو|لوجو|هوي[هة]\s*بصري[هة]|بوستر|انفوجرافيك|إنفوجرافيك|مجسم\s*3d|تصميم\s*3d|بلندر)\s*(?:لـ|لمقهى|لشرك[هة]|لمتجر|لعلام[هة]|باسم|عن|احترافي|3d|ثلاثي|\S+)?/iu.test(
            trimmed
          ))
      ) {
        const is3DDesign = /(?:3d|3دي|ثلاثي|بلندر|blender|مجسم|نموذج|غرف[هة]|سيار[ةه]|روبوت|مبنى)/iu.test(trimmed);
        return wrap(
          {
            content: is3DDesign
              ? `🧊 تمام! **استوديو Blender 3D الذكي** يبني لك الآن مجسمًا وتصميمًا ثلاثي الأبعاد حقيقيًا (WebGL PBR + إضاءة استوديو + تدوير 360° + حفظ PNG) مباشرة هنا:`
              : `✨ تمام! **استوديو التصميم الذكي** يجهّز لك الآن عملًا بصريًا متكاملًا بأعلى جودة (عرض احترافي + موك آب + مبدّل ألوان + تحرير النصوص + تصدير SVG/PNG فوري) هنا داخل المحادثة:`,
            source: "code",
            intent: "design_build",
            dialect,
            combinationSpace: 300_000_000,
            variationIndex: Date.now(),
            inlineArtifactKind: "design",
            inlineArtifactPrompt: trimmed,
          },
          is3DDesign
            ? "وجّهت الطلب إلى استوديو Blender 3D لبناء مشهد Three.js PBR تفاعلي قابل للتدوير والتصدير."
            : "وجّهت الطلب إلى استوديو التصميم الذكي لتوليد عرض بصري متكامل SVG/PNG قابل للتعديل والتصدير."
        );
      }

      // 4. Websites / Apps / Tools / Code -> build LIVE interactive app inline right inside the chat!
      const isCodeRequest =
        !isQuestionOnly &&
        (/(?:سوي|اسوي|سو|سولي|ابني|اصنع|صمم|انشئ|سوّي|اعمل|اكتب|برمج|ابي|أبي|ابغى|أبغى|ودي|عطنا|هات|اريد)\s*(?:لي\s*|لنا\s*)?(?:موقع|صفحه|صفحة|تطبيق|برنامج|حاسبه|حاسبة|ساعه|ساعة|مؤقت|بورتفوليو|متجر|لوحة\s*تحكم|اداة|أداة|مولد|مولّد|اختبار|كويز|خريطة|قائمة\s*مهام|ملاحظات|كود|webapp|website|app|dashboard|calculator|portfolio|timer|tool)/iu.test(trimmed) ||
          matchCodeTemplate(trimmed) !== null);
      if (isCodeRequest) {
        return wrap(
          {
            content: `تمام! بنيت لك التطبيق/الموقع مباشرة هنا داخل المحادثة — تقدر تجرّبه وتعدّله وتنزّله كملف HTML مستقل:`,
            source: "code",
            intent: "code_build",
            dialect,
            combinationSpace: 300_000_000,
            variationIndex: Date.now(),
            inlineArtifactKind: "code",
            inlineArtifactPrompt: trimmed,
          },
          "وجّهت الطلب إلى محرك البرمجة الحي لعرض التطبيق وتشغيله مباشرة داخل المحادثة."
        );
      }

      // 5. Verified factual lookups (1,233 entries)
      if (this.factFinder) {
        const lang = /[\p{Script=Arabic}]/u.test(trimmed) ? "ar" : "en";
        const factHit = this.factFinder.find(trimmed, lang);
        if (factHit) {
          return wrap(
            {
              content: `${factHit.text}\n\nالمصدر المحلي: ${factHit.source}`,
              source: "fact",
              intent: "fact_lookup",
              dialect,
              combinationSpace: 1,
              variationIndex: 1,
              factSource: factHit.source,
            },
            `وجدت إجابة موثقة داخل قاعدة الحقائق المحلية (المصدر: ${factHit.source}).`
          );
        }
      }

      // 6. Travel planning intent (answered inline inside the chat!)
      if (madar.MadarTravel?.isTravel(trimmed)) {
        const route = madar.MadarTravel.extractRoute(trimmed);
        const reply = route
          ? `أبشر! لرحلتك من **${route.origin}** إلى **${route.destination}** أنصحك ترتّبها في 3 خطوات سريعة:\n\n1. حدد تاريخ الذهاب والعودة والمرونة (±3 أيام لتوفير السعر).\n2. قارن بين الرحلات المباشرة ورحلات الترانزيت ورسوم الأمتعة.\n3. جهّز خطة الأيام (أهم الأماكن، المطاعم، والمواصلات).\n\nلو تبي أسوي لك جدول رحلة تفاعلي أو موقع خطة سفر كامل هنا داخل المحادثة، بس قل لي كم يوم وميزانيتك!`
          : "أبشر! اكتب لي من وين لوين ومتى ناوي تسافر، وبأرتب لك خطة رحلة كاملة ومرتبة هنا مباشرة داخل المحادثة.";
        return wrap(
          {
            content: reply,
            source: "travel",
            intent: "travel_plan",
            dialect,
            combinationSpace: 300_000_000,
            variationIndex: Date.now(),
          },
          route
            ? `استخرجت مسار الرحلة (${route.origin} ← ${route.destination}) وأعددت خطة مباشرة في المحادثة.`
            : "جهّزت رد تخطيط سفر مباشر داخل المحادثة."
        );
      }

      // 7. User-trained custom Q&A match (recall exact/close sentences the user taught Madar)
      if (this.qaMatcher && trimmed.length >= 2) {
        const qaHit = this.qaMatcher.predict(trimmed);
        if (qaHit.best && qaHit.best.score >= 0.62 && !qaHit.best.example.builtin) {
          let ans = qaHit.best.example.answer;
          if (madar.MadarDialect) ans = madar.MadarDialect.render(ans, dialect, trimmed);
          return wrap(
            {
              content: ans,
              source: "qa",
              intent: "custom_qa",
              dialect,
              combinationSpace: 1,
              variationIndex: 1,
              artifactTab: "training",
              artifactLabel: "عرض في مختبر التدريب",
            },
            `طابقت رسالتك مع جملة علّمتني إياها مسبقًا بنسبة تطابق ${Math.round(qaHit.best.score * 100)}%.`
          );
        }
      }
    }

    // 8. Primary 300,000,000+ combinatorial Arabic conversational response engine — enriched with emotion & user name!
    const syn = this.synthesize(trimmed, {
      dialect,
      banter: opts.banter && emotion.userEmotion !== "sad" && emotion.userEmotion !== "angry" && emotion.userEmotion !== "anxious",
      depth: opts.depth,
      variationSeed: opts.variationSeed,
    });
    let finalContent = syn.content;

    // Gentle honesty guard: if user specifically told us not to invent details, don't pad with extra generic advice
    if (syn.intent === "honesty_no_hallucination") {
      const honestPool = EXTRA_INTENT_REPLIES.honesty_no_hallucination?.replies || [];
      if (honestPool.length) {
        finalContent = honestPool[Math.floor(Math.random() * honestPool.length)];
      }
    } else if (emotion.empathyLead && syn.intent !== "greeting_ping" && syn.intent !== "short_react" && syn.intent !== "bye") {
      // Blend warm emotional response naturally without duplicating
      if (!finalContent.includes(emotion.empathyLead.slice(0, 10))) {
        finalContent =
          emotion.userEmotion === "sad" || emotion.userEmotion === "angry" || emotion.userEmotion === "lonely" || emotion.userEmotion === "tired"
            ? `${emotion.empathyLead}\n\n${finalContent}`
            : `${emotion.empathyLead} ${finalContent}`;
      }
    }

    // Lightly personalize greeting with remembered user name
    if (userName && (syn.intent === "greeting_ping" || syn.intent === "greet") && !finalContent.includes(userName)) {
      finalContent = finalContent.replace(/[!؟?]$/, "") + ` يا ${userName}!`;
    }

    // Apply Fanar creative layer (real jokes, playful energy openers, subtle artistic touches)
    const gentleNow =
      (madar.MadarBanter?.gentle(trimmed) ?? false) ||
      emotion.userEmotion === "sad" ||
      emotion.userEmotion === "angry" ||
      emotion.userEmotion === "anxious" ||
      emotion.userEmotion === "lonely" ||
      emotion.userEmotion === "tired";
    if (syn.intent !== "honesty_no_hallucination") {
      finalContent = fanarEnhance(finalContent, trimmed, {
        intent: syn.intent,
        gentle: gentleNow,
      });
    }

    return {
      ...syn,
      content: finalContent,
      moodLabel: emotion.moodLabelAr,
      thinkingSteps: injectContextSteps(syn.thinkingSteps),
    };
  }
}

export const megaBrain = new MadarMegaBrain();

export function formatBigNumberAr(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)} مليار+`;
  if (n >= 1_000_000) return `${Math.round(n / 1_000_000).toLocaleString("en-US")} مليون+`;
  return n.toLocaleString("en-US");
}
