import { useState } from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  GraduationCap,
  Lock,
  Moon,
  Scale,
  ShieldCheck,
  Sun,
  UserCog,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { DuoIcon } from "@/components/ui/duo-icon";
import { STAGE_EASE, STAGE_SPRING } from "@/components/ui/motion-primitives";
import type { DemoRole } from "@/lib/billing/demo-store";
import type { LegalTab } from "@/components/legal-center";

const ROLE_PRESETS: Array<{
  role: DemoRole;
  email: string;
  label: string;
  summary: string;
  icon: typeof ShieldCheck;
}> = [
  {
    role: "Admin",
    email: "admin@demo.school",
    label: "Admin",
    summary: "Full billing, fees, staff & exports",
    icon: UserCog,
  },
  {
    role: "Cashier",
    email: "cashier@demo.school",
    label: "Cashier",
    summary: "Student lookup, counter payments & receipts",
    icon: Wallet,
  },
  {
    role: "Student",
    email: "student@demo.school",
    label: "Student",
    summary: "Personal balance, invoices & online checkout",
    icon: GraduationCap,
  },
];

interface SignInScreenProps {
  onSignIn: (email: string, password: string) => { ok: boolean; error?: string };
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenLegal: (tab?: LegalTab) => void;
}

export function SignInScreen({
  onSignIn,
  isDark,
  onToggleTheme,
  onOpenLegal,
}: SignInScreenProps) {
  const [selectedRole, setSelectedRole] = useState<DemoRole>("Admin");
  const [email, setEmail] = useState("admin@demo.school");
  const [password, setPassword] = useState("demo123");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSelectRole = (role: DemoRole) => {
    const preset = ROLE_PRESETS.find((p) => p.role === role);
    if (!preset) return;
    setSelectedRole(role);
    setEmail(preset.email);
    setPassword("demo123");
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    const result = onSignIn(email, password);
    if (!result.ok) {
      setError(result.error ?? "Email or password is incorrect");
    }
    setIsSubmitting(false);
  };

  const activePreset = ROLE_PRESETS.find((p) => p.role === selectedRole) ?? ROLE_PRESETS[0];

  return (
    <div className="min-h-screen bg-background surface-grid flex flex-col">
      {/* Top minimal bar */}
      <header className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <span className="text-sm font-bold tracking-tight">G</span>
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight leading-none">Greenfield Academy</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">Billing Workspace</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="warning" className="hidden sm:inline-flex">
            Demo Prototype
          </Badge>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={onToggleTheme}
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>
      </header>

      {/* Main split / centered stage */}
      <main id="main-content" className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: STAGE_EASE }}
          className="w-full max-w-[440px]"
        >
          <div className="neon-border-card rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm">
            <div className="space-y-1.5 mb-6">
              <div className="flex items-center gap-2 mb-3">
                <DuoIcon icon={Lock} tone="primary" size="sm" />
                <span className="text-xs font-medium text-muted-foreground">
                  Simulated Sign-In
                </span>
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                Welcome back
              </h1>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Choose a workspace role to explore the billing system with seeded demo data.
              </p>
            </div>

            {/* Segmented Role Picker (SwiftPieces / Stageshow pill) */}
            <div
              className="grid grid-cols-3 gap-1 rounded-xl bg-muted/80 p-1 mb-5"
              role="group"
              aria-label="Select demo role"
            >
              {ROLE_PRESETS.map((preset) => {
                const active = selectedRole === preset.role;
                const Icon = preset.icon;
                return (
                  <button
                    key={preset.role}
                    type="button"
                    onClick={() => handleSelectRole(preset.role)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      active
                        ? "bg-surface-elevated text-foreground ring-1 ring-border/70"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mb-5 rounded-lg border border-border/70 bg-surface px-3.5 py-2.5 flex items-center gap-2.5">
              <activePreset.icon className="h-4 w-4 text-primary shrink-0" />
              <p className="text-[11px] text-muted-foreground">
                <span className="font-medium text-foreground">{activePreset.label}:</span>{" "}
                {activePreset.summary}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="signin-email">Email address</Label>
                <Input
                  id="signin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="signin-password">Password</Label>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    demo123
                  </span>
                </div>
                <Input
                  id="signin-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/25 bg-destructive-subtle px-3 py-2 text-xs text-destructive"
                >
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full h-10" disabled={isSubmitting}>
                Sign in as {selectedRole}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="mt-5 pt-4 border-t border-border/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
              <span>No real auth or payments.</span>
              <button
                type="button"
                onClick={() => onOpenLegal("accessibility")}
                className="inline-flex items-center gap-1 text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
              >
                <Scale className="h-3 w-3" />
                Legal & Accessibility
              </button>
            </div>
          </div>
        </motion.div>
      </main>

      <footer className="px-6 py-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[11px] text-muted-foreground">
        <button type="button" onClick={() => onOpenLegal("accessibility")} className="hover:text-foreground transition-colors">
          Accessibility Notice
        </button>
        <button type="button" onClick={() => onOpenLegal("privacy")} className="hover:text-foreground transition-colors">
          Privacy Policy
        </button>
        <button type="button" onClick={() => onOpenLegal("agreements")} className="hover:text-foreground transition-colors">
          Agreements
        </button>
        <button type="button" onClick={() => onOpenLegal("disclaimer")} className="hover:text-foreground transition-colors">
          Prototype Disclaimer
        </button>
      </footer>
    </div>
  );
}
