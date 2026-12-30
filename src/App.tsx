import React, { useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  ArrowUp,
  BookOpen,
  Brain,
  Code2,
  Crown,
  Film,
  Gamepad2,
  HelpCircle,
  Image as ImageIcon,
  Loader2,
  LogOut,
  Menu,
  MessageSquarePlus,
  Moon,
  Palette,
  Phone,
  PlugZap,
  Share2,
  Sparkles,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { AuthGate } from "@/src/components/AuthGate";
import { DesignStudioModal } from "@/src/components/DesignStudioModal";
import { MadarLogo } from "@/src/components/MadarLogo";
import { McpToolsModal } from "@/src/components/McpToolsModal";
import { MemoryDrawer } from "@/src/components/MemoryDrawer";
import { MessageItem, ThinkingBubble } from "@/src/components/MessageItem";
import { OwnerPanelModal } from "@/src/components/OwnerPanelModal";
import { PlansModal } from "@/src/components/PlansModal";
import { ShareWhatsAppModal } from "@/src/components/ShareWhatsAppModal";
import { VoiceCallModal, type VoiceCallClientAction } from "@/src/components/VoiceCallModal";
import { authFetch, setActivePlanHeader } from "@/src/lib/auth-fetch";
import {
  consumeTokens,
  fetchUserProfile,
  signOutAccount,
  touchPresence,
  type UserProfileRecord,
} from "@/src/lib/account-service";
import { auth, testConnection } from "@/src/lib/firebase";
import { fixMistypedKeyboardLayout } from "@/src/lib/keyboard-fixer";
import { getMadar } from "@/src/lib/madar-globals";
import { loadEnabledMcpTools, saveEnabledMcpTools } from "@/src/lib/mcp-tools";
import { megaBrain } from "@/src/lib/mega-brain";
import {
  getUserRules,
  loadUserMemory,
  saveUserMemory,
} from "@/src/lib/memory-store";
import {
  computeEffectiveDailyLimit,
  computeUsedToday,
  estimateActionCost,
  hasEnoughTokens,
  PLANS,
} from "@/src/lib/plans";
import type {
  ChatMessage,
  Conversation,
  DialectId,
  InlineArtifactKind,
  InlineBuiltCode,
  InlineBuiltDesign,
  InlineBuiltGame,
  InlineBuiltVideo,
  MadarSettings,
  QAExample,
  ReplyDepth,
  InlineBuiltImage,
  UserMemoryItem,
} from "@/src/types/madar";

const STORAGE_KEYS = {
  chats: "madar_v3_chats",
  settings: "madar_v2_settings",
  qa: "madar_v2_custom_qa",
};

const STARTER_PROMPTS = [
  {
    title: "لعبة سيارة كاملة (عداد سرعة + بداية + نهاية)",
    text: "سوي لعبة سيارة سباق 3D كاملة فيها عداد سرعة ونيترو وبداية ونهاية",
  },
  {
    title: "صورة حقيقية بالذكاء (بدون أكواد)",
    text: "سوي صورة واقعية سينمائية لسيارة رياضية وقت الغروب على طريق ساحلي",
  },
  {
    title: "فيديو شرح تعليمي HD",
    text: "فيديو شرح كيف تعمل الجاذبية والثقوب السوداء في الفضاء بألوان زاهية",
  },
  {
    title: "تصميم هوية وشعار 3D (بلندر)",
    text: "صمم لي شعار وهوية بصرية ثلاثية الأبعاد بأسلوب Blender لمقهى عربي فاخر باسم «بن مدار» مع موك آب وألوان متعددة",
  },
];

const DEPTH_OPTIONS: Array<{ id: ReplyDepth; label: string }> = [
  { id: "concise", label: "مختصر" },
  { id: "balanced", label: "متوازن" },
  { id: "detailed", label: "عميق" },
];

const LOCAL_ONLY_INTENTS = new Set([
  "joke",
  "feelings",
  "teach_memory",
  "show_memory",
  "forget_memory",
  "clear_memory",
]);

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function createConversation(): Conversation {
  return {
    id: "chat-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
    title: "محادثة جديدة",
    messages: [],
    updatedAt: Date.now(),
  };
}

function compactConversationsForStorage(conversations: Conversation[]): Conversation[] {
  let keptArtifacts = 0;
  let keptImages = 0;
  return conversations.slice(0, 30).map((c) => ({
    ...c,
    messages: c.messages.map((m) => {
      if (m.builtGame || m.builtVideo || m.builtCode || m.builtDesign || m.builtImage) {
        const keepImg = Boolean(m.builtImage && keptImages < 1 && (m.builtImage.imageUrl?.length || 0) < 900_000);
        if (keepImg) keptImages++;
        if (keptArtifacts < 2) {
          keptArtifacts++;
          return keepImg ? m : { ...m, builtImage: undefined };
        }
        return {
          ...m,
          builtGame: undefined,
          builtVideo: undefined,
          builtCode: undefined,
          builtDesign: undefined,
          builtImage: keepImg ? m.builtImage : undefined,
        };
      }
      return m;
    }),
  }));
}

export function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [plansOpen, setPlansOpen] = useState(false);
  const [ownerPanelOpen, setOwnerPanelOpen] = useState(false);
  const [designStudioOpen, setDesignStudioOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [mcpOpen, setMcpOpen] = useState(false);
  const [voiceCallOpen, setVoiceCallOpen] = useState(false);
  const [enabledMcpTools, setEnabledMcpTools] = useState<string[]>(() => loadEnabledMcpTools());
  const [askMode, setAskMode] = useState(false);

  const [settings, setSettings] = useState<MadarSettings>(() => {
    const loaded = loadJSON<MadarSettings>(STORAGE_KEYS.settings, {
      dialect: "saudi",
      banter: true,
      depth: "detailed",
      theme: "light",
      thinking: true,
    });
    return { ...loaded, thinking: loaded.thinking ?? true };
  });

  const [conversations, setConversations] = useState<Conversation[]>(() => {
    const saved = loadJSON<Conversation[]>(STORAGE_KEYS.chats, []);
    return saved.length ? saved : [createConversation()];
  });

  const [activeChatId, setActiveChatId] = useState<string>(() => conversations[0]?.id || "");
  const [input, setInput] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );
  const [toast, setToast] = useState<string>("");
  const [customQA, setCustomQA] = useState<QAExample[]>(() => loadJSON<QAExample[]>(STORAGE_KEYS.qa, []));
  const [userMemory, setUserMemory] = useState<UserMemoryItem[]>(() => loadUserMemory());
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [brainStats, setBrainStats] = useState({ facts: 1233, sourceReplies: 10222, arBase: 1500, intents: 42 });
  const [kbStats, setKbStats] = useState<{ totalPlaybooks: number; palettes: number; totalAgents: number }>({
    totalPlaybooks: 14,
    palettes: 8,
    totalAgents: 4950,
  });
  const userRules = useMemo(() => getUserRules(userMemory), [userMemory]);
  const [pendingThinking, setPendingThinking] = useState<{
    chatId: string;
    steps: string[];
    visibleCount: number;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const thinkTimersRef = useRef<number[]>([]);

  const activeChat = useMemo(
    () => conversations.find((c) => c.id === activeChatId) || conversations[0],
    [conversations, activeChatId]
  );

  // Firebase Auth & Profile lifecycle
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setAuthReady(true);
        return;
      }
      try {
        const existing = await fetchUserProfile(user.uid);
        setProfile(existing);
        if (existing) {
          touchPresence(user.uid, true);
        }
      } catch {
        setProfile(null);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!profile) {
      setActivePlanHeader("free");
      return;
    }
    const tier =
      profile.role === "owner" || profile.grantFreeAll
        ? "owner"
        : profile.plan === "max" || profile.plan === "pro"
        ? profile.plan
        : "free";
    setActivePlanHeader(tier);
  }, [profile]);

  // Low-frequency presence heartbeat (90s interval, only while tab is visible)
  useEffect(() => {
    if (!profile?.uid) return;
    const uid = profile.uid;
    touchPresence(uid, true);

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        touchPresence(uid, true);
      }
    }, 90_000);

    const onVis = () => {
      touchPresence(uid, document.visibilityState === "visible");
    };
    const onUnload = () => {
      touchPresence(uid, false);
    };

    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [profile?.uid]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", settings.theme === "dark");
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    megaBrain.init(customQA).then((stats) => {
      if (stats.facts > 0 || stats.arBase > 0) setBrainStats(stats);
    });
    fetch("/api/kb/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.totalPlaybooks === "number" && typeof d.palettes === "number") {
          setKbStats({
            totalPlaybooks: d.totalPlaybooks,
            palettes: d.palettes,
            totalAgents: typeof d.totalAgents === "number" ? d.totalAgents : 4950,
          });
        }
      })
      .catch(() => {
        // silent fallback
      });
  }, []);

  useEffect(() => {
    megaBrain.rebuildQA(customQA);
    try {
      localStorage.setItem(STORAGE_KEYS.qa, JSON.stringify(customQA));
    } catch {
      // ignore
    }
  }, [customQA]);

  useEffect(() => {
    saveUserMemory(userMemory);
  }, [userMemory]);

  useEffect(() => {
    saveEnabledMcpTools(enabledMcpTools);
  }, [enabledMcpTools]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.chats,
        JSON.stringify(compactConversationsForStorage(conversations))
      );
    } catch {
      // ignore quota errors
    }
  }, [conversations]);

  const clearThinkTimers = () => {
    thinkTimersRef.current.forEach((id) => window.clearTimeout(id));
    thinkTimersRef.current = [];
  };

  useEffect(() => {
    return () => clearThinkTimers();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeChat?.messages.length, pendingThinking?.visibleCount]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? "" : prev));
    }, 3000);
  };

  const handleSaveMemoryFromAction = (kind: string, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const validKind: UserMemoryItem["kind"] =
      kind === "name" || kind === "preference" || kind === "rule" ? kind : "fact";
    setUserMemory((prev) => {
      const nextEntry: UserMemoryItem = {
        id: "mem-" + Date.now() + "-" + Math.random().toString(36).slice(2, 5),
        kind: validKind,
        text: clean,
        createdAt: Date.now(),
      };
      if (validKind === "name") {
        return [nextEntry, ...prev.filter((i) => i.kind !== "name")];
      }
      const exists = prev.some((i) => i.kind === validKind && i.text.trim() === clean);
      return exists ? prev : [nextEntry, ...prev];
    });
    showToast("تم حفظ المعلومة في ذاكرة مدار");
  };

  const handleVoiceTriggerAction = (action: VoiceCallClientAction) => {
    if (action.type === "memory" && action.text) {
      handleSaveMemoryFromAction(action.kind, action.text);
      return;
    }
    if (action.type === "build" && action.prompt) {
      const buildPrompt = action.prompt.trim();
      if (!buildPrompt) return;
      const validKind: InlineArtifactKind =
        action.kind === "game" ||
        action.kind === "video" ||
        action.kind === "design" ||
        action.kind === "code" ||
        action.kind === "image"
          ? action.kind
          : "design";
      setVoiceCallOpen(false);
      showToast("جاري تنفيذ طلبك الإبداعي داخل المحادثة...");
      window.setTimeout(() => {
        sendMessage(buildPrompt, { kind: validKind, prompt: buildPrompt });
      }, 180);
    }
  };

  const handleNewChat = () => {
    const next = createConversation();
    setConversations((prev) => [next, ...prev]);
    setActiveChatId(next.id);
    if (window.innerWidth < 1024) setSidebarOpen(false);
  };

  const handleDeleteChat = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConversations((prev) => {
      const filtered = prev.filter((c) => c.id !== id);
      if (!filtered.length) {
        const fresh = createConversation();
        setActiveChatId(fresh.id);
        return [fresh];
      }
      if (activeChatId === id) setActiveChatId(filtered[0].id);
      return filtered;
    });
  };

  const handleSaveArtifact = (
    messageId: string,
    patch: {
      builtGame?: InlineBuiltGame;
      builtVideo?: InlineBuiltVideo;
      builtCode?: InlineBuiltCode;
      builtDesign?: InlineBuiltDesign;
      builtImage?: InlineBuiltImage;
    }
  ) => {
    setConversations((prev) =>
      prev.map((c) => ({
        ...c,
        messages: c.messages.map((m) => (m.id === messageId ? { ...m, ...patch } : m)),
      }))
    );
  };

  const sendMessage = async (
    overrideText?: string,
    forcedAction?: { kind: InlineArtifactKind; prompt: string }
  ) => {
    const rawText = (overrideText ?? input).trim();
    if (!rawText || !activeChat || !profile) return;
    if (pendingThinking && !forcedAction) return;
    if (forcedAction) {
      clearThinkTimers();
      setPendingThinking(null);
    }

    const kbFix = fixMistypedKeyboardLayout(rawText);
    const text = kbFix.wasConverted ? kbFix.corrected : rawText;

    const historyForBrain = activeChat.messages.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
      inlineArtifactKind: m.inlineArtifactKind,
      inlineArtifactPrompt: m.inlineArtifactPrompt,
    }));

    const reply = forcedAction
      ? {
          content:
            forcedAction.kind === "game"
              ? "🔥 أبشر فورًا! شغّلت فريق البناء لتجهيز لعبتك مباشرة هنا 👇"
              : forcedAction.kind === "image"
              ? "🎨 أبشر فورًا! جاري رسم الصورة الحقيقية مباشرة هنا:"
              : forcedAction.kind === "video"
              ? "🎬 أبشر فورًا! المخرج الذكي يجهز الفيديو الآن مباشرة هنا 👇"
              : forcedAction.kind === "design"
              ? "🧊 أبشر فورًا! استوديو التصميم 3D يبني تصميمك الآن مباشرة هنا:"
              : "⚡ أبشر فورًا! جاري بناء التطبيق وتشغيله مباشرة هنا:",
          source: (forcedAction.kind === "game" ? "game" : forcedAction.kind === "image" || forcedAction.kind === "video" ? "cinema" : "code") as ChatMessage["source"],
          intent: `${forcedAction.kind}_build`,
          dialect: settings.dialect === "auto" ? ("saudi" as DialectId) : settings.dialect,
          combinationSpace: 300_000_000,
          variationIndex: Date.now(),
          inlineArtifactKind: forcedAction.kind,
          inlineArtifactPrompt: forcedAction.prompt,
          thinkingSteps: ["نفّذت طلبك فورًا وشغّلت المحرك المختص داخل المحادثة."],
          moodLabel: undefined,
          learnedQA: undefined,
          learnedMemory: undefined,
          clearMemory: false,
          forgetTarget: undefined,
          mathResult: undefined,
          factSource: undefined,
          inlineArtifactAspect: undefined,
          inlineArtifactRatio: undefined,
          inlineArtifactMode: undefined,
        }
      : megaBrain.respond(rawText, {
          dialect: settings.dialect,
          banter: settings.banter,
          depth: settings.depth,
          memory: userMemory,
          customQA,
          history: historyForBrain,
        });

    const cost = estimateActionCost(reply.inlineArtifactKind, text);
    if (!hasEnoughTokens(profile, cost)) {
      showToast("انتهى رصيد التوكنز اليومي — يتجدد غدًا أو اطلب ترقية Pro / Max.");
      setPlansOpen(true);
      return;
    }

    const targetChatId = activeChat.id;
    const isFirst = activeChat.messages.length === 0;
    const historySnapshot = activeChat.messages.slice(-10).map((m) => ({
      role: m.role,
      content: m.inlineArtifactPrompt
        ? `${m.content.slice(0, 260)} [طلب بناء ${m.inlineArtifactKind || ""}: ${m.inlineArtifactPrompt.slice(0, 180)}]`
        : m.content.slice(0, 450),
    }));

    const userMsg: ChatMessage = {
      id: "u-" + Date.now(),
      role: "user",
      content: rawText,
      createdAt: Date.now(),
    };

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== targetChatId) return c;
        return {
          ...c,
          title: isFirst ? text.slice(0, 36) : c.title,
          messages: [...c.messages, userMsg],
          updatedAt: Date.now(),
        };
      })
    );

    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    // Deduct daily tokens (Owner / grantFreeAll are automatically exempt)
    if (profile.role !== "owner" && !profile.grantFreeAll) {
      consumeTokens(profile, cost)
        .then((updated) => setProfile(updated))
        .catch(() => {
          // soft guard
        });
    }

    const commitAssistant = (
      contentText: string,
      thinkingMs?: number,
      smartUsed?: boolean,
      followUpQuestions?: string[],
      overrideArtifact?: {
        kind: InlineArtifactKind;
        prompt: string;
        aspect?: "1:1" | "16:9" | "9:16" | "4:3";
        ratio?: "16:9" | "9:16";
        mode?: "cinema" | "explainer";
      },
      toolsUsed?: Array<{ name: string; labelAr: string }>
    ) => {
      if (reply.learnedQA) {
        const { question, answer } = reply.learnedQA;
        setCustomQA((prev) => {
          const exists = prev.findIndex((item) => item.question.trim() === question.trim());
          const nextItem: QAExample = {
            id: "qa-chat-" + Date.now(),
            question,
            answer,
            builtin: false,
          };
          if (exists >= 0) {
            const updated = [...prev];
            updated[exists] = nextItem;
            return updated;
          }
          return [nextItem, ...prev];
        });
        showToast("تم حفظ جملتك الجديدة في ذاكرة مدار");
      }

      if (reply.learnedMemory) {
        const memItem = reply.learnedMemory;
        setUserMemory((prev) => {
          const nextEntry: UserMemoryItem = {
            id: "mem-" + Date.now() + "-" + Math.random().toString(36).slice(2, 5),
            ...memItem,
            createdAt: Date.now(),
          };
          if (memItem.kind === "name") {
            return [nextEntry, ...prev.filter((i) => i.kind !== "name")];
          }
          const exists = prev.some(
            (i) => i.kind === memItem.kind && i.text.trim() === memItem.text.trim()
          );
          return exists ? prev : [nextEntry, ...prev];
        });
        showToast("تم حفظ المعلومة في ذاكرة مدار");
      }

      if (reply.clearMemory) {
        setUserMemory([]);
        setCustomQA([]);
        showToast("تم مسح ذاكرة مدار");
      } else if (reply.forgetTarget) {
        const target = reply.forgetTarget.toLowerCase();
        setUserMemory((prev) => prev.filter((i) => !i.text.toLowerCase().includes(target)));
        setCustomQA((prev) =>
          prev.filter(
            (q) =>
              !q.question.toLowerCase().includes(target) &&
              !q.answer.toLowerCase().includes(target)
          )
        );
        showToast("تم حذف العنصر من ذاكرة مدار");
      }

      const aiMsg: ChatMessage = {
        id: "a-" + (Date.now() + 1),
        role: "assistant",
        content: contentText,
        createdAt: Date.now(),
        userQuery: text,
        source: smartUsed ? "brain" : reply.source,
        intent: reply.intent,
        dialect: reply.dialect,
        combinationSpace: smartUsed ? undefined : reply.combinationSpace,
        variationIndex: reply.variationIndex,
        inlineArtifactKind: overrideArtifact?.kind ?? reply.inlineArtifactKind,
        inlineArtifactPrompt: overrideArtifact?.prompt ?? reply.inlineArtifactPrompt,
        inlineArtifactRatio: overrideArtifact?.ratio ?? reply.inlineArtifactRatio,
        inlineArtifactAspect: overrideArtifact?.aspect ?? reply.inlineArtifactAspect,
        inlineArtifactMode: overrideArtifact?.mode ?? reply.inlineArtifactMode,
        mathResult: reply.mathResult,
        factSource: smartUsed ? undefined : reply.factSource,
        thinkingSteps: reply.thinkingSteps,
        thinkingMs,
        moodLabel: reply.moodLabel,
        followUpQuestions: followUpQuestions && followUpQuestions.length > 0 ? followUpQuestions : undefined,
        toolsUsed: toolsUsed && toolsUsed.length > 0 ? toolsUsed : undefined,
      };
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== targetChatId) return c;
          return {
            ...c,
            messages: [...c.messages, aiMsg],
            updatedAt: Date.now(),
          };
        })
      );
      setPendingThinking(null);
    };

    // Live AI build artifacts commit immediately so progress streams inside the message
    if (reply.inlineArtifactKind) {
      commitAssistant(reply.content, undefined, false);
      return;
    }

    const shouldUseSmartAI =
      reply.source !== "math" &&
      reply.source !== "qa" &&
      !reply.learnedMemory &&
      !reply.learnedQA &&
      !reply.clearMemory &&
      !reply.forgetTarget &&
      !LOCAL_ONLY_INTENTS.has(reply.intent || "");

    const startTime = Date.now();
    if (shouldUseSmartAI) {
      clearThinkTimers();
      setPendingThinking({
        chatId: targetChatId,
        steps: [
          "أفهم سياق كلامك ومشاعرك بدقة...",
          "أراجع ذاكرتي وقواعدك المحفوظة...",
          "أصيغ لك ردًا ذكيًا وطبيعيًا...",
        ],
        visibleCount: 2,
      });

      try {
        const memoryFacts = userMemory
          .filter((m) => m.kind === "fact" || m.kind === "preference")
          .map((m) => m.text)
          .slice(0, 12);

        const resp = await authFetch("/api/chat/smart", {
          method: "POST",
          body: JSON.stringify({
            message: rawText,
            history: historySnapshot,
            dialect: settings.dialect,
            depth: settings.depth,
            moodLabel: reply.moodLabel || "",
            userName: profile.displayName,
            banter: settings.banter,
            plan: profile.plan,
            userRules,
            memoryFacts,
            askQuestionsMode: askMode,
            enabledMcpTools,
          }),
        });

        if (resp.ok) {
          const data = await resp.json();
          const toolsUsed = Array.isArray(data?.toolsUsed)
            ? data.toolsUsed
                .filter(
                  (t: unknown): t is { name: string; labelAr: string } =>
                    Boolean(
                      t &&
                        typeof t === "object" &&
                        typeof (t as { name?: unknown }).name === "string" &&
                        typeof (t as { labelAr?: unknown }).labelAr === "string"
                    )
                )
                .slice(0, 6)
            : [];

          if (Array.isArray(data?.clientActions)) {
            for (const act of data.clientActions as VoiceCallClientAction[]) {
              if (act?.type === "memory" && act.text) {
                handleSaveMemoryFromAction(act.kind, act.text);
              }
            }
          }

          const correctedNotice =
            typeof data?.correctedMessage === "string" && data.correctedMessage.trim()
              ? data.correctedMessage.trim()
              : kbFix.wasConverted
              ? kbFix.corrected
              : "";

          const resolvedActionKind: InlineArtifactKind | undefined =
            data?.actionKind === "game" ||
            data?.actionKind === "video" ||
            data?.actionKind === "design" ||
            data?.actionKind === "code" ||
            data?.actionKind === "image"
              ? data.actionKind
              : data?.wantsImage
              ? "image"
              : undefined;

          if (resolvedActionKind) {
            const actionPrompt = String(data.actionPrompt || data.imagePrompt || text).trim();
            const isFruit = /(?:فواك[هة]|فاكه[ةه]|تفاح|موز|فراول[هة]|برتقال|بطيخ|مانجو|ليمون)/iu.test(
              `${text} ${actionPrompt}`
            );
            const isVertical = /(?:طولي|عمودي|ريلز|تيك\s*توك|شورت|9\s*:\s*16)/iu.test(
              `${text} ${actionPrompt}`
            );
            const prefix = correctedNotice
              ? `💡 *(صححتها من لوحة المفاتيح: «${correctedNotice}»)*\n\n`
              : "";
            const defaultMsgs: Record<InlineArtifactKind, string> = {
              image: isFruit
                ? "🍓 أبشر! جاري رسم صورة ثلاثية الأبعاد بأسلوب قصص الفواكه مباشرة هنا:"
                : "🎨 أبشر! جاري توليد صورة حقيقية فائقة الواقعية مباشرة هنا:",
              game: "🔥 أبشر! فريق الـ 4,950 وكيل بدأ بناء لعبتك التفاعلية الآن مباشرة هنا 👇",
              video: "🎬 أبشر! المخرج الذكي بدأ إنتاج الفيديو الآن مباشرة هنا 👇",
              design: "🧊 أبشر! استوديو التصميم 3D يبني عملك البصري الآن مباشرة هنا 👇",
              code: "⚡ أبشر! محرك البرمجة الحي يبني التطبيق ويشغّله الآن مباشرة هنا 👇",
            };
            const replyLine =
              typeof data?.reply === "string" && data.reply.trim()
                ? data.reply.trim()
                : defaultMsgs[resolvedActionKind];

            commitAssistant(
              prefix + replyLine,
              Date.now() - startTime,
              true,
              undefined,
              {
                kind: resolvedActionKind,
                prompt: actionPrompt,
                aspect: resolvedActionKind === "image" ? (isFruit || isVertical ? "9:16" : "1:1") : undefined,
                ratio: resolvedActionKind === "video" ? (isVertical ? "9:16" : "16:9") : undefined,
                mode: resolvedActionKind === "video" && /(?:شرح|تعليم|افهم|درس)/iu.test(actionPrompt) ? "explainer" : "cinema",
              },
              toolsUsed
            );
            return;
          }
          if (data?.reply && typeof data.reply === "string") {
            const userExplicitQuestions =
              askMode ||
              /(?:اس[أا]لني|اختبرني|وجه لي اسئل[هة]|4 اسئل[هة]|اربع اسئل[هة]|اسئله خيارات)/iu.test(
                text
              );
            const qs =
              userExplicitQuestions && Array.isArray(data.followUpQuestions)
                ? data.followUpQuestions
                    .map((x: unknown) => String(x || "").trim())
                    .filter(Boolean)
                    .slice(0, 4)
                : [];
            const rawReply = String(data.reply).trim();
            const needsNotice =
              correctedNotice &&
              !rawReply.includes(correctedNotice) &&
              !rawReply.includes("لوحة المفاتيح");
            const finalReply = needsNotice
              ? `💡 *(فهمتها من لوحة المفاتيح: «${correctedNotice}»)*\n\n${rawReply}`
              : rawReply;
            commitAssistant(finalReply, Date.now() - startTime, true, qs, undefined, toolsUsed);
            return;
          }
        }
      } catch {
        // graceful fallback to local megaBrain below
      }
      commitAssistant(reply.content, Date.now() - startTime, false);
      return;
    }

    const useThinking = settings.thinking !== false;
    if (!useThinking) {
      commitAssistant(reply.content, undefined, false);
      return;
    }

    clearThinkTimers();
    const steps = reply.thinkingSteps.length ? reply.thinkingSteps : ["قرأت رسالتك وأجهز الرد المناسب..."];
    const stepDelay = reply.source === "brain" && text.length < 18 ? 290 : 370;
    const totalMs = steps.length * stepDelay + 180;

    setPendingThinking({ chatId: targetChatId, steps, visibleCount: 1 });

    for (let i = 2; i <= steps.length; i++) {
      const tid = window.setTimeout(() => {
        setPendingThinking((prev) =>
          prev && prev.chatId === targetChatId ? { ...prev, visibleCount: i } : prev
        );
      }, (i - 1) * stepDelay);
      thinkTimersRef.current.push(tid);
    }

    const doneId = window.setTimeout(() => {
      commitAssistant(reply.content, totalMs, false);
    }, totalMs);
    thinkTimersRef.current.push(doneId);
  };

  const handleRegenerate = async (msg: ChatMessage) => {
    if (!msg.userQuery || !activeChat || pendingThinking || !profile) return;
    const targetChatId = activeChat.id;
    const reply = megaBrain.respond(msg.userQuery, {
      dialect: settings.dialect,
      banter: settings.banter,
      depth: settings.depth,
      skipTools: true,
      variationSeed: Date.now() + Math.floor(Math.random() * 999999),
      memory: userMemory,
      customQA,
    });

    const applyUpdate = (contentText: string, thinkingMs?: number) => {
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== targetChatId) return c;
          return {
            ...c,
            messages: c.messages.map((m) =>
              m.id === msg.id
                ? {
                    ...m,
                    content: contentText,
                    dialect: reply.dialect,
                    combinationSpace: reply.combinationSpace,
                    variationIndex: reply.variationIndex,
                    source: reply.source,
                    thinkingSteps: reply.thinkingSteps,
                    thinkingMs,
                    moodLabel: reply.moodLabel,
                  }
                : m
            ),
            updatedAt: Date.now(),
          };
        })
      );
      setPendingThinking(null);
    };

    if (settings.thinking === false) {
      applyUpdate(reply.content, undefined);
      return;
    }

    clearThinkTimers();
    const steps = reply.thinkingSteps.length ? reply.thinkingSteps : ["أعيد التفكير لصياغة رد مختلف..."];
    const stepDelay = 260;
    const totalMs = steps.length * stepDelay + 140;
    setPendingThinking({ chatId: targetChatId, steps, visibleCount: 1 });
    for (let i = 2; i <= steps.length; i++) {
      const tid = window.setTimeout(() => {
        setPendingThinking((prev) =>
          prev && prev.chatId === targetChatId ? { ...prev, visibleCount: i } : prev
        );
      }, (i - 1) * stepDelay);
      thinkTimersRef.current.push(tid);
    }
    const doneId = window.setTimeout(() => applyUpdate(reply.content, totalMs), totalMs);
    thinkTimersRef.current.push(doneId);
  };

  const dialectNames = getMadar().MadarDialect?.names || {
    auto: "تلقائي",
    saudi: "سعودي",
    gulf: "خليجي",
    egyptian: "مصري",
    levantine: "شامي",
    msa: "فصحى مبسطة",
  };

  // Loading state while verifying auth
  if (!authReady) {
    return (
      <div className="flex h-dvh w-full items-center justify-center bg-[var(--bg-canvas)] text-[var(--ink-muted)]">
        <div className="flex items-center gap-2.5 text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
          <span>جاري تجهيز مدار...</span>
        </div>
      </div>
    );
  }

  // Mandatory Auth + Unique Name Gate
  if (!firebaseUser || !profile) {
    return (
      <AuthGate
        firebaseUser={firebaseUser}
        onProfileReady={(created) => {
          setProfile(created);
          showToast(
            created.role === "owner"
              ? `أهلاً بك يا ${created.displayName} — حساب المالك مفعّل مجانًا بالكامل.`
              : `أهلاً بك يا ${created.displayName}!`
          );
        }}
      />
    );
  }

  const isUnlimited = profile.role === "owner" || profile.grantFreeAll;
  const dailyLimit = computeEffectiveDailyLimit(profile);
  const usedToday = computeUsedToday(profile);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Clean Minimal RTL Sidebar */}
      <aside
        className={`fixed inset-y-0 right-0 z-40 flex w-[264px] shrink-0 flex-col border-l border-[var(--border-hairline)] bg-[var(--bg-sidebar)] transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "translate-x-full lg:hidden"
        }`}
      >
        <div className="flex items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5 text-right">
            <MadarLogo className="h-7 w-7 text-[var(--ink-primary)]" />
            <span className="font-editorial text-2xl font-bold tracking-tight text-[var(--ink-primary)] whitespace-nowrap shrink-0">
              مدار
            </span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
            aria-label="إغلاق القائمة"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-3 pb-3">
          <button
            onClick={handleNewChat}
            className="flex w-full items-center gap-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-hover)]"
          >
            <MessageSquarePlus className="h-4 w-4 text-[var(--accent)]" />
            <span>محادثة جديدة</span>
          </button>
        </div>

        <div className="madar-scroll flex-1 overflow-y-auto px-3 py-1">
          <div className="px-2 pb-1.5 text-xs font-medium text-[var(--ink-muted)]">المحادثات الأخيرة</div>
          <div className="flex flex-col gap-0.5">
            {conversations.map((chat) => {
              const isActive = chat.id === activeChat?.id;
              return (
                <div
                  key={chat.id}
                  onClick={() => {
                    setActiveChatId(chat.id);
                    if (window.innerWidth < 1024) setSidebarOpen(false);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") setActiveChatId(chat.id);
                  }}
                  className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px] transition-colors ${
                    isActive
                      ? "bg-[var(--bg-hover)] font-medium text-[var(--ink-primary)]"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]/70"
                  }`}
                >
                  <span className="truncate">{chat.title}</span>
                  <button
                    onClick={(e) => handleDeleteChat(chat.id, e)}
                    className="rounded p-0.5 text-[var(--ink-muted)] opacity-0 transition-opacity hover:text-[var(--danger)] group-hover:opacity-100"
                    aria-label="حذف المحادثة"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sidebar Controls Footer */}
        <div className="flex flex-col gap-2.5 border-t border-[var(--border-hairline)] p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="dialect-select" className="text-[var(--ink-secondary)] whitespace-nowrap">
              اللهجة
            </label>
            <select
              id="dialect-select"
              value={settings.dialect}
              onChange={(e) => setSettings((s) => ({ ...s, dialect: e.target.value as DialectId }))}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--ink-primary)]"
            >
              {(Object.entries(dialectNames) as Array<[DialectId, string]>).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center justify-between gap-2 text-[var(--ink-secondary)]">
            <span>خفة دم وطقطقة لطيفة</span>
            <input
              type="checkbox"
              checked={settings.banter}
              onChange={(e) => setSettings((s) => ({ ...s, banter: e.target.checked }))}
              className="accent-[var(--accent)]"
            />
          </label>

          <div className="space-y-1.5 border-b border-[var(--border-hairline)] pb-2.5">
            <div className="px-1 text-[11px] font-medium text-[var(--ink-muted)]">أدوات الاستوديو</div>
            <button
              onClick={() => setDesignStudioOpen(true)}
              className="flex w-full items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-hover)] whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-1.5">
                <Palette className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>التصميم 3D والألعاب</span>
              </span>
            </button>
            <button
              onClick={() => setMcpOpen(true)}
              className="flex w-full items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-hover)] whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-1.5">
                <PlugZap className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>أدوات MCP المباشرة</span>
              </span>
              <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                {enabledMcpTools.length}
              </span>
            </button>
            <button
              onClick={() => setPlansOpen(true)}
              className="flex w-full items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-hover)] whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>الباقات والرصيد</span>
              </span>
              <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                {isUnlimited
                  ? "∞"
                  : `${usedToday.toLocaleString("en-US")}/${dailyLimit.toLocaleString("en-US")}`}
              </span>
            </button>
            <button
              onClick={() => setShareOpen(true)}
              className="flex w-full items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-hover)] whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-1.5">
                <Share2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>ملف المتصفح / واتساب</span>
              </span>
            </button>
            {profile.role === "owner" && (
              <button
                onClick={() => setOwnerPanelOpen(true)}
                className="flex w-full items-center justify-between rounded-lg border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-1.5 font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-ink)] whitespace-nowrap"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Crown className="h-3.5 w-3.5" />
                  <span>لوحة المالك والمحفظة</span>
                </span>
              </button>
            )}
          </div>

          <button
            onClick={() => setMemoryOpen(true)}
            className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-hover)]"
          >
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>ذاكرة مدار وما تعلّمه</span>
            </span>
            <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
              {userMemory.length + customQA.filter((q) => !q.builtin).length}
            </span>
          </button>

          <button
            onClick={() => setSettings((s) => ({ ...s, theme: s.theme === "dark" ? "light" : "dark" }))}
            className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-hover)]"
          >
            <span>{settings.theme === "dark" ? "الوضع النهاري الفاتح" : "الوضع الليلي الداكن"}</span>
            {settings.theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          {/* Quiet Account Row */}
          <div className="mt-1 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 truncate font-semibold text-[var(--ink-primary)]">
                {profile.role === "owner" && <Crown className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />}
                <span className="truncate">{profile.displayName}</span>
              </div>
              <div className="text-[11px] text-[var(--ink-muted)]">
                {profile.role === "owner"
                  ? "المالك · كل شيء مجاني"
                  : profile.grantFreeAll
                  ? "وصول مجاني مفتوح"
                  : `باقة ${PLANS[profile.plan].nameAr}`}
              </div>
            </div>
            <button
              onClick={() => signOutAccount(profile.uid)}
              className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--danger)]"
              title="تسجيل الخروج"
              aria-label="تسجيل الخروج"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Full-Width Chat Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between gap-6 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/75 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
                aria-label="فتح القائمة"
              >
                <Menu className="h-5 w-5" />
              </button>
            )}
            <span className="truncate text-sm font-semibold text-[var(--ink-primary)] whitespace-nowrap">
              {activeChat?.title || "محادثة جديدة"}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() =>
                sendMessage("سوي نموذج صور")
              }
              disabled={Boolean(pendingThinking)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--accent)]/50 hover:bg-[var(--bg-hover)] disabled:opacity-40 whitespace-nowrap shrink-0"
              title="نموذج الصور المدمج بالذكاء الاصطناعي"
              aria-label="نموذج الصور"
            >
              <ImageIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span className="hidden sm:inline">نموذج الصور</span>
            </button>

            <button
              onClick={() => setDesignStudioOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--accent)]/50 hover:bg-[var(--bg-hover)] whitespace-nowrap shrink-0"
              title="استوديو Blender 3D والألعاب والشعارات"
              aria-label="استوديو التصميم 3D والألعاب"
            >
              <Palette className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span className="hidden sm:inline">استوديو التصميم 3D</span>
            </button>

            <button
              onClick={() => setVoiceCallOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
              title="بدء مكالمة صوتية مباشرة مع مدار (للجوال والكمبيوتر)"
              aria-label="بدء مكالمة صوتية"
            >
              <Phone className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">مكالمة صوتية</span>
            </button>
          </div>
        </header>

        <main className="flex min-h-0 flex-1 flex-col">
          <div className="madar-scroll flex-1 overflow-y-auto px-4 py-6 sm:px-8">
            <div className="mx-auto flex max-w-4xl flex-col gap-6">
              {activeChat && activeChat.messages.length === 0 ? (
                <div className="flex flex-col items-center pt-10 text-center sm:pt-16">
                  <MadarLogo className="mb-5 h-12 w-12 text-[var(--accent)]" />
                  <h1
                    className="font-editorial text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-[2.65rem]"
                    style={{ textWrap: "balance" }}
                  >
                    أهلاً يا {profile.displayName}، وش نبدأ فيه اليوم؟
                  </h1>
                  <p className="mt-3 max-w-xl text-sm leading-7 text-[var(--ink-secondary)]">
                    اطلب ألعاب 3D حقيقية، تصاميم وهويات SVG/PNG، فيديوهات شرح، صورًا واقعية، أو حوارًا عربيًا ذكيًا.
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-xs text-[var(--ink-muted)] tabular-nums">
                    <span>{kbStats.totalAgents.toLocaleString("en-US")} وكيل تصميم وألعاب</span>
                    <span aria-hidden="true">·</span>
                    <span>{kbStats.totalPlaybooks} خطة متخصصة</span>
                    <span aria-hidden="true">·</span>
                    <span>{brainStats.facts.toLocaleString("en-US")} حقيقة موثقة</span>
                  </div>

                  <div className="mt-9 grid w-full max-w-3xl grid-cols-1 gap-3 text-right sm:grid-cols-2">
                    {STARTER_PROMPTS.map((item) => (
                      <button
                        key={item.title}
                        onClick={() => sendMessage(item.text)}
                        className="group flex flex-col gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3.5 text-right transition-colors hover:border-[var(--accent)]/50 hover:bg-[var(--bg-surface-muted)]/60"
                      >
                        <span className="text-xs font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent)] transition-colors">
                          {item.title}
                        </span>
                        <span className="truncate text-xs text-[var(--ink-muted)]">{item.text}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                activeChat?.messages.map((msg) => (
                  <MessageItem
                    key={msg.id}
                    message={msg}
                    userRules={userRules}
                    onRegenerate={handleRegenerate}
                    onSaveArtifact={handleSaveArtifact}
                    onNotify={showToast}
                    onAnswerQuestion={(answer) => sendMessage(answer)}
                  />
                ))
              )}
              {pendingThinking && pendingThinking.chatId === activeChat?.id && (
                <ThinkingBubble
                  steps={pendingThinking.steps}
                  visibleCount={pendingThinking.visibleCount}
                />
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Crisp Studio Composer */}
          <div className="shrink-0 px-4 pb-4 pt-2 sm:px-8 sm:pb-6">
            <div className="mx-auto max-w-4xl">
              {activeChat && activeChat.messages.length > 0 && (
                <div className="mb-2 flex items-center gap-1.5 overflow-x-auto pb-0.5 madar-scroll">
                  {[
                    {
                      label: "لعبة سيارة 3D",
                      Icon: Gamepad2,
                      prompt: "سوي لعبة سيارة سباق 3D كاملة فيها عداد سرعة ونيترو وبداية ونهاية ومؤثرات صوتية",
                    },
                    {
                      label: "تصميم 3D بلندر",
                      Icon: Palette,
                      prompt: "صمم لي مجسم سيارة رياضية 3D بأسلوب Blender مع إضاءة استوديو وتدوير وتحميل PNG",
                    },
                    {
                      label: "صورة حقيقية",
                      Icon: ImageIcon,
                      prompt: "سوي صورة واقعية زي الحقيقة لمدينة الرياض ليلاً وقت المطر بإضاءة دافئة",
                    },
                    {
                      label: "قصة فواكه 3D",
                      Icon: Sparkles,
                      prompt: "سوي صورة بأسلوب قصص الفواكه 3D لفراولة لطيفة تبتسم وموزة متفاجئة في مطبخ دافئ",
                    },
                    {
                      label: "فيديو شرح HD",
                      Icon: Film,
                      prompt: "فيديو شرح تعليمي كيف تعمل الطاقة الشمسية بألوان زاهية وواضحة",
                    },
                    {
                      label: "شعار وهوية",
                      Icon: Code2,
                      prompt: "صمم لي شعار وهوية بصرية لمقهى عربي فاخر مع موك آب وألوان متعددة",
                    },
                  ].map(({ label, Icon, prompt }) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      disabled={Boolean(pendingThinking)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)]/45 hover:text-[var(--ink-primary)] disabled:opacity-40 whitespace-nowrap"
                    >
                      <Icon className="h-3.5 w-3.5 text-[var(--accent)]" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              )}
              <div
                className="flex flex-col rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-colors focus-within:border-[var(--accent)]/60"
                style={{ boxShadow: "var(--shadow-composer)" }}
              >
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    e.target.style.height = "auto";
                    e.target.style.height = Math.min(180, e.target.scrollHeight) + "px";
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="اسأل أي سؤال، أو اطلب: سوي لعبة 3D، فيديو شرح، صمم شعار، أو علّمني: دايم… / تذكر أن…"
                  className="madar-scroll max-h-44 w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-[0.95rem] leading-6 text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                />
                <div className="flex items-center justify-between gap-2 px-3 pb-2.5 pt-1">
                  <div className="flex items-center gap-2 overflow-x-auto madar-scroll">
                    <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-surface-muted)] p-0.5 shrink-0">
                      {DEPTH_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          onClick={() => setSettings((s) => ({ ...s, depth: opt.id }))}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            settings.depth === opt.id
                              ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-sm"
                              : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSettings((s) => ({ ...s, thinking: !(s.thinking !== false) }))
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        settings.thinking !== false
                          ? "border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "border-[var(--border-hairline)] bg-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                      }`}
                      title="تشغيل أو إيقاف التفكير الظاهر مع أنميشن الانتظار"
                      aria-pressed={settings.thinking !== false}
                    >
                      <Brain className="h-3.5 w-3.5" />
                      <span>التفكير</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAskMode((v) => !v)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        askMode
                          ? "border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "border-[var(--border-hairline)] bg-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                      }`}
                      title="يسألك مدار 4 خيارات تفاعلية وتحتها خانة تكتب فيها اللي تبي"
                      aria-pressed={askMode}
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      <span>4 أسئلة</span>
                    </button>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setVoiceCallOpen(true)}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-ink)]"
                      title="ابدأ مكالمة صوتية مباشرة"
                      aria-label="بدء مكالمة صوتية مباشرة"
                    >
                      <Phone className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => sendMessage()}
                      disabled={!input.trim() || Boolean(pendingThinking)}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-35"
                      aria-label="إرسال"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
              <p className="mt-2 text-center text-[11px] text-[var(--ink-muted)]">
                مدار · باقة {PLANS[profile.plan].nameAr}
                {isUnlimited ? " (مجاني بلا حدود)" : ""} · {dialectNames[settings.dialect]}
              </p>
            </div>
          </div>
        </main>
      </div>

      <MemoryDrawer
        open={memoryOpen}
        onClose={() => setMemoryOpen(false)}
        memory={userMemory}
        customQA={customQA}
        onAddMemory={(item) => {
          setUserMemory((prev) => {
            const next: UserMemoryItem = {
              id: "mem-" + Date.now() + "-" + Math.random().toString(36).slice(2, 5),
              ...item,
              createdAt: Date.now(),
            };
            return item.kind === "name" ? [next, ...prev.filter((i) => i.kind !== "name")] : [next, ...prev];
          });
          showToast("تمت الإضافة إلى ذاكرة مدار");
        }}
        onDeleteMemory={(id) => {
          setUserMemory((prev) => prev.filter((i) => i.id !== id));
          showToast("تم الحذف من الذاكرة");
        }}
        onAddQA={(question, answer) => {
          setCustomQA((prev) => [
            { id: "qa-mem-" + Date.now(), question, answer, builtin: false },
            ...prev.filter((q) => q.question.trim() !== question.trim()),
          ]);
          showToast("تم حفظ الجملة المدرّبة");
        }}
        onDeleteQA={(id) => {
          setCustomQA((prev) => prev.filter((q) => q.id !== id));
          showToast("تم حذف الجملة");
        }}
        onImportAll={(nextMemory, nextQA) => {
          setUserMemory(nextMemory);
          setCustomQA(nextQA);
        }}
        onClearAll={() => {
          setUserMemory([]);
          setCustomQA([]);
          showToast("تم مسح كل الذاكرة");
        }}
        onNotify={showToast}
      />

      <DesignStudioModal
        open={designStudioOpen}
        onClose={() => setDesignStudioOpen(false)}
        onSendToAi={(prompt) => sendMessage(prompt)}
        onLaunchGame={(prompt) => sendMessage(prompt)}
        onNotify={showToast}
      />

      <ShareWhatsAppModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        onNotify={showToast}
      />

      <PlansModal
        open={plansOpen}
        onClose={() => setPlansOpen(false)}
        profile={profile}
        onNotify={showToast}
      />

      <McpToolsModal
        open={mcpOpen}
        onClose={() => setMcpOpen(false)}
        enabledTools={enabledMcpTools}
        onChangeEnabledTools={setEnabledMcpTools}
        onNotify={showToast}
      />

      <VoiceCallModal
        open={voiceCallOpen}
        onClose={(turns) => {
          setVoiceCallOpen(false);
          if (turns && turns.length > 0 && activeChat) {
            const targetChatId = activeChat.id;
            const now = Date.now();
            const transcriptMessages: ChatMessage[] = turns.map((t, idx) => ({
              id: `vc-${now}-${idx}`,
              role: t.role,
              content: t.role === "user" ? `🎙️ ${t.text}` : t.text,
              createdAt: now + idx,
              source: t.role === "assistant" ? "brain" : undefined,
              toolsUsed: t.toolsUsed && t.toolsUsed.length > 0 ? t.toolsUsed : undefined,
            }));
            setConversations((prev) =>
              prev.map((c) => {
                if (c.id !== targetChatId) return c;
                return {
                  ...c,
                  title: c.messages.length === 0 ? "مكالمة صوتية مباشرة" : c.title,
                  messages: [...c.messages, ...transcriptMessages],
                  updatedAt: now,
                };
              })
            );
            showToast("انتهت المكالمة — تم حفظ نص المحادثة هنا.");
          }
        }}
        userName={profile.displayName}
        dialect={settings.dialect}
        enabledMcpTools={enabledMcpTools}
        onTriggerAction={handleVoiceTriggerAction}
        onNotify={showToast}
      />

      {profile.role === "owner" && (
        <OwnerPanelModal
          open={ownerPanelOpen}
          onClose={() => setOwnerPanelOpen(false)}
          ownerProfile={profile}
          onNotify={showToast}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-[var(--border-strong)] bg-[var(--ink-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-canvas)] shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
