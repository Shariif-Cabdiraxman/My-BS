import { useMemo, useState } from "react";
import {
  Ban,
  CheckCircle2,
  CreditCard,
  Download,
  FilePlus2,
  MessageSquarePlus,
  Plus,
  Receipt,
  Search,
  Sparkles,
  Ticket,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { InvoiceStatusBadge } from "@/components/ui/status-badge";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { StageReveal } from "@/components/ui/motion-primitives";
import {
  cancelDemoInvoice,
  createSingleInvoice,
  generateDemoInvoices,
  getInvoiceStatus,
  getInvoiceTotals,
  makeCsv,
  previewInvoiceGeneration,
  type DemoInvoice,
  type DemoPayment,
  type DemoRole,
  type DemoState,
} from "@/lib/billing/demo-store";
import { downloadTextFile, formatDate, formatDateTime, formatMoney } from "@/lib/billing/format";

interface InvoicesViewProps {
  state: DemoState;
  role: DemoRole;
  currentStudentId?: string;
  selectedInvoiceId: string | null;
  onSelectInvoiceId: (id: string | null) => void;
  onUpdateState: (next: DemoState) => void;
  onRecordCounterPayment: (invoice: DemoInvoice) => void;
  onStudentPay: (invoice: DemoInvoice) => void;
  onViewReceipt: (payment: DemoPayment) => void;
}

interface SampleTicket {
  id: string;
  invoiceId: string;
  subject: string;
  requester: string;
  priority: "Low" | "Normal" | "High";
  status: "Open" | "In Review" | "Resolved";
  createdAt: string;
}

const INITIAL_SAMPLE_TICKETS: SampleTicket[] = [
  {
    id: "TKT-2041",
    invoiceId: "INV-2026-000123",
    subject: "Installment split request for Term 2 tuition",
    requester: "Hodan Warsame (STU-0042)",
    priority: "Normal",
    status: "In Review",
    createdAt: "2026-12-10",
  },
  {
    id: "TKT-2042",
    invoiceId: "INV-2026-000089",
    subject: "Science lab fee exemption verification",
    requester: "Abdirahman Farah (STU-0019)",
    priority: "High",
    status: "Open",
    createdAt: "2026-12-12",
  },
  {
    id: "TKT-2043",
    invoiceId: "INV-2026-000041",
    subject: "Bank deposit slip reference confirmation",
    requester: "Halima Hassan (STU-0011)",
    priority: "Low",
    status: "Resolved",
    createdAt: "2026-12-06",
  },
];

const STATUS_FILTERS = ["All", "Paid", "Partially paid", "Unpaid", "Overdue", "Cancelled"] as const;

export function InvoicesView({
  state,
  role,
  currentStudentId,
  selectedInvoiceId,
  onSelectInvoiceId,
  onUpdateState,
  onRecordCounterPayment,
  onStudentPay,
  onViewReceipt,
}: InvoicesViewProps) {
  const currency = state.settings.currency;
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [termFilter, setTermFilter] = useState<string>("all");
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [tickets, setTickets] = useState<SampleTicket[]>(INITIAL_SAMPLE_TICKETS);
  const [showTicketDialog, setShowTicketDialog] = useState(false);
  const [ticketInvoiceId, setTicketInvoiceId] = useState("");
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketPriority, setTicketPriority] = useState<"Low" | "Normal" | "High">("Normal");

  const visibleInvoices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.invoices.filter((inv) => {
      if (role === "Student" && inv.studentId !== currentStudentId) return false;
      if (termFilter !== "all" && inv.term !== termFilter) return false;
      const status = getInvoiceStatus(state, inv);
      if (statusFilter !== "All" && status !== statusFilter) return false;
      if (!q) return true;
      const student = state.students.find((s) => s.id === inv.studentId);
      return (
        inv.id.toLowerCase().includes(q) ||
        inv.studentId.toLowerCase().includes(q) ||
        (student?.name.toLowerCase().includes(q) ?? false) ||
        inv.term.toLowerCase().includes(q)
      );
    });
  }, [state, role, currentStudentId, query, statusFilter, termFilter]);

  const activeInvoice = selectedInvoiceId
    ? state.invoices.find((i) => i.id === selectedInvoiceId) ?? null
    : null;

  const handleExportCsv = () => {
    const headers = ["Invoice ID", "Student", "Student ID", "Grade", "Term", "Due Date", "Total", "Paid", "Balance", "Status"];
    const rows = visibleInvoices.map((inv) => {
      const student = state.students.find((s) => s.id === inv.studentId);
      const totals = getInvoiceTotals(state, inv);
      return [
        inv.id,
        student?.name ?? "",
        inv.studentId,
        student?.grade ?? "",
        inv.term,
        inv.dueDate,
        (totals.totalCents / 100).toFixed(2),
        (totals.paidCents / 100).toFixed(2),
        (totals.balanceCents / 100).toFixed(2),
        getInvoiceStatus(state, inv),
      ];
    });
    downloadTextFile("greenfield-invoices.csv", makeCsv(headers, rows));
    toast.success(`Exported ${visibleInvoices.length} invoices to CSV.`);
  };

  const handleCancelInvoice = () => {
    if (!activeInvoice) return;
    const res = cancelDemoInvoice(state, activeInvoice.id, cancelReason);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    onUpdateState(res.value);
    setCancelReason("");
    toast.success(`Invoice ${activeInvoice.id} cancelled.`);
  };

  return (
    <div className="space-y-5">
      <StageReveal className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Invoices</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {visibleInvoices.length} invoices matching current filters
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {role !== "Student" && (
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          )}
          {role === "Admin" && (
            <>
              <Button variant="outline" size="sm" onClick={() => setShowGenerateDialog(true)}>
                <FilePlus2 className="h-3.5 w-3.5" />
                Bulk generate
              </Button>
              <Button size="sm" onClick={() => setShowNewDialog(true)}>
                <Plus className="h-3.5 w-3.5" />
                New invoice
              </Button>
            </>
          )}
        </div>
      </StageReveal>

      {/* Filter Bar */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search invoice ID, student name, or number..."
              className="pl-8"
              aria-label="Search invoices"
            />
          </div>
          <Select value={termFilter} onValueChange={setTermFilter}>
            <SelectTrigger className="w-[150px]" aria-label="Filter by term">
              <SelectValue placeholder="All terms" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All terms</SelectItem>
              {state.settings.terms.map((t) => (
                <SelectItem key={t.name} value={t.name}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Status filter">
          {STATUS_FILTERS.map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(status)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {status}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Data Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Invoice</th>
                {role !== "Student" && <th className="px-4 py-3">Student</th>}
                <th className="px-4 py-3">Term</th>
                <th className="px-4 py-3">Due date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {visibleInvoices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                    No invoices match your search or filters.
                  </td>
                </tr>
              ) : (
                visibleInvoices.map((inv) => {
                  const student = state.students.find((s) => s.id === inv.studentId);
                  const totals = getInvoiceTotals(state, inv);
                  const status = getInvoiceStatus(state, inv);
                  return (
                    <tr
                      key={inv.id}
                      onClick={() => onSelectInvoiceId(inv.id)}
                      className="cursor-pointer transition-colors hover:bg-muted/45"
                    >
                      <td className="px-4 py-3 font-mono font-medium text-foreground">{inv.id}</td>
                      {role !== "Student" && (
                        <td className="px-4 py-3">
                          <div className="font-medium text-foreground">{student?.name ?? inv.studentId}</div>
                          <div className="text-[11px] text-muted-foreground">{student?.grade}</div>
                        </td>
                      )}
                      <td className="px-4 py-3 text-muted-foreground">{inv.term}</td>
                      <td className="px-4 py-3 text-muted-foreground">{formatDate(inv.dueDate)}</td>
                      <td className="px-4 py-3">
                        <InvoiceStatusBadge status={status} />
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-foreground">
                        {formatMoney(totals.totalCents, currency)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-semibold tabular-nums ${
                          totals.balanceCents > 0 ? "text-foreground" : "text-success"
                        }`}
                      >
                        {formatMoney(totals.balanceCents, currency)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Sample Billing Support Tickets */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Ticket className="h-4 w-4" />
            </span>
            <div>
              <CardTitle>Sample Billing Tickets</CardTitle>
              <CardDescription>
                Sample dispute, installment, and fee adjustment tickets linked to invoices
              </CardDescription>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setTicketInvoiceId(visibleInvoices[0]?.id ?? "INV-2026-000001");
              setTicketSubject("");
              setShowTicketDialog(true);
            }}
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            New sample ticket
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {tickets.map((tkt) => (
            <div
              key={tkt.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 px-3.5 py-2.5 text-xs hover:bg-muted/40 transition-colors"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold text-foreground">{tkt.id}</span>
                  <button
                    type="button"
                    onClick={() => onSelectInvoiceId(tkt.invoiceId)}
                    className="font-mono text-[11px] text-primary hover:underline"
                  >
                    {tkt.invoiceId}
                  </button>
                  <Badge
                    variant={
                      tkt.priority === "High"
                        ? "destructive"
                        : tkt.priority === "Normal"
                          ? "info"
                          : "secondary"
                    }
                  >
                    {tkt.priority}
                  </Badge>
                </div>
                <p className="font-medium text-foreground">{tkt.subject}</p>
                <p className="text-[11px] text-muted-foreground">
                  {tkt.requester} · Opened {formatDate(tkt.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge
                  variant={
                    tkt.status === "Resolved"
                      ? "success"
                      : tkt.status === "In Review"
                        ? "warning"
                        : "info"
                  }
                >
                  {tkt.status}
                </Badge>
                {tkt.status !== "Resolved" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setTickets((prev) =>
                        prev.map((item) =>
                          item.id === tkt.id ? { ...item, status: "Resolved" } : item,
                        ),
                      );
                      toast.success(`Ticket ${tkt.id} marked resolved.`);
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                    Resolve
                  </Button>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* New Sample Ticket Dialog */}
      <Dialog open={showTicketDialog} onOpenChange={setShowTicketDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create sample billing ticket</DialogTitle>
            <DialogDescription>
              Log a sample inquiry, waiver, or installment request tied to an invoice.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (ticketSubject.trim().length < 4) {
                toast.error("Enter a brief ticket subject.");
                return;
              }
              const nextTicket: SampleTicket = {
                id: `TKT-${2040 + tickets.length + 1}`,
                invoiceId: ticketInvoiceId.trim() || "INV-2026-000001",
                subject: ticketSubject.trim(),
                requester: `${role} Demo User`,
                priority: ticketPriority,
                status: "Open",
                createdAt: new Date().toISOString().slice(0, 10),
              };
              setTickets((prev) => [nextTicket, ...prev]);
              setShowTicketDialog(false);
              toast.success(`Created sample ticket ${nextTicket.id}.`);
            }}
            className="space-y-3.5"
          >
            <div className="space-y-1">
              <Label>Invoice ID</Label>
              <Input
                value={ticketInvoiceId}
                onChange={(e) => setTicketInvoiceId(e.target.value)}
                className="font-mono"
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Subject</Label>
              <Input
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="e.g. Request partial payment extension"
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Priority</Label>
              <Select
                value={ticketPriority}
                onValueChange={(v) => setTicketPriority(v as "Low" | "Normal" | "High")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Low">Low</SelectItem>
                  <SelectItem value="Normal">Normal</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowTicketDialog(false)}>
                Cancel
              </Button>
              <Button type="submit">Create ticket</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Slide-over Invoice Detail Sheet */}
      <Sheet open={Boolean(activeInvoice)} onOpenChange={(open) => !open && onSelectInvoiceId(null)}>
        <SheetContent className="overflow-y-auto">
          {activeInvoice && (() => {
            const student = state.students.find((s) => s.id === activeInvoice.studentId);
            const totals = getInvoiceTotals(state, activeInvoice);
            const status = getInvoiceStatus(state, activeInvoice);
            const payments = state.payments.filter((p) => p.invoiceId === activeInvoice.id);
            return (
              <>
                <SheetHeader>
                  <div className="flex items-center gap-2">
                    <SheetTitle className="font-mono">{activeInvoice.id}</SheetTitle>
                    <InvoiceStatusBadge status={status} />
                  </div>
                  <SheetDescription>
                    {student?.name ?? activeInvoice.studentId} · {activeInvoice.term}
                  </SheetDescription>
                </SheetHeader>

                <div className="p-6 space-y-5 text-xs">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-lg bg-surface border border-border p-3">
                      <p className="text-[10px] text-muted-foreground">Total</p>
                      <p className="font-semibold tabular-nums mt-0.5">{formatMoney(totals.totalCents, currency)}</p>
                    </div>
                    <div className="rounded-lg bg-surface border border-border p-3">
                      <p className="text-[10px] text-muted-foreground">Paid</p>
                      <p className="font-semibold tabular-nums text-success mt-0.5">{formatMoney(totals.paidCents, currency)}</p>
                    </div>
                    <div className="rounded-lg bg-surface border border-border p-3">
                      <p className="text-[10px] text-muted-foreground">Balance</p>
                      <p className="font-semibold tabular-nums mt-0.5">{formatMoney(totals.balanceCents, currency)}</p>
                    </div>
                  </div>

                  {/* Line Items */}
                  <div className="space-y-2">
                    <h4 className="font-semibold text-foreground">Line Items</h4>
                    <div className="rounded-lg border border-border divide-y divide-border/70">
                      {activeInvoice.lines.map((line) => (
                        <div key={line.id} className="flex items-center justify-between px-3.5 py-2.5">
                          <span className="text-foreground">{line.description}</span>
                          <span className="tabular-nums font-medium">{formatMoney(line.amountCents, currency)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Primary action */}
                  {totals.balanceCents > 0 && !activeInvoice.cancelledAt && (
                    <div className="flex flex-wrap gap-2">
                      {role === "Student" ? (
                        <Button className="w-full" onClick={() => onStudentPay(activeInvoice)}>
                          <CreditCard className="h-3.5 w-3.5" />
                          Pay {formatMoney(totals.balanceCents, currency)} online
                        </Button>
                      ) : (
                        <Button className="w-full" onClick={() => onRecordCounterPayment(activeInvoice)}>
                          <Wallet className="h-3.5 w-3.5" />
                          Record counter payment
                        </Button>
                      )}
                    </div>
                  )}

                  {/* Payments */}
                  <div className="space-y-2">
                    <h4 className="font-semibold text-foreground">Payments ({payments.length})</h4>
                    {payments.length === 0 ? (
                      <p className="text-muted-foreground">No payments recorded yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {payments.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => onViewReceipt(p)}
                            className="w-full flex items-center justify-between rounded-lg border border-border/70 px-3 py-2.5 text-left hover:bg-muted/50"
                          >
                            <div className="flex items-center gap-2.5">
                              <Receipt className="h-3.5 w-3.5 text-success" />
                              <div>
                                <p className="font-mono font-medium">{p.id}</p>
                                <p className="text-[10px] text-muted-foreground">
                                  {p.method} · {formatDateTime(p.paidAt)}
                                </p>
                              </div>
                            </div>
                            <span className="font-semibold tabular-nums text-success">
                              {formatMoney(p.amountCents, currency)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Admin Cancel Section */}
                  {role === "Admin" && !activeInvoice.cancelledAt && totals.paidCents === 0 && (
                    <>
                      <Separator />
                      <div className="space-y-2.5">
                        <h4 className="font-semibold text-destructive flex items-center gap-1.5">
                          <Ban className="h-3.5 w-3.5" />
                          Cancel invoice
                        </h4>
                        <Input
                          value={cancelReason}
                          onChange={(e) => setCancelReason(e.target.value)}
                          placeholder="Reason for cancellation (min 5 chars)"
                        />
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={handleCancelInvoice}
                          disabled={cancelReason.trim().length < 5}
                        >
                          Cancel invoice
                        </Button>
                      </div>
                    </>
                  )}
                  {activeInvoice.cancelledAt && (
                    <div className="rounded-lg border border-border bg-muted/50 p-3 text-muted-foreground">
                      Cancelled on {formatDateTime(activeInvoice.cancelledAt)}. Reason:{" "}
                      <span className="text-foreground font-medium">{activeInvoice.cancelReason}</span>
                    </div>
                  )}
                </div>
              </>
            );
          })()}
        </SheetContent>
      </Sheet>

      {/* New Single Invoice Dialog */}
      <NewInvoiceDialog
        open={showNewDialog}
        onOpenChange={setShowNewDialog}
        state={state}
        onCreated={(next, invoice) => {
          onUpdateState(next);
          onSelectInvoiceId(invoice.id);
          toast.success(`Created invoice ${invoice.id}.`);
        }}
      />

      {/* Bulk Generate Dialog */}
      <BulkGenerateDialog
        open={showGenerateDialog}
        onOpenChange={setShowGenerateDialog}
        state={state}
        onGenerated={(next, created, skipped) => {
          onUpdateState(next);
          toast.success(`Generated ${created} invoices (${skipped} skipped).`);
        }}
      />
    </div>
  );
}

function NewInvoiceDialog({
  open,
  onOpenChange,
  state,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  state: DemoState;
  onCreated: (next: DemoState, inv: DemoInvoice) => void;
}) {
  const activeStudents = state.students.filter((s) => s.active);
  const [studentId, setStudentId] = useState(activeStudents[0]?.id ?? "");
  const [term, setTerm] = useState(state.settings.terms[0]?.name ?? "");
  const [dueDate, setDueDate] = useState(state.settings.terms[0]?.endDate ?? "2026-12-30");
  const [desc, setDesc] = useState("Term tuition fee");
  const [amount, setAmount] = useState("450");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const result = createSingleInvoice(state, {
      studentId,
      term,
      dueDate,
      lines: [
        {
          id: `line-${Date.now()}`,
          description: desc.trim(),
          amountCents: Math.round(Number(amount) * 100),
        },
      ],
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onCreated(result.value.state, result.value.invoice);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create single invoice</DialogTitle>
          <DialogDescription>Issue a new invoice to an active student.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <Label>Student</Label>
            <Select value={studentId} onValueChange={setStudentId}>
              <SelectTrigger>
                <SelectValue placeholder="Choose student" />
              </SelectTrigger>
              <SelectContent>
                {activeStudents.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name} ({s.grade})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Term</Label>
              <Select value={term} onValueChange={setTerm}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {state.settings.terms.map((t) => (
                    <SelectItem key={t.name} value={t.name}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Due date</Label>
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
            </div>
          </div>
          <div className="space-y-1">
            <Label>Fee description</Label>
            <Input value={desc} onChange={(e) => setDesc(e.target.value)} required />
          </div>
          <div className="space-y-1">
            <Label>Amount ({state.settings.currency})</Label>
            <Input type="number" step="0.01" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </div>
          {error && (
            <p className="rounded-lg bg-destructive-subtle px-3 py-2 text-xs text-destructive">{error}</p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Create invoice</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function BulkGenerateDialog({
  open,
  onOpenChange,
  state,
  onGenerated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  state: DemoState;
  onGenerated: (next: DemoState, created: number, skipped: number) => void;
}) {
  const [grade, setGrade] = useState("Grade 10");
  const [term, setTerm] = useState(state.settings.terms[0]?.name ?? "");
  const [dueDate, setDueDate] = useState(state.settings.terms[0]?.endDate ?? "2026-12-30");

  const preview = previewInvoiceGeneration(state, grade, term, dueDate);

  const handleGenerate = () => {
    const res = generateDemoInvoices(state, grade, term, dueDate);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    onGenerated(res.value.state, res.value.created, res.value.skipped);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            Bulk generate invoices
          </DialogTitle>
          <DialogDescription>
            Create term invoices from a fee structure for an entire grade.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Grade</Label>
              <Select value={grade} onValueChange={setGrade}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Grade 10">Grade 10</SelectItem>
                  <SelectItem value="Grade 11">Grade 11</SelectItem>
                  <SelectItem value="Grade 12">Grade 12</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Term</Label>
              <Select value={term} onValueChange={setTerm}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {state.settings.terms.map((t) => (
                    <SelectItem key={t.name} value={t.name}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label>Due date</Label>
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>

          {preview.ok ? (
            <div className="rounded-lg border border-border bg-surface p-3.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">To create</span>
                <Badge variant="success">{preview.toCreate.length} invoices</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Already billed (skipped)</span>
                <span className="font-medium">{preview.skipped.length}</span>
              </div>
              <div className="flex items-center justify-between border-t border-border/60 pt-1.5">
                <span className="text-muted-foreground">Projected total</span>
                <span className="font-semibold tabular-nums">
                  {formatMoney(preview.totalCents, state.settings.currency)}
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-lg bg-warning-subtle px-3 py-2.5 text-warning">
              {preview.error}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleGenerate}
            disabled={!preview.ok || preview.toCreate.length === 0}
          >
            Generate {preview.ok ? preview.toCreate.length : 0} invoices
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
