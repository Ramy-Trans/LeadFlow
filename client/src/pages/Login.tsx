import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, ArrowRight } from "lucide-react";

export default function Login() {
  const handleLogin = () => {
    window.location.href = "/api/login";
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

      {/* Right Panel - Login */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-display font-bold tracking-tight text-foreground">Welcome back</h2>
            <p className="text-muted-foreground">Sign in to your workspace to continue</p>
          </div>

          <Card className="border-border/50 shadow-xl bg-card/50 backdrop-blur-sm">
            <CardContent className="pt-6">
              <div className="space-y-4">
                <Button 
                  onClick={handleLogin}
                  className="w-full h-12 text-base font-semibold rounded-xl bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all hover:scale-[1.02]"
                >
                  Log in with Replit
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
                
                <p className="text-xs text-center text-muted-foreground">
                  By clicking continue, you agree to our Terms of Service and Privacy Policy.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
