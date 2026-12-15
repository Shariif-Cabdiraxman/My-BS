import { useMemo } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  Receipt,
  Search,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DuoIcon } from "@/components/ui/duo-icon";
import { Progress } from "@/components/ui/progress";
import { InvoiceStatusBadge, PaymentMethodBadge } from "@/components/ui/status-badge";
import { StageCard, StageNumber, StageReveal } from "@/components/ui/motion-primitives";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getInvoiceStatus,
  getInvoiceTotals,
  type DemoInvoice,
  type DemoPayment,
  type DemoState,
  type DemoUser,
} from "@/lib/billing/demo-store";
import { formatCompactMoney, formatDate, formatDateTime, formatMoney } from "@/lib/billing/format";
import type { AppView } from "@/components/command-palette";

interface AdminDashboardProps {
  state: DemoState;
  selectedTerm: string;
  onTermChange: (term: string) => void;
  onNavigate: (view: AppView) => void;
  onViewInvoice: (invoice: DemoInvoice) => void;
  onViewReceipt: (payment: DemoPayment) => void;
}

export function AdminDashboard({
  state,
  selectedTerm,
  onTermChange,
  onNavigate,
  onViewInvoice,
  onViewReceipt,
}: AdminDashboardProps) {
  const currency = state.settings.currency;

  const metrics = useMemo(() => {
    const filtered = state.invoices.filter((inv) =>
      selectedTerm === "all" ? true : inv.term === selectedTerm,
    );
    const active = filtered.filter((inv) => !inv.cancelledAt);
    let totalBilled = 0;
    let totalCollected = 0;
    let overdueCount = 0;
    let overdueAmount = 0;

    const statusCounts: Record<string, number> = {
      Paid: 0,
      "Partially paid": 0,
      Unpaid: 0,
      Overdue: 0,
    };

    const gradeBuckets = new Map<string, { grade: string; billed: number; collected: number; students: number }>();

    for (const inv of active) {
      const { totalCents, paidCents, balanceCents } = getInvoiceTotals(state, inv);
      const status = getInvoiceStatus(state, inv);
      totalBilled += totalCents;
      totalCollected += paidCents;
      if (status in statusCounts) statusCounts[status] += 1;
      if (status === "Overdue") {
        overdueCount += 1;
        overdueAmount += balanceCents;
      }

      const student = state.students.find((s) => s.id === inv.studentId);
      const grade = student?.grade ?? "Other";
      const current = gradeBuckets.get(grade) ?? { grade, billed: 0, collected: 0, students: 0 };
      current.billed += totalCents;
      current.collected += paidCents;
      current.students += 1;
      gradeBuckets.set(grade, current);
    }

    const outstanding = Math.max(0, totalBilled - totalCollected);
    const collectionRate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 1000) / 10 : 0;

    const gradeProgress = Array.from(gradeBuckets.values())
      .sort((a, b) => a.grade.localeCompare(b.grade))
      .map((g) => ({
        ...g,
        rate: g.billed > 0 ? Math.round((g.collected / g.billed) * 100) : 0,
      }));

    const termPayments = state.payments.filter((p) => {
      if (selectedTerm === "all") return true;
      const inv = state.invoices.find((i) => i.id === p.invoiceId);
      return inv?.term === selectedTerm;
    });

    // Build chronological cashflow area series grouped by date
    const dailyMap = new Map<string, number>();
    for (const p of termPayments) {
      const day = p.paidAt.slice(0, 10);
      dailyMap.set(day, (dailyMap.get(day) ?? 0) + p.amountCents);
    }
    let running = 0;
    const cashflowSeries = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([day, cents]) => {
        running += cents;
        return {
          date: formatDate(day),
          daily: Math.round(cents / 100),
          cumulative: Math.round(running / 100),
        };
      });

    // Payment method distribution
    const methodMap = new Map<string, { method: string; amountCents: number; count: number }>();
    for (const p of termPayments) {
      const existing = methodMap.get(p.method) ?? { method: p.method, amountCents: 0, count: 0 };
      existing.amountCents += p.amountCents;
      existing.count += 1;
      methodMap.set(p.method, existing);
    }
    const methodBreakdown = Array.from(methodMap.values()).sort(
      (a, b) => b.amountCents - a.amountCents,
    );

    const overdueInvoices = active
      .filter((inv) => getInvoiceStatus(state, inv) === "Overdue")
      .slice(0, 5);

    const recentPayments = termPayments.slice(0, 5);

    return {
      totalBilled,
      totalCollected,
      outstanding,
      collectionRate,
      overdueCount,
      overdueAmount,
      invoiceCount: active.length,
      statusCounts,
      gradeProgress,
      cashflowSeries,
      methodBreakdown,
      termPaymentsTotal: termPayments.reduce((s, p) => s + p.amountCents, 0),
      overdueInvoices,
      recentPayments,
    };
  }, [state, selectedTerm]);

  const termLabel = selectedTerm === "all" ? "All terms" : selectedTerm;

  return (
    <div className="space-y-6">
      <StageReveal className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Billing performance for {termLabel} · {metrics.invoiceCount} active invoices
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Select value={selectedTerm} onValueChange={onTermChange}>
            <SelectTrigger aria-label="Select term" className="w-[155px]">
              <SelectValue placeholder="All terms" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All terms</SelectItem>
              {state.settings.terms.map((term) => (
                <SelectItem key={term.name} value={term.name}>
                  {term.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button size="sm" onClick={() => onNavigate("invoices")}>
            View invoices
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </StageReveal>

      {/* 4 KPI Cards — First card ("Total billed") has infinite neon border path + 0-to-limit counters */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StageReveal delay={0.03} className="h-full">
          <StageCard neonBorder className="p-5 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-muted-foreground">Total billed</span>
              <DuoIcon icon={DollarSign} tone="primary" size="sm" />
            </div>
            <div>
              <p className="text-2xl font-semibold tracking-tight">
                <StageNumber
                  value={metrics.totalBilled}
                  format={(n) => formatMoney(Math.round(n), currency)}
                />
              </p>
              <p className="text-[11px] text-muted-foreground mt-1.5">
                Across {metrics.invoiceCount} issued invoices
              </p>
            </div>
          </StageCard>
        </StageReveal>

        <StageReveal delay={0.06} className="h-full">
          <StageCard className="p-5 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-muted-foreground">Collected</span>
              <DuoIcon icon={CheckCircle2} tone="success" size="sm" />
            </div>
            <div>
              <p className="text-2xl font-semibold tracking-tight text-foreground">
                <StageNumber
                  value={metrics.totalCollected}
                  format={(n) => formatMoney(Math.round(n), currency)}
                />
              </p>
              <p className="text-[11px] text-success mt-1.5 font-medium">
                {metrics.statusCounts.Paid} invoices settled in full
              </p>
            </div>
          </StageCard>
        </StageReveal>

        <StageReveal delay={0.09} className="h-full">
          <StageCard className="p-5 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-muted-foreground">Outstanding</span>
              <DuoIcon icon={Clock} tone={metrics.overdueCount > 0 ? "warning" : "info"} size="sm" />
            </div>
            <div>
              <p className="text-2xl font-semibold tracking-tight">
                <StageNumber
                  value={metrics.outstanding}
                  format={(n) => formatMoney(Math.round(n), currency)}
                />
              </p>
              <p className="text-[11px] text-destructive mt-1.5 font-medium">
                {metrics.overdueCount} overdue ({formatCompactMoney(metrics.overdueAmount, currency)})
              </p>
            </div>
          </StageCard>
        </StageReveal>

        <StageReveal delay={0.12} className="h-full">
          <StageCard className="p-5 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-success">Collection rate</span>
              <DuoIcon icon={TrendingUp} tone="success" size="sm" />
            </div>
            <div>
              <p className="text-2xl font-semibold tracking-tight text-success">
                <StageNumber
                  value={metrics.collectionRate}
                  tailAmount={5}
                  format={(n) => `${n.toFixed(1)}%`}
                />
              </p>
              <Progress value={metrics.collectionRate} className="mt-2.5" aria-label="Collection rate progress" />
            </div>
          </StageCard>
        </StageReveal>
      </div>

      {/* Primary Data Representation: Cashflow Trend Area Chart + Grade Collection Progress */}
      <div className="grid gap-4 lg:grid-cols-7">
        <StageReveal delay={0.14} className="lg:col-span-4">
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle>Collection Cashflow Trend</CardTitle>
                <CardDescription>Daily settled receipts across recent billing dates</CardDescription>
              </div>
              <Badge variant="success">
                {formatCompactMoney(metrics.termPaymentsTotal, currency)} total
              </Badge>
            </CardHeader>
            <CardContent className="h-[260px] pt-4">
              {metrics.cashflowSeries.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                  No payment timeline available for {termLabel}.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={metrics.cashflowSeries} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="cashflowFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--success)" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="var(--success)" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={24}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `$${v}`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: "8px",
                        fontSize: "12px",
                        color: "var(--popover-foreground)",
                      }}
                      formatter={(value: number) => [
                        formatMoney(Math.round(value * 100), currency),
                        "Collected",
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey="daily"
                      stroke="var(--success)"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#cashflowFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </StageReveal>

        <StageReveal delay={0.18} className="lg:col-span-3">
          <Card className="h-full flex flex-col">
            <CardHeader>
              <CardTitle>Grade Collection Progress</CardTitle>
              <CardDescription>Real-time fee recovery per class level</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 space-y-4">
              {metrics.gradeProgress.map((g) => (
                <div key={g.grade} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">
                      {g.grade}{" "}
                      <span className="text-[11px] text-muted-foreground font-normal">
                        ({g.students} inv)
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums text-success">{g.rate}%</span>
                  </div>
                  <Progress value={g.rate} aria-label={`${g.grade} collection progress`} />
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                    <span className="text-success font-medium">
                      {formatMoney(g.collected, currency)} collected
                    </span>
                    <span>of {formatMoney(g.billed, currency)}</span>
                  </div>
                </div>
              ))}

              {/* Payment Method Mix */}
              <div className="pt-3 border-t border-border/70 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Payment Methods
                </p>
                <div className="space-y-1.5">
                  {metrics.methodBreakdown.slice(0, 4).map((m) => (
                    <div key={m.method} className="flex items-center justify-between text-xs">
                      <PaymentMethodBadge method={m.method} />
                      <span className="font-medium tabular-nums text-foreground">
                        {formatMoney(m.amountCents, currency)}{" "}
                        <span className="text-[11px] text-muted-foreground font-normal">
                          ({m.count})
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </StageReveal>
      </div>

      {/* Bottom Operational Row */}
      <div className="grid gap-4 lg:grid-cols-2">
        <StageReveal delay={0.2} className="h-full">
          <Card className="h-full flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Attention Required</CardTitle>
                <CardDescription>Overdue invoices needing follow-up</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => onNavigate("invoices")}>
                All invoices
              </Button>
            </CardHeader>
            <CardContent className="flex-1 space-y-2">
              {metrics.overdueInvoices.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                  No overdue invoices in {termLabel}.
                </div>
              ) : (
                metrics.overdueInvoices.map((inv) => {
                  const student = state.students.find((s) => s.id === inv.studentId);
                  const { balanceCents } = getInvoiceTotals(state, inv);
                  return (
                    <button
                      key={inv.id}
                      type="button"
                      onClick={() => onViewInvoice(inv)}
                      className="w-full flex items-center justify-between gap-3 rounded-lg border border-border/70 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/50"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">
                          {student?.name ?? inv.studentId}
                        </p>
                        <p className="text-[11px] text-muted-foreground font-mono">
                          {inv.id} · Due {formatDate(inv.dueDate)}
                        </p>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <p className="text-xs font-semibold tabular-nums text-destructive">
                          {formatMoney(balanceCents, currency)}
                        </p>
                        <InvoiceStatusBadge status="Overdue" />
                      </div>
                    </button>
                  );
                })
              )}
            </CardContent>
          </Card>
        </StageReveal>

        <StageReveal delay={0.22} className="h-full">
          <Card className="h-full flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Payments</CardTitle>
                <CardDescription>Latest receipts recorded in {termLabel}</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => onNavigate("payments")}>
                All payments
              </Button>
            </CardHeader>
            <CardContent className="flex-1 space-y-2">
              {metrics.recentPayments.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                  No payments recorded yet for {termLabel}.
                </div>
              ) : (
                metrics.recentPayments.map((payment) => {
                  const student = state.students.find((s) => s.id === payment.studentId);
                  return (
                    <button
                      key={payment.id}
                      type="button"
                      onClick={() => onViewReceipt(payment)}
                      className="w-full flex items-center justify-between gap-3 rounded-lg border border-border/70 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <DuoIcon icon={Receipt} tone="success" size="sm" />
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-xs font-medium text-foreground truncate">
                            {student?.name ?? payment.studentId}
                          </p>
                          <div className="flex items-center gap-1.5">
                            <PaymentMethodBadge method={payment.method} />
                            <span className="text-[11px] text-muted-foreground">
                              {formatDateTime(payment.paidAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-semibold tabular-nums text-success shrink-0">
                        +{formatMoney(payment.amountCents, currency)}
                      </span>
                    </button>
                  );
                })
              )}
            </CardContent>
          </Card>
        </StageReveal>
      </div>
    </div>
  );
}

interface CashierDashboardProps {
  state: DemoState;
  currentUser: DemoUser;
  onNavigate: (view: AppView) => void;
  onViewReceipt: (payment: DemoPayment) => void;
}

export function CashierDashboard({
  state,
  currentUser,
  onNavigate,
  onViewReceipt,
}: CashierDashboardProps) {
  const currency = state.settings.currency;
  const myPayments = state.payments.filter((p) => p.receivedById === currentUser.id);
  const myTotal = myPayments.reduce((sum, p) => sum + p.amountCents, 0);
  const allTotal = state.payments.reduce((sum, p) => sum + p.amountCents, 0);

  return (
    <div className="space-y-6">
      <StageReveal className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Counter desk overview for {currentUser.name}
          </p>
        </div>
        <Button size="sm" onClick={() => onNavigate("students")}>
          <Search className="h-3.5 w-3.5" />
          Find a student
        </Button>
      </StageReveal>

      <div className="grid gap-4 sm:grid-cols-3">
        <StageCard neonBorder className="p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-muted-foreground">My collections</span>
            <DuoIcon icon={Wallet} tone="success" size="sm" />
          </div>
          <p className="text-2xl font-semibold tabular-nums text-success">
            <StageNumber value={myTotal} format={(n) => formatMoney(Math.round(n), currency)} />
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">
            {myPayments.length} receipts issued by you
          </p>
        </StageCard>

        <StageCard className="p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-muted-foreground">All cashiers</span>
            <DuoIcon icon={Users} tone="info" size="sm" />
          </div>
          <p className="text-2xl font-semibold tabular-nums">
            <StageNumber value={allTotal} format={(n) => formatMoney(Math.round(n), currency)} />
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">
            {state.payments.length} total receipts recorded
          </p>
        </StageCard>

        <StageCard className="p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-muted-foreground">Active students</span>
            <DuoIcon icon={CheckCircle2} tone="success" size="sm" />
          </div>
          <p className="text-2xl font-semibold tabular-nums">
            {state.students.filter((s) => s.active).length}
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">
            Ready for counter payment lookup
          </p>
        </StageCard>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Receipts</CardTitle>
            <CardDescription>Click any receipt to view or print</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={() => onNavigate("payments")}>
            View all
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {state.payments.slice(0, 8).map((p) => {
            const student = state.students.find((s) => s.id === p.studentId);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onViewReceipt(p)}
                className="w-full flex items-center justify-between gap-3 rounded-lg border border-border/70 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/50"
              >
                <div className="space-y-1">
                  <p className="text-xs font-medium">{student?.name ?? p.studentId}</p>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-muted-foreground font-mono">{p.id}</span>
                    <PaymentMethodBadge method={p.method} />
                  </div>
                </div>
                <span className="text-xs font-semibold tabular-nums text-success">
                  {formatMoney(p.amountCents, currency)}
                </span>
              </button>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}

interface StudentDashboardProps {
  state: DemoState;
  currentUser: DemoUser;
  onPayInvoice: (invoice: DemoInvoice) => void;
  onViewReceipt: (payment: DemoPayment) => void;
}

export function StudentDashboard({
  state,
  currentUser,
  onPayInvoice,
  onViewReceipt,
}: StudentDashboardProps) {
  const currency = state.settings.currency;
  const studentId = currentUser.studentId;
  const myInvoices = state.invoices.filter((i) => i.studentId === studentId && !i.cancelledAt);
  const myPayments = state.payments.filter((p) => p.studentId === studentId);

  const balanceDue = myInvoices.reduce(
    (sum, inv) => sum + getInvoiceTotals(state, inv).balanceCents,
    0,
  );
  const totalPaid = myPayments.reduce((sum, p) => sum + p.amountCents, 0);
  const firstOpenInvoice = myInvoices.find(
    (inv) => getInvoiceTotals(state, inv).balanceCents > 0,
  );
  const hasOverdue = myInvoices.some((inv) => getInvoiceStatus(state, inv) === "Overdue");

  return (
    <div className="space-y-6">
      <StageReveal className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Personal billing portal for {currentUser.name}
          </p>
        </div>
        {firstOpenInvoice && (
          <Button size="sm" onClick={() => onPayInvoice(firstOpenInvoice)}>
            <CreditCard className="h-3.5 w-3.5" />
            Pay now
          </Button>
        )}
      </StageReveal>

      {hasOverdue && (
        <div className="rounded-xl border border-destructive/25 bg-destructive-subtle/70 p-4 flex items-center gap-3">
          <AlertCircle className="h-4 w-4 text-destructive shrink-0" />
          <p className="text-xs text-foreground">
            You have an <strong>overdue balance</strong>. Please settle it online using the simulated
            card checkout.
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StageCard neonBorder className="p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-muted-foreground">Balance due</span>
            <DuoIcon icon={Clock} tone={balanceDue > 0 ? "warning" : "success"} size="sm" />
          </div>
          <p className="text-2xl font-semibold tabular-nums">
            <StageNumber value={balanceDue} format={(n) => formatMoney(Math.round(n), currency)} />
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">
            {myInvoices.filter((i) => getInvoiceTotals(state, i).balanceCents > 0).length} open
            invoices
          </p>
        </StageCard>

        <StageCard className="p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-muted-foreground">Total paid</span>
            <DuoIcon icon={CheckCircle2} tone="success" size="sm" />
          </div>
          <p className="text-2xl font-semibold tabular-nums text-success">
            <StageNumber value={totalPaid} format={(n) => formatMoney(Math.round(n), currency)} />
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">
            {myPayments.length} completed payments
          </p>
        </StageCard>

        <StageCard className="p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-muted-foreground">Student ID</span>
            <DuoIcon icon={Receipt} tone="primary" size="sm" />
          </div>
          <p className="text-xl font-semibold font-mono">{studentId ?? "—"}</p>
          <p className="text-[11px] text-muted-foreground mt-1">Active billing account</p>
        </StageCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>My Invoices</CardTitle>
            <CardDescription>Open and settled school fee statements</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {myInvoices.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">No invoices found.</p>
            ) : (
              myInvoices.map((inv) => {
                const { balanceCents, totalCents } = getInvoiceTotals(state, inv);
                const status = getInvoiceStatus(state, inv);
                return (
                  <div
                    key={inv.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 p-3.5"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold">{inv.id}</span>
                        <InvoiceStatusBadge status={status} />
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {inv.term} · Due {formatDate(inv.dueDate)} · Total{" "}
                        {formatMoney(totalCents, currency)}
                      </p>
                    </div>
                    {balanceCents > 0 ? (
                      <Button size="sm" variant="subtle" onClick={() => onPayInvoice(inv)}>
                        Pay {formatMoney(balanceCents, currency)}
                      </Button>
                    ) : (
                      <span className="text-xs font-medium text-success">Paid in full</span>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment History</CardTitle>
            <CardDescription>Click any entry to print your receipt</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {myPayments.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">No payments yet.</p>
            ) : (
              myPayments.map((payment) => (
                <button
                  key={payment.id}
                  type="button"
                  onClick={() => onViewReceipt(payment)}
                  className="w-full flex items-center justify-between rounded-lg border border-border/70 px-3.5 py-2.5 text-left hover:bg-muted/50 transition-colors"
                >
                  <div className="space-y-1">
                    <p className="font-mono text-xs font-medium">{payment.id}</p>
                    <div className="flex items-center gap-2">
                      <PaymentMethodBadge method={payment.method} />
                      <span className="text-[11px] text-muted-foreground">
                        {formatDateTime(payment.paidAt)}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-success">
                    {formatMoney(payment.amountCents, currency)}
                  </span>
                </button>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
