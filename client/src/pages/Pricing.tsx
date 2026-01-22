import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useSubscription } from "@/hooks/use-subscription";
import { useToast } from "@/hooks/use-toast";
import { TOKEN_KEY } from "@/hooks/use-auth";

interface Plan {
  id: string;
  name: string;
  price: string;
  features: string[];
  recommended?: boolean;
}

const PLANS: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    price: "Free",
    features: [
      "1 form",
      "Up to 100 leads/month",
      "Email notifications",
      "Basic analytics"
    ]
  },
  {
    id: "pro",
    name: "Pro",
    price: "$29/mo",
    recommended: true,
    features: [
      "Unlimited forms",
      "Unlimited leads",
      "Email notifications",
      "Advanced analytics",
      "Priority support"
    ]
  },
  {
    id: "agency",
    name: "Agency",
    price: "$99/mo",
    features: [
      "Unlimited forms",
      "Unlimited leads",
      "Email & WhatsApp notifications",
      "Advanced analytics",
      "Team collaboration",
      "White-label dashboard"
    ]
  }
];

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem(TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function Pricing() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState<string | null>(null);
  const { data: subscription } = useSubscription();
  const currentPlan = subscription?.plan || "starter";

  const handleUpgrade = async (planId: string) => {
    if (planId === "starter") {
      toast({
        title: "Already on Starter",
        description: "You're currently on the free Starter plan",
      });
      return;
    }

    setLoading(planId);

    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ planId }),
        credentials: "include"
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create checkout session");
      }

      const { url } = await response.json();
      
      if (url) {
        // Redirect to Stripe Checkout
        window.location.href = url;
      } else {
        throw new Error("No checkout URL returned");
      }
    } catch (error: any) {
      console.error("Checkout error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to start checkout",
        variant: "destructive"
      });
      setLoading(null);
    }
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-display font-bold tracking-tight">
            Choose Your Plan
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Start for free, upgrade as you grow. All plans include our core lead tracking features.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {PLANS.map((plan) => {
            const isCurrentPlan = currentPlan === plan.id;
            const isFree = plan.id === "starter";

            return (
              <Card 
                key={plan.id}
                className={`relative ${plan.recommended ? "border-primary shadow-xl scale-105" : "border-border/50"}`}
              >
                {plan.recommended && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <Badge className="bg-primary text-primary-foreground px-4 py-1">
                      <Sparkles className="w-3 h-3 mr-1" />
                      Most Popular
                    </Badge>
                  </div>
                )}

                <CardHeader className="text-center pb-8 pt-6">
                  <CardTitle className="text-2xl font-display">{plan.name}</CardTitle>
                  <div className="mt-4">
                    <span className="text-4xl font-bold">{plan.price}</span>
                  </div>
                  <CardDescription className="mt-2">
                    {isCurrentPlan && (
                      <Badge variant="secondary" className="mt-2">
                        Current Plan
                      </Badge>
                    )}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <ul className="space-y-3">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <Check className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                        <span className="text-sm">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <Button
                    className="w-full mt-6"
                    variant={plan.recommended ? "default" : "outline"}
                    onClick={() => handleUpgrade(plan.id)}
                    disabled={loading === plan.id || isCurrentPlan}
                  >
                    {loading === plan.id ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Loading...
                      </>
                    ) : isCurrentPlan ? (
                      "Current Plan"
                    ) : isFree ? (
                      "Free Forever"
                    ) : (
                      `Upgrade to ${plan.name}`
                    )}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="text-center text-sm text-muted-foreground space-y-2">
          <p>All plans include secure data storage and 24/7 uptime.</p>
          <p>Cancel anytime. No questions asked.</p>
        </div>
      </div>
    </Layout>
  );
}
