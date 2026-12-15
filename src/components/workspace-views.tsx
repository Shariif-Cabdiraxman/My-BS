import { useMemo, useState } from "react";
import {
  Download,
  Layers,
  Plus,
  Printer,
  RefreshCw,
  Scale,
  Search,
  UserPlus,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { DuoIcon } from "@/components/ui/duo-icon";
import { PaymentMethodBadge } from "@/components/ui/status-badge";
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
import { StageReveal } from "@/components/ui/motion-primitives";
import {
  createDemoStaff,
  getInvoiceTotals,
  makeCsv,
  setDemoStudentActive,
  setDemoUserActive,
  updateDemoSettings,
  upsertDemoFeeStructure,
  upsertDemoStudent,
  type DemoInvoice,
  type DemoPayment,
  type DemoRole,
  type DemoState,
  type DemoUser,
} from "@/lib/billing/demo-store";
import {
  downloadTextFile,
  formatDateTime,
  formatMoney,
  getInitials,
} from "@/lib/billing/format";
import type { LegalTab } from "@/components/legal-center";

/* -------------------- PAYMENTS VIEW -------------------- */

export function PaymentsView({
  state,
  role,
  currentStudentId,
  onViewReceipt,
}: {
  state: DemoState;
  role: DemoRole;
  currentStudentId?: string;
  onViewReceipt: (payment: DemoPayment) => void;
}) {
  const currency = state.settings.currency;
  const [query, setQuery] = useState("");

  const payments = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.payments.filter((p) => {
      if (role === "Student" && p.studentId !== currentStudentId) return false;
      if (!q) return true;
      const student = state.students.find((s) => s.id === p.studentId);
      return (
        p.id.toLowerCase().includes(q) ||
        p.invoiceId.toLowerCase().includes(q) ||
        (student?.name.toLowerCase().includes(q) ?? false) ||
        p.method.toLowerCase().includes(q)
      );
    });
  }, [state, role, currentStudentId, query]);

  const handleExport = () => {
    const headers = ["Receipt", "Invoice", "Student", "Method", "Channel", "Reference", "Amount", "Date"];
    const rows = payments.map((p) => {
      const student = state.students.find((s) => s.id === p.studentId);
      return [
        p.id,
        p.invoiceId,
        student?.name ?? p.studentId,
        p.method,
        p.channel,
        p.reference ?? "",
        (p.amountCents / 100).toFixed(2),
        p.paidAt,
      ];
    });
    downloadTextFile("greenfield-payments.csv", makeCsv(headers, rows));
    toast.success(`Exported ${payments.length} receipts to CSV.`);
  };

  return (
    <div className="space-y-5">
      <StageReveal className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Payments</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {payments.length} recorded receipts · click any row to print
          </p>
        </div>
        {role !== "Student" && (
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        )}
      </StageReveal>

      <div className="relative max-w-sm">
        <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search receipt ID, student, method..."
          className="pl-8"
        />
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Receipt</th>
                <th className="px-4 py-3">Invoice</th>
                {role !== "Student" && <th className="px-4 py-3">Student</th>}
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {payments.map((p) => {
                const student = state.students.find((s) => s.id === p.studentId);
                return (
                  <tr key={p.id} className="hover:bg-muted/40 transition-colors">
                    <td className="px-4 py-3 font-mono font-medium">{p.id}</td>
                    <td className="px-4 py-3 font-mono text-muted-foreground">{p.invoiceId}</td>
                    {role !== "Student" && (
                      <td className="px-4 py-3 font-medium">{student?.name ?? p.studentId}</td>
                    )}
                    <td className="px-4 py-3">
                      <PaymentMethodBadge method={p.method} />
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDateTime(p.paidAt)}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-success">
                      {formatMoney(p.amountCents, currency)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="sm" onClick={() => onViewReceipt(p)}>
                        <Printer className="h-3.5 w-3.5" />
                        Receipt
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/* -------------------- STUDENTS VIEW -------------------- */

export function StudentsView({
  state,
  role,
  onUpdateState,
  onCollectPayment,
}: {
  state: DemoState;
  role: DemoRole;
  onUpdateState: (next: DemoState) => void;
  onCollectPayment: (invoice: DemoInvoice) => void;
}) {
  const currency = state.settings.currency;
  const [query, setQuery] = useState("");
  const [openAdd, setOpenAdd] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [studentNumber, setStudentNumber] = useState(`STU-${String(state.students.length + 1).padStart(4, "0")}`);
  const [grade, setGrade] = useState<"Grade 10" | "Grade 11" | "Grade 12">("Grade 10");
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.students.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.studentNumber.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.grade.toLowerCase().includes(q),
    );
  }, [state.students, query]);

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = upsertDemoStudent(state, { name, email, studentNumber, grade });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onUpdateState(res.value.state);
    setName("");
    setEmail("");
    setStudentNumber(`STU-${String(res.value.state.students.length + 1).padStart(4, "0")}`);
    setOpenAdd(false);
    toast.success(`Added student ${res.value.student.name}.`);
  };

  return (
    <div className="space-y-5">
      <StageReveal className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Students</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {filtered.length} enrolled accounts
          </p>
        </div>
        {role === "Admin" && (
          <Button size="sm" onClick={() => setOpenAdd(true)}>
            <UserPlus className="h-3.5 w-3.5" />
            Add student
          </Button>
        )}
      </StageReveal>

      <div className="relative max-w-sm">
        <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search student name, ID, or grade..."
          className="pl-8"
        />
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Grade</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Balance</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filtered.map((s) => {
                const openInvoices = state.invoices.filter(
                  (inv) =>
                    inv.studentId === s.id &&
                    !inv.cancelledAt &&
                    getInvoiceTotals(state, inv).balanceCents > 0,
                );
                const balance = openInvoices.reduce(
                  (sum, inv) => sum + getInvoiceTotals(state, inv).balanceCents,
                  0,
                );
                return (
                  <tr key={s.id} className="hover:bg-muted/40 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                          {getInitials(s.name)}
                        </span>
                        <div>
                          <p className="font-medium text-foreground">{s.name}</p>
                          <p className="text-[11px] text-muted-foreground">{s.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-muted-foreground">{s.studentNumber}</td>
                    <td className="px-4 py-3 text-muted-foreground">{s.grade}</td>
                    <td className="px-4 py-3">
                      <Badge variant={s.active ? "success" : "secondary"}>
                        {s.active ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-semibold tabular-nums ${
                        balance > 0 ? "text-warning" : "text-success"
                      }`}
                    >
                      {formatMoney(balance, currency)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {openInvoices[0] && (
                          <Button
                            size="sm"
                            variant="subtle"
                            onClick={() => onCollectPayment(openInvoices[0])}
                          >
                            <Wallet className="h-3.5 w-3.5" />
                            Collect
                          </Button>
                        )}
                        {role === "Admin" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              const res = setDemoStudentActive(state, s.id, !s.active);
                              if (res.ok) {
                                onUpdateState(res.value);
                                toast.success(`${s.name} marked ${!s.active ? "active" : "inactive"}.`);
                              }
                            }}
                          >
                            {s.active ? "Deactivate" : "Activate"}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={openAdd} onOpenChange={setOpenAdd}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add new student</DialogTitle>
            <DialogDescription>Creates a student record and simulated portal account.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddStudent} className="space-y-3.5">
            <div className="space-y-1">
              <Label>Full name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Amina Yusuf" />
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="amina@demo.school" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Student ID</Label>
                <Input value={studentNumber} onChange={(e) => setStudentNumber(e.target.value)} className="font-mono" required />
              </div>
              <div className="space-y-1">
                <Label>Grade</Label>
                <Select value={grade} onValueChange={(v) => setGrade(v as "Grade 10" | "Grade 11" | "Grade 12")}>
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
            </div>
            {error && <p className="rounded-lg bg-destructive-subtle px-3 py-2 text-xs text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>
                Cancel
              </Button>
              <Button type="submit">Save student</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* -------------------- FEE STRUCTURES VIEW -------------------- */

export function FeeStructuresView({
  state,
  onUpdateState,
}: {
  state: DemoState;
  onUpdateState: (next: DemoState) => void;
}) {
  const currency = state.settings.currency;
  const [openAdd, setOpenAdd] = useState(false);
  const [grade, setGrade] = useState<"Grade 10" | "Grade 11" | "Grade 12">("Grade 10");
  const [term, setTerm] = useState(state.settings.terms[0]?.name ?? "");
  const [itemDesc, setItemDesc] = useState("Tuition Fee");
  const [itemAmount, setItemAmount] = useState("450");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const res = upsertDemoFeeStructure(state, {
      grade,
      term,
      items: [{ description: itemDesc.trim(), amountCents: Math.round(Number(itemAmount) * 100) }],
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    onUpdateState(res.value);
    setOpenAdd(false);
    toast.success(`Saved fee structure for ${grade} · ${term}.`);
  };

  return (
    <div className="space-y-5">
      <StageReveal className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Fee structures</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Grade and term templates powering bulk invoice generation
          </p>
        </div>
        <Button size="sm" onClick={() => setOpenAdd(true)}>
          <Plus className="h-3.5 w-3.5" />
          New fee template
        </Button>
      </StageReveal>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {state.feeStructures.map((fs) => {
          const total = fs.items.reduce((sum, i) => sum + i.amountCents, 0);
          return (
            <Card key={fs.id}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div className="flex items-center gap-2.5">
                  <DuoIcon icon={Layers} tone="primary" size="sm" />
                  <div>
                    <CardTitle>{fs.grade}</CardTitle>
                    <CardDescription>{fs.term}</CardDescription>
                  </div>
                </div>
                <Badge variant="outline" className="tabular-nums">
                  {formatMoney(total, currency)}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-1.5 text-xs pt-2">
                {fs.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-muted-foreground">
                    <span>{item.description}</span>
                    <span className="tabular-nums font-medium text-foreground">
                      {formatMoney(item.amountCents, currency)}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={openAdd} onOpenChange={setOpenAdd}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>New fee structure</DialogTitle>
            <DialogDescription>Add a fee template for a class and term.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Grade</Label>
                <Select value={grade} onValueChange={(v) => setGrade(v as "Grade 10" | "Grade 11" | "Grade 12")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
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
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {state.settings.terms.map((t) => (
                      <SelectItem key={t.name} value={t.name}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Fee item label</Label>
              <Input value={itemDesc} onChange={(e) => setItemDesc(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label>Amount ({currency})</Label>
              <Input type="number" step="0.01" min="1" value={itemAmount} onChange={(e) => setItemAmount(e.target.value)} required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>Cancel</Button>
              <Button type="submit">Save template</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* -------------------- STAFF USERS VIEW -------------------- */

export function StaffUsersView({
  state,
  currentUser,
  onUpdateState,
}: {
  state: DemoState;
  currentUser: DemoUser;
  onUpdateState: (next: DemoState) => void;
}) {
  const staff = state.users.filter((u) => u.role !== "Student");
  const [openAdd, setOpenAdd] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"Admin" | "Cashier">("Cashier");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createDemoStaff(state, { name, email, role });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    onUpdateState(res.value.state);
    setName("");
    setEmail("");
    setOpenAdd(false);
    toast.success(`Added staff account ${res.value.user.name}.`);
  };

  return (
    <div className="space-y-5">
      <StageReveal className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Staff users</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Administrators and cashiers with access to the billing console
          </p>
        </div>
        <Button size="sm" onClick={() => setOpenAdd(true)}>
          <UserPlus className="h-3.5 w-3.5" />
          Invite staff
        </Button>
      </StageReveal>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {staff.map((user) => (
                <tr key={user.id} className="hover:bg-muted/40">
                  <td className="px-4 py-3">
                    <p className="font-medium">{user.name}</p>
                    <p className="text-[11px] text-muted-foreground">{user.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={user.role === "Admin" ? "default" : "info"}>{user.role}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={user.active ? "success" : "secondary"}>
                      {user.active ? "Active" : "Disabled"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={user.id === currentUser.id}
                      onClick={() => {
                        const res = setDemoUserActive(state, user.id, !user.active, currentUser.id);
                        if (!res.ok) toast.error(res.error);
                        else {
                          onUpdateState(res.value);
                          toast.success(`Updated ${user.name}.`);
                        }
                      }}
                    >
                      {user.active ? "Deactivate" : "Reactivate"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={openAdd} onOpenChange={setOpenAdd}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add staff account</DialogTitle>
            <DialogDescription>Default demo password is demo123.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-3.5">
            <div className="space-y-1">
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label>Role</Label>
              <Select value={role} onValueChange={(v) => setRole(v as "Admin" | "Cashier")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cashier">Cashier</SelectItem>
                  <SelectItem value="Admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>Cancel</Button>
              <Button type="submit">Create staff</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* -------------------- SETTINGS VIEW -------------------- */

export function SettingsView({
  state,
  onUpdateState,
  onResetDemo,
  onOpenLegal,
  highContrast,
  onToggleHighContrast,
}: {
  state: DemoState;
  onUpdateState: (next: DemoState) => void;
  onResetDemo: () => void;
  onOpenLegal: (tab?: LegalTab) => void;
  highContrast: boolean;
  onToggleHighContrast: (checked: boolean) => void;
}) {
  const [schoolName, setSchoolName] = useState(state.settings.schoolName);
  const [currency, setCurrency] = useState(state.settings.currency);
  const [invoicePrefix, setInvoicePrefix] = useState(state.settings.invoicePrefix);
  const [receiptPrefix, setReceiptPrefix] = useState(state.settings.receiptPrefix);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateDemoSettings(state, {
      ...state.settings,
      schoolName: schoolName.trim(),
      currency,
      invoicePrefix: invoicePrefix.trim().toUpperCase(),
      receiptPrefix: receiptPrefix.trim().toUpperCase(),
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    onUpdateState(res.value);
    toast.success("Billing settings updated.");
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <StageReveal>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Workspace branding, numbering, accessibility, and legal controls
        </p>
      </StageReveal>

      <Card>
        <CardHeader>
          <CardTitle>Organization & Numbering</CardTitle>
          <CardDescription>Displayed across invoices, exports, and printable receipts</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>School name</Label>
              <Input value={schoolName} onChange={(e) => setSchoolName(e.target.value)} required />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Currency</Label>
                <Select value={currency} onValueChange={(v) => setCurrency(v as "USD" | "EUR" | "GBP" | "KES")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="EUR">EUR</SelectItem>
                    <SelectItem value="GBP">GBP</SelectItem>
                    <SelectItem value="KES">KES</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Invoice prefix</Label>
                <Input value={invoicePrefix} onChange={(e) => setInvoicePrefix(e.target.value.toUpperCase())} className="font-mono" maxLength={5} required />
              </div>
              <div className="space-y-1.5">
                <Label>Receipt prefix</Label>
                <Input value={receiptPrefix} onChange={(e) => setReceiptPrefix(e.target.value.toUpperCase())} className="font-mono" maxLength={5} required />
              </div>
            </div>
            <Button type="submit" size="sm">Save settings</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Accessibility & Legal Compliance</CardTitle>
          <CardDescription>Review disclosures, non-compliance notices, and display contrast</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="settings-hc" className="text-xs font-medium">High-contrast mode</Label>
              <p className="text-[11px] text-muted-foreground">Strengthens border and text contrast across all screens.</p>
            </div>
            <Switch id="settings-hc" checked={highContrast} onCheckedChange={onToggleHighContrast} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenLegal("accessibility")}>
              <Scale className="h-3.5 w-3.5" />
              Open Legal & Accessibility Center
            </Button>
            <Button variant="destructive" size="sm" onClick={onResetDemo}>
              <RefreshCw className="h-3.5 w-3.5" />
              Reset demo data
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
