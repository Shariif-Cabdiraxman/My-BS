import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FileText,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Receipt,
  RefreshCw,
  Scale,
  Search,
  Settings,
  Sun,
  UserCog,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DashboardSkeleton, TableSkeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { SignInScreen } from "@/components/auth-ui";
import { CommandPalette, type AppView } from "@/components/command-palette";
import { AdminDashboard, CashierDashboard, StudentDashboard } from "@/components/dashboards";
import { InvoicesView } from "@/components/invoices-view";
import {
  FeeStructuresView,
  PaymentsView,
  SettingsView,
  StaffUsersView,
  StudentsView,
} from "@/components/workspace-views";
import { CounterPaymentDialog, StudentCheckoutDialog } from "@/components/payment-dialogs";
import { ReceiptDialog } from "@/components/receipt-dialog";
import { LegalCenter, type LegalTab } from "@/components/legal-center";
import {
  createDemoSeed,
  readDemoState,
  signInDemoUser,
  STORAGE_KEY,
  type DemoInvoice,
  type DemoPayment,
  type DemoRole,
  type DemoState,
  type DemoUser,
} from "@/lib/billing/demo-store";
import {
  getInitials,
  readLegalConsent,
  saveLegalConsent,
  type LegalConsentState,
} from "@/lib/billing/format";

const SESSION_KEY = "greenfield-billing-session-v1";
const THEME_KEY = "greenfield-billing-theme-v1";

interface NavItem {
  id: AppView;
  label: string;
  icon: typeof LayoutDashboard;
  roles: DemoRole[];
}

const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["Admin", "Cashier", "Student"] },
  { id: "invoices", label: "Invoices", icon: FileText, roles: ["Admin", "Cashier", "Student"] },
  { id: "payments", label: "Payments", icon: Receipt, roles: ["Admin", "Cashier", "Student"] },
  { id: "students", label: "Students", icon: GraduationCap, roles: ["Admin", "Cashier"] },
  { id: "fees", label: "Fee structures", icon: Layers, roles: ["Admin"] },
  { id: "staff", label: "Staff users", icon: UserCog, roles: ["Admin"] },
  { id: "settings", label: "Settings", icon: Settings, roles: ["Admin"] },
];

