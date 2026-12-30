import type { UserProfileRecord } from "@/src/lib/account-service";

export const PLANS = {
  free: { nameAr: "مجانية" },
  pro: { nameAr: "احترافية" },
  max: { nameAr: "قصوى" },
};
export function computeEffectiveDailyLimit(profile: UserProfileRecord): number {
  return profile.grantFreeAll ? -1 : profile.plan === "pro" ? 500 : 100;
}
export function computeUsedToday(profile: UserProfileRecord): number {
  return profile.usedToday || 0;
}
export function estimateActionCost(kind?: string): number {
  return kind ? 3 : 1;
}
export function hasEnoughTokens(profile: UserProfileRecord): boolean {
  return profile.grantFreeAll || profile.role === "owner";
}
