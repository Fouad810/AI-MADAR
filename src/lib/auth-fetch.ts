let activePlan = "free";
export function setActivePlanHeader(plan: string) {
  activePlan = plan;
}
export async function authFetch(input: RequestInfo | URL, init?: RequestInit) {
  return fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Madar-Plan": activePlan,
      ...(init?.headers || {}),
    },
  });
}
