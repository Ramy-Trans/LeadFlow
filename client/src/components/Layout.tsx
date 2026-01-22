import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useSubscription } from "@/hooks/use-subscription";
import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  MessageSquare, 
  Settings, 
  LogOut,
  Menu,
  X,
  Search,
  Bell,
  FileText,
  CreditCard,
  Zap
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface SidebarProps {
  className?: string;
  onClose?: () => void;
}

function SidebarContent({ className, onClose }: SidebarProps) {
  const [location] = useLocation();
  const { logout } = useAuth();
  const { data: subscription } = useSubscription();
  
  const links = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/leads", label: "Leads Pipeline", icon: Users },
    { href: "/forms", label: "Forms", icon: FileText },
    { href: "/appointments", label: "Appointments", icon: Calendar },
    { href: "/templates", label: "Templates", icon: MessageSquare },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className={cn("flex flex-col h-full bg-card border-r border-border/50", className)}>
      <div className="p-6">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent font-display">
          LeadFlow
        </h1>
        <p className="text-sm text-muted-foreground mt-1 font-medium">CRM Workspace</p>
      </div>

      <nav className="flex-1 px-4 space-y-2 overflow-y-auto">
        {links.map((link) => {
          const isActive = location === link.href;
          const Icon = link.icon;
          return (
            <Link 
              key={link.href} 
              href={link.href}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group font-medium",
                isActive 
                  ? "bg-primary text-primary-foreground shadow-md shadow-primary/25" 
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
              onClick={onClose}
            >
              <Icon className={cn("w-5 h-5", isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-primary")} />
              {link.label}
            </Link>
          );
        })}
      </nav>

      {/* Subscription Info & Upgrade */}
      <div className="px-4 pb-4">
        <div className="bg-gradient-to-br from-primary/10 to-accent/10 rounded-xl p-4 border border-primary/20">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Current Plan</span>
            <Badge variant="secondary" className="text-xs capitalize">
              {subscription?.plan || "starter"}
            </Badge>
          </div>
          {subscription?.plan === "starter" && (
            <Link href="/pricing">
              <Button size="sm" className="w-full mt-2" variant="default" onClick={onClose}>
                <Zap className="w-3 h-3 mr-1" />
                Upgrade Now
              </Button>
            </Link>
          )}
          {subscription?.plan !== "starter" && (
            <Link href="/pricing" onClick={onClose}>
              <Button size="sm" variant="ghost" className="w-full mt-2 text-xs">
                <CreditCard className="w-3 h-3 mr-1" />
                Manage Plan
              </Button>
            </Link>
          )}
        </div>
      </div>

      <div className="p-4 border-t border-border/50">
        <Button 
          variant="ghost" 
          className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
          onClick={() => logout()}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </Button>
      </div>
    </div>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  
  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-72 fixed inset-y-0 left-0 z-50">
        <SidebarContent />
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:pl-72 flex flex-col min-h-screen">
        {/* Header */}
        <header className="sticky top-0 z-40 w-full backdrop-blur-xl bg-background/80 border-b border-border/50 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 lg:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="-ml-2">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 w-72 border-r-0">
                <SidebarContent />
              </SheetContent>
            </Sheet>
            <span className="font-bold font-display text-lg">LeadFlow</span>
          </div>

          <div className="flex-1 hidden md:flex max-w-md relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search anything..." 
              className="w-full pl-10 pr-4 py-2 rounded-full bg-secondary/50 border-none focus:ring-2 focus:ring-primary/20 focus:bg-background transition-all outline-none text-sm"
            />
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <Button variant="ghost" size="icon" className="relative rounded-full">
              <Bell className="w-5 h-5 text-muted-foreground" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-destructive rounded-full" />
            </Button>
            
            <div className="flex items-center gap-3 pl-2 border-l border-border/50">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold leading-none">
                  {user?.businessName || "Business"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {user?.email}
                </p>
              </div>
              <Avatar className="h-9 w-9 border-2 border-background shadow-sm">
                <AvatarImage src={undefined} />
                <AvatarFallback className="bg-primary/10 text-primary font-bold">
                  {user?.businessName?.[0] || "B"}
                </AvatarFallback>
              </Avatar>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          <div className="max-w-7xl mx-auto w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
