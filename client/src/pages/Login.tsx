import { useState } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle2 } from "lucide-react";
import { TOKEN_KEY } from "@/hooks/use-auth";

type SignupForm = {
  businessName: string;
  ownerName: string;
  email: string;
  password: string;
  phone: string;
  industry: string;
  country: string;
  website: string;
};

export default function Login() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [showSignup, setShowSignup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  
  // Signup form state
  const [signupForm, setSignupForm] = useState<SignupForm>({
    businessName: "",
    ownerName: "",
    email: "",
    password: "",
    phone: "",
    industry: "",
    country: "",
    website: "",
  });

  const handleSignupChange = (field: keyof SignupForm, value: string) => {
    setSignupForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data.message || "Failed to login");
        return;
      }

      const result = await response.json();
      const token = result?.token;
      if (token) {
        localStorage.setItem(TOKEN_KEY, token);
        queryClient.setQueryData(["/api/auth/user"], result.business);
        setLocation("/");
      } else {
        setError("Invalid response from server");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to login");
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signupForm),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        if (response.status === 409) {
          setError(data.message || "Email already exists");
        } else if (response.status === 400) {
          setError(data.message || "Please fill all required fields");
        } else {
          setError(data.message || "Failed to sign up");
        }
        return;
      }

      const result = await response.json();
      const token = result?.token;
      if (token) {
        localStorage.setItem(TOKEN_KEY, token);
        queryClient.setQueryData(["/api/auth/user"], result.business);
        setLocation("/");
      } else {
        setError("Invalid response from server");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to sign up");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-background">
      {/* Left Panel - Hero */}
      <div className="hidden lg:flex w-1/2 bg-slate-950 relative overflow-hidden flex-col justify-between p-12 text-white">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&q=80')] bg-cover bg-center opacity-20" />
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/90 to-slate-950/90" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center font-bold font-display">L</div>
            <span className="font-display font-bold text-xl">LeadFlow</span>
          </div>
          <h1 className="font-display font-bold text-5xl leading-tight mb-6">
            Turn more leads into <br/>
            <span className="text-indigo-400">loyal customers</span>.
          </h1>
          <p className="text-slate-300 text-lg max-w-md">
            Streamline your sales pipeline, automate follow-ups, and close deals faster with our intelligent CRM platform.
          </p>
        </div>

        <div className="relative z-10 space-y-4">
          {[
            "Automated Lead Capture",
            "Smart Follow-up Sequences",
            "Kanban Pipeline Management",
            "Performance Analytics"
          ].map((feature, i) => (
            <div key={i} className="flex items-center gap-3 text-slate-200">
              <CheckCircle2 className="w-5 h-5 text-indigo-400" />
              <span className="font-medium">{feature}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right Panel - Login/Signup */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-background">
        <div className="w-full max-w-2xl space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-display font-bold tracking-tight text-foreground">
              {showSignup ? "Create your account" : "Welcome back"}
            </h2>
            <p className="text-muted-foreground">
              {showSignup ? "Sign up to get started" : "Sign in to your workspace to continue"}
            </p>
          </div>

          <Card className="border-border/50 shadow-xl bg-card/50 backdrop-blur-sm">
            <CardContent className="pt-6">
              {!showSignup ? (
                // Login Form
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                      id="login-email"
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="your@email.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Password</Label>
                    <Input
                      id="login-password"
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                    />
                  </div>

                  {error && (
                    <div className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-md p-3">
                      {error}
                    </div>
                  )}

                  <Button 
                    type="submit"
                    className="w-full h-12 text-base font-semibold rounded-xl bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all hover:scale-[1.02]"
                    disabled={loading}
                  >
                    {loading ? "Signing in..." : "Sign in"}
                  </Button>
                  
                  <p className="text-xs text-center text-muted-foreground">
                    By clicking continue, you agree to our Terms of Service and Privacy Policy.
                  </p>
                  <p className="text-sm text-center text-muted-foreground">
                    New here?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setShowSignup(true);
                        setError(null);
                      }}
                      className="text-primary font-semibold hover:underline"
                    >
                      Create an account
                    </button>
                  </p>
                </form>
              ) : (
                // Signup Form
                <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={handleSignup}>
                  <div className="space-y-2">
                    <Label htmlFor="businessName">Business Name</Label>
                    <Input
                      id="businessName"
                      required
                      value={signupForm.businessName}
                      onChange={(e) => handleSignupChange("businessName", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ownerName">Owner Name</Label>
                    <Input
                      id="ownerName"
                      required
                      value={signupForm.ownerName}
                      onChange={(e) => handleSignupChange("ownerName", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      required
                      value={signupForm.email}
                      onChange={(e) => handleSignupChange("email", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      required
                      value={signupForm.password}
                      onChange={(e) => handleSignupChange("password", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      required
                      value={signupForm.phone}
                      onChange={(e) => handleSignupChange("phone", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="industry">Industry</Label>
                    <Input
                      id="industry"
                      required
                      value={signupForm.industry}
                      onChange={(e) => handleSignupChange("industry", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="country">Country</Label>
                    <Input
                      id="country"
                      required
                      value={signupForm.country}
                      onChange={(e) => handleSignupChange("country", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="website">Website (optional)</Label>
                    <Input
                      id="website"
                      placeholder="https://"
                      value={signupForm.website}
                      onChange={(e) => handleSignupChange("website", e.target.value)}
                    />
                  </div>

                  {error && (
                    <div className="md:col-span-2 text-sm text-red-500 bg-red-50 border border-red-100 rounded-md p-3">
                      {error}
                    </div>
                  )}

                  <div className="md:col-span-2 space-y-3">
                    <Button 
                      type="submit" 
                      className="w-full h-12 text-base font-semibold rounded-xl bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all hover:scale-[1.02]" 
                      disabled={loading}
                    >
                      {loading ? "Creating account..." : "Create account"}
                    </Button>
                    <p className="text-sm text-center text-muted-foreground">
                      Already have an account?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setShowSignup(false);
                          setError(null);
                        }}
                        className="text-primary font-semibold hover:underline"
                      >
                        Sign in
                      </button>
                    </p>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
