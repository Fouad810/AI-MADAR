export function analyzeEmotion(text: string) {
  return { madarMood: /(?:زعل|حزين|تعب)/iu.test(text) ? "متعاطف" : "ايجابي" };
}
export function getFeelingsReply(mood: string): string {
  return `أنا ذكاء اصطناعي، لا أشعر فعليًا؛ مزاجي الإجرائي حاليًا ${mood}.`;
}
