import { useQuery } from "@tanstack/react-query";
import { TOKEN_KEY } from "./use-auth";

interface SubscriptionInfo {
  plan: "starter" | "pro" | "agency";
  status: "inactive" | "active" | "cancelled" | "past_due";
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
}

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem(TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function useSubscription() {
  return useQuery<SubscriptionInfo>({
    queryKey: ["subscription"],
    queryFn: async () => {
      const res = await fetch("/api/billing/subscription", {
        headers: getAuthHeaders(),
        credentials: "include"
      });
      if (!res.ok) throw new Error("Failed to fetch subscription");
      return res.json();
    },
  });
}
