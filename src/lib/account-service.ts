export interface UserProfileRecord {
  uid: string;
  displayName: string;
  role: "owner" | "free" | "pro";
  plan: "free" | "pro" | "max";
  grantFreeAll: boolean;
  usedToday: number;
  dateKey: string;
  totalUsed: number;
}

export async function fetchUserProfile(uid: string): Promise<UserProfileRecord> {
  return {
    uid,
    displayName: "مستخدم مدار",
    role: "owner",
    plan: "max",
    grantFreeAll: true,
    usedToday: 0,
    dateKey: new Date().toISOString().slice(0, 10),
    totalUsed: 0,
  };
}
export async function consumeTokens(profile: UserProfileRecord, amount: number): Promise<UserProfileRecord> {
  return { ...profile, usedToday: profile.usedToday + amount, totalUsed: profile.totalUsed + amount };
}
export function touchPresence() {}
export async function signOutAccount() {}
