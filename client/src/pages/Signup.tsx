import { useState } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

export default function Signup() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<SignupForm>({
    businessName: "",
    ownerName: "",
    email: "",
    password: "",
    phone: "",
    industry: "",
    country: "",
    website: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (field: keyof SignupForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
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
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-2xl shadow-xl border-border/60">
        <CardHeader>
          <CardTitle className="text-2xl font-display">
            Create your business account
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="businessName">Business Name</Label>
              <Input
                id="businessName"
                required
                value={form.businessName}
                onChange={(e) => handleChange("businessName", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ownerName">Owner Name</Label>
              <Input
                id="ownerName"
                required
                value={form.ownerName}
                onChange={(e) => handleChange("ownerName", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={form.email}
                onChange={(e) => handleChange("email", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                value={form.password}
                onChange={(e) => handleChange("password", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                required
                value={form.phone}
                onChange={(e) => handleChange("phone", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="industry">Industry</Label>
              <Input
                id="industry"
                required
                value={form.industry}
                onChange={(e) => handleChange("industry", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="country">Country</Label>
              <Input
                id="country"
                required
                value={form.country}
                onChange={(e) => handleChange("country", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="website">Website (optional)</Label>
              <Input
                id="website"
                placeholder="https://"
                value={form.website}
                onChange={(e) => handleChange("website", e.target.value)}
              />
            </div>

            {error && (
              <div className="md:col-span-2 text-sm text-red-500 bg-red-50 border border-red-100 rounded-md p-3">
                {error}
              </div>
            )}

            <div className="md:col-span-2 flex items-center gap-3">
              <Button type="submit" className="w-full md:w-auto" disabled={loading}>
                {loading ? "Creating account..." : "Create account"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setLocation("/login")}
              >
                Back to login
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
