import React from "react";
import type { User } from "firebase/auth";
import type { UserProfileRecord } from "@/src/lib/account-service";

export const AuthGate: React.FC<{
  firebaseUser: User | null;
  onProfileReady: (profile: UserProfileRecord) => void;
  onNeedProfile: () => void;
}> = ({ onProfileReady }) => (
  <button
    className="rounded-xl bg-[var(--accent)] px-5 py-3 text-white"
    onClick={() =>
      onProfileReady({
        uid: "demo-user",
        displayName: "مستخدم مدار",
        role: "owner",
        plan: "max",
        grantFreeAll: true,
        usedToday: 0,
        dateKey: new Date().toISOString().slice(0, 10),
        totalUsed: 0,
      })
    }
  >
    دخول تجربة مدار
  </button>
);