export function BillingApp() {
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<DemoState>(() => createDemoSeed());
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [view, setView] = useState<AppView>("dashboard");
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [selectedTerm, setSelectedTerm] = useState<string>("all");
  const [isDark, setIsDark] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  // Selected / active modals
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [checkoutInvoice, setCheckoutInvoice] = useState<DemoInvoice | null>(null);
  const [counterInvoice, setCounterInvoice] = useState<DemoInvoice | null>(null);
  const [receiptPayment, setReceiptPayment] = useState<DemoPayment | null>(null);

  // Legal & Accessibility
  const [legalOpen, setLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTab>("accessibility");
  const [consent, setConsent] = useState<LegalConsentState>(() => readLegalConsent());

  // Hydrate state from localStorage on client mount
  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const loaded = readDemoState(raw);
    setState(loaded.state);
    if (loaded.recovered) {
      toast.info("Demo data was reset to a clean state.");
    }

    const savedSession = window.localStorage.getItem(SESSION_KEY);
    if (savedSession === "signed-out") {
      setCurrentUserId(null);
    } else if (savedSession && loaded.state.users.some((u) => u.id === savedSession && u.active)) {
      setCurrentUserId(savedSession);
    } else {
      // Default to Admin demo user for immediate interactive preview
      const admin = loaded.state.users.find((u) => u.role === "Admin" && u.active);
      setCurrentUserId(admin?.id ?? null);
    }

    const savedTheme = window.localStorage.getItem(THEME_KEY);
    const dark = savedTheme === "dark";
    setIsDark(dark);
    document.documentElement.classList.toggle("dark", dark);

    const savedConsent = readLegalConsent();
    setConsent(savedConsent);
    document.documentElement.classList.toggle("high-contrast", savedConsent.highContrast);

    // Smooth X-style skeleton reveal on initial mount
    const t = window.setTimeout(() => setHydrated(true), 280);
    return () => window.clearTimeout(t);
  }, []);

  const persistState = useCallback((next: DemoState) => {
    setState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }, []);

  const handleUpdateConsent = useCallback((next: LegalConsentState) => {
    setConsent(next);
    saveLegalConsent(next);
  }, []);

  const handleToggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      window.localStorage.setItem(THEME_KEY, next ? "dark" : "light");
      return next;
    });
  }, []);

  const handleOpenLegal = useCallback((tab: LegalTab = "accessibility") => {
    setLegalTab(tab);
    setLegalOpen(true);
  }, []);

  const handleNavigate = useCallback((nextView: AppView) => {
    setMobileMenuOpen(false);
    setIsTransitioning(true);
    setView(nextView);
    window.setTimeout(() => setIsTransitioning(false), 200);
  }, []);

  const handleSignIn = useCallback(
    (email: string, password: string) => {
      const res = signInDemoUser(state, email, password);
      if (!res.ok) return { ok: false, error: res.error };
      setCurrentUserId(res.value.id);
      window.localStorage.setItem(SESSION_KEY, res.value.id);
      setView("dashboard");
      setSelectedInvoiceId(null);
      toast.success(`Signed in as ${res.value.name} (${res.value.role}).`);
      return { ok: true };
    },
    [state],
  );

  const handleSignOut = useCallback(() => {
    setCurrentUserId(null);
    window.localStorage.setItem(SESSION_KEY, "signed-out");
    setSelectedInvoiceId(null);
    toast.info("Signed out of demo session.");
  }, []);

  const handleResetDemo = useCallback(() => {
    const fresh = createDemoSeed();
    persistState(fresh);
    const admin = fresh.users.find((u) => u.role === "Admin");
    setCurrentUserId(admin?.id ?? null);
    window.localStorage.setItem(SESSION_KEY, admin?.id ?? "");
    setView("dashboard");
    setSelectedTerm("all");
    setSelectedInvoiceId(null);
    toast.success("Demo workspace restored to default seeded data.");
  }, [persistState]);

  const currentUser: DemoUser | null = useMemo(() => {
    if (!currentUserId) return null;
    return state.users.find((u) => u.id === currentUserId) ?? null;
  }, [state.users, currentUserId]);

  // Show skeleton while hydrating
  if (!hydrated) {
    return (
      <div className="min-h-screen bg-background p-6 lg:p-10 max-w-7xl mx-auto">
        <DashboardSkeleton />
      </div>
    );
  }

  // Signed-out state
  if (!currentUser) {
    return (
      <>
        <SignInScreen
          onSignIn={handleSignIn}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          onOpenLegal={handleOpenLegal}
        />
        <LegalCenter
          open={legalOpen}
          onOpenChange={setLegalOpen}
          defaultTab={legalTab}
          consent={consent}
          onUpdateConsent={handleUpdateConsent}
          state={state}
          onResetAllData={handleResetDemo}
        />
      </>
    );
  }

  const allowedNav = NAV_ITEMS.filter((item) => item.roles.includes(currentUser.role));

  const sidebarContent = (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Brand */}
      <div className="flex h-14 items-center gap-2.5 px-4 border-b border-sidebar-border">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
          <span className="text-sm font-bold tracking-tight">G</span>
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight leading-none">
            {state.settings.schoolName}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wider font-medium">
            {currentUser.role} Workspace
          </p>
        </div>
      </div>

      {/* Command Search Trigger */}
      <div className="px-3 pt-3">
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="flex w-full items-center justify-between rounded-lg border border-sidebar-border bg-surface-elevated px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground hover:border-border"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            Quick jump...
          </span>
          <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono text-[10px]">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 space-y-1 p-3" aria-label="Primary navigation">
        {allowedNav.map((item) => {
          const active = view === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                active
                  ? "bg-surface-elevated text-foreground ring-1 ring-border/70"
                  : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${active ? "text-primary" : ""}`}
                strokeWidth={active ? 2 : 1.75}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Legal + User */}
      <div className="border-t border-sidebar-border p-3 space-y-2">
        <button
          type="button"
          onClick={() => handleOpenLegal("accessibility")}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
        >
          <Scale className="h-3.5 w-3.5" />
          Legal & Accessibility
        </button>

        <div className="flex items-center gap-2.5 rounded-lg bg-surface-elevated border border-border/70 p-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
            {getInitials(currentUser.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-foreground leading-tight">
              {currentUser.name}
            </p>
            <p className="truncate text-[10px] text-muted-foreground">{currentUser.role}</p>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handleSignOut}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-sidebar-border sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-64 p-0">
          {sidebarContent}
        </SheetContent>
      </Sheet>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border glass-surface px-4 sm:px-6 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <Button
              variant="ghost"
              size="icon-sm"
              className="lg:hidden"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <Badge variant="warning" className="hidden sm:inline-flex">
              Demo Mode · Local Only
            </Badge>
            <span className="text-xs text-muted-foreground truncate lg:hidden font-medium">
              {state.settings.schoolName}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCommandOpen(true)}
              className="hidden sm:inline-flex h-8 text-xs text-muted-foreground"
            >
              <Search className="h-3.5 w-3.5" />
              Search
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={handleResetDemo}
              aria-label="Reset demo"
              title="Reset demo data"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={handleToggleTheme}
              aria-label="Toggle theme"
              title="Toggle theme"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSignOut}
              className="hidden sm:inline-flex h-8 text-xs"
            >
              Sign out
            </Button>
          </div>
        </header>

        {/* Main Workspace Content */}
        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {isTransitioning ? (
            view === "dashboard" ? <DashboardSkeleton /> : <TableSkeleton rows={6} />
          ) : (
            <>
              {view === "dashboard" && currentUser.role === "Admin" && (
                <AdminDashboard
                  state={state}
                  selectedTerm={selectedTerm}
                  onTermChange={setSelectedTerm}
                  onNavigate={handleNavigate}
                  onViewInvoice={(inv) => {
                    setSelectedInvoiceId(inv.id);
                    handleNavigate("invoices");
                  }}
                  onViewReceipt={setReceiptPayment}
                />
              )}
              {view === "dashboard" && currentUser.role === "Cashier" && (
                <CashierDashboard
                  state={state}
                  currentUser={currentUser}
                  onNavigate={handleNavigate}
                  onViewReceipt={setReceiptPayment}
                />
              )}
              {view === "dashboard" && currentUser.role === "Student" && (
                <StudentDashboard
                  state={state}
                  currentUser={currentUser}
                  onPayInvoice={setCheckoutInvoice}
                  onViewReceipt={setReceiptPayment}
                />
              )}
              {view === "invoices" && (
                <InvoicesView
                  state={state}
                  role={currentUser.role}
                  currentStudentId={currentUser.studentId}
                  selectedInvoiceId={selectedInvoiceId}
                  onSelectInvoiceId={setSelectedInvoiceId}
                  onUpdateState={persistState}
                  onRecordCounterPayment={setCounterInvoice}
                  onStudentPay={setCheckoutInvoice}
                  onViewReceipt={setReceiptPayment}
                />
              )}
              {view === "payments" && (
                <PaymentsView
                  state={state}
                  role={currentUser.role}
                  currentStudentId={currentUser.studentId}
                  onViewReceipt={setReceiptPayment}
                />
              )}
              {view === "students" && currentUser.role !== "Student" && (
                <StudentsView
                  state={state}
                  role={currentUser.role}
                  onUpdateState={persistState}
                  onCollectPayment={setCounterInvoice}
                />
              )}
              {view === "fees" && currentUser.role === "Admin" && (
                <FeeStructuresView state={state} onUpdateState={persistState} />
              )}
              {view === "staff" && currentUser.role === "Admin" && (
                <StaffUsersView
                  state={state}
                  currentUser={currentUser}
                  onUpdateState={persistState}
                />
              )}
              {view === "settings" && currentUser.role === "Admin" && (
                <SettingsView
                  state={state}
                  onUpdateState={persistState}
                  onResetDemo={handleResetDemo}
                  onOpenLegal={handleOpenLegal}
                  highContrast={consent.highContrast}
                  onToggleHighContrast={(checked) => {
                    handleUpdateConsent({ ...consent, highContrast: checked });
                    document.documentElement.classList.toggle("high-contrast", checked);
                  }}
                />
              )}
            </>
          )}
        </main>

        {/* Minimal Legal & Compliance Footer */}
        <footer className="border-t border-border/70 px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground no-print">
          <span>
            Prototype only · Synthetic data stored locally · No real financial validity.
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <button type="button" onClick={() => handleOpenLegal("accessibility")} className="hover:text-foreground transition-colors">
              Accessibility Notice
            </button>
            <button type="button" onClick={() => handleOpenLegal("privacy")} className="hover:text-foreground transition-colors">
              Privacy
            </button>
            <button type="button" onClick={() => handleOpenLegal("agreements")} className="hover:text-foreground transition-colors">
              Agreements
            </button>
            <button type="button" onClick={() => handleOpenLegal("disclaimer")} className="hover:text-foreground transition-colors">
              Disclaimer
            </button>
          </div>
        </footer>
      </div>

      {/* Overlays & Dialogs */}
      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        role={currentUser.role}
        state={state}
        isDark={isDark}
        onNavigate={handleNavigate}
        onToggleTheme={handleToggleTheme}
        onOpenLegal={handleOpenLegal}
        onSelectInvoice={setSelectedInvoiceId}
      />

      <StudentCheckoutDialog
        invoice={checkoutInvoice}
        state={state}
        onOpenChange={(open) => !open && setCheckoutInvoice(null)}
        onSuccess={(nextState, payment) => {
          persistState(nextState);
          setReceiptPayment(payment);
          toast.success(`Payment confirmed! Receipt ${payment.id} issued.`);
        }}
      />

      <CounterPaymentDialog
        invoice={counterInvoice}
        state={state}
        currentUser={currentUser}
        onOpenChange={(open) => !open && setCounterInvoice(null)}
        onSuccess={(nextState, payment) => {
          persistState(nextState);
          setReceiptPayment(payment);
          toast.success(`Recorded counter payment ${payment.id}.`);
        }}
      />

      <ReceiptDialog
        payment={receiptPayment}
        state={state}
        onOpenChange={(open) => !open && setReceiptPayment(null)}
      />

      <LegalCenter
        open={legalOpen}
        onOpenChange={setLegalOpen}
        defaultTab={legalTab}
        consent={consent}
        onUpdateConsent={handleUpdateConsent}
        state={state}
        onResetAllData={handleResetDemo}
      />
    </div>
  );
}
