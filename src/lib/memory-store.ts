import type { UserMemoryItem } from "@/src/types/madar";

export function loadUserMemory(): UserMemoryItem[] {
  try {
    return JSON.parse(localStorage.getItem("madar_memory") || "[]");
  } catch {
    return [];
  }
}
export function saveUserMemory(memory: UserMemoryItem[]) {
  localStorage.setItem("madar_memory", JSON.stringify(memory));
}
export function getUserRules(memory: UserMemoryItem[]): string[] {
  return memory.filter((item) => item.kind === "rule").map((item) => item.text);
}
export function getUserName(memory: UserMemoryItem[]): string {
  return memory.find((item) => item.kind === "name")?.text || "";
}
export function formatMemorySummary(memory: UserMemoryItem[], qa: unknown[] = []): string {
  return memory.length || qa.length
    ? `الذاكرة: ${memory.length} معلومة و${qa.length} سؤال مدرب.`
    : "لا توجد معلومات محفوظة.";
}
export function parseLearningCommand(text: string):
  | { type: "remember"; item: Omit<UserMemoryItem, "id" | "createdAt"> }
  | { type: "teach_qa"; question: string; answer: string }
  | { type: "inspect_memory" }
  | { type: "clear_memory" }
  | { type: "forget"; target: string }
  | null {
  const remember = text.match(/^تذكر\s*(?:أن|اني|إني)?\s*(.+)$/iu);
  if (remember) return { type: "remember", item: { kind: "fact", text: remember[1].trim() } };
  if (/^وش\s*(?:تعلمت|في.*الذاكرة)/iu.test(text)) return { type: "inspect_memory" };
  if (/^انس[ىy]\s*(?:كل|الكل)|مسح\s*(?:الذاكرة|كل)/iu.test(text)) return { type: "clear_memory" };
  const forget = text.match(/^انس[ىy]\s*(.+)$/iu);
  if (forget) return { type: "forget", target: forget[1].trim() };
  return null;
}
