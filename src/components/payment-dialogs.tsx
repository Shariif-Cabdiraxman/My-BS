import { useEffect, useState } from "react";
import { CreditCard, Loader2, ShieldCheck, Wallet } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DuoIcon } from "@/components/ui/duo-icon";
import {
  getInvoiceTotals,
  recordDemoPayment,
  type DemoInvoice,
  type DemoPayment,
  type DemoState,
  type DemoUser,
} from "@/lib/billing/demo-store";
import { formatMoney } from "@/lib/billing/format";

interface StudentCheckoutDialogProps {
  invoice: DemoInvoice | null;
  state: DemoState;
  onOpenChange: (open: boolean) => void;
  onSuccess: (nextState: DemoState, payment: DemoPayment) => void;
}

export function StudentCheckoutDialog({
  invoice,
  state,
  onOpenChange,
  onSuccess,
}: StudentCheckoutDialogProps) {
  const currency = state.settings.currency;
  const totals = invoice ? getInvoiceTotals(state, invoice) : null;
  const [amount, setAmount] = useState("");
  const [cardNumber, setCardNumber] = useState("4242 4242 4242 4242");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (invoice && totals) {
      setAmount((totals.balanceCents / 100).toFixed(2));
      setCardNumber("4242 4242 4242 4242");
      setError(null);
    }
  }, [invoice, totals?.balanceCents]);

  if (!invoice || !totals) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const amountCents = Math.round(Number(amount) * 100);
    if (!Number.isFinite(amountCents) || amountCents <= 0) {
      setError("Enter a payment amount greater than zero.");
      return;
    }
    setSubmitting(true);
    window.setTimeout(() => {
      const result = recordDemoPayment(state, {
        invoiceId: invoice.id,
        amountCents,
        method: "Card",
        channel: "ONLINE",
        cardNumber,
      });
      setSubmitting(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onSuccess(result.value.state, result.value.payment);
      onOpenChange(false);
    }, 350);
  };

  return (
    <Dialog open={Boolean(invoice)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 pr-6">
            <DuoIcon icon={CreditCard} tone="primary" size="md" />
            <div>
              <DialogTitle>Complete payment</DialogTitle>
              <DialogDescription className="font-mono text-[11px]">
                {invoice.id} · Balance {formatMoney(totals.balanceCents, currency)}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="checkout-amount">Payment amount ({currency})</Label>
            <Input
              id="checkout-amount"
              type="number"
              step="0.01"
              min="0.01"
              max={(totals.balanceCents / 100).toFixed(2)}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="tabular-nums font-medium"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="checkout-card">Card number (simulated)</Label>
            <Input
              id="checkout-card"
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              placeholder="4242 4242 4242 4242"
              className="font-mono"
              required
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setCardNumber("4242 4242 4242 4242")}
                className="rounded-md border border-success/30 bg-success-subtle px-2 py-0.5 text-[10px] font-medium text-success hover:opacity-80"
              >
                Use test success card
              </button>
              <button
                type="button"
                onClick={() => setCardNumber("4000 0000 0000 0002")}
                className="rounded-md border border-destructive/30 bg-destructive-subtle px-2 py-0.5 text-[10px] font-medium text-destructive hover:opacity-80"
              >
                Use test decline card
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/25 bg-destructive-subtle px-3 py-2 text-xs text-destructive"
            >
              {error}
            </div>
          )}

          <div className="flex items-center gap-2 rounded-lg bg-muted/60 px-3 py-2 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
            Simulated checkout only — no real card is charged.
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {submitting ? "Processing..." : `Pay ${amount ? formatMoney(Math.round(Number(amount) * 100) || 0, currency) : ""}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface CounterPaymentDialogProps {
  invoice: DemoInvoice | null;
  state: DemoState;
  currentUser: DemoUser;
  onOpenChange: (open: boolean) => void;
  onSuccess: (nextState: DemoState, payment: DemoPayment) => void;
}

export function CounterPaymentDialog({
  invoice,
  state,
  currentUser,
  onOpenChange,
  onSuccess,
}: CounterPaymentDialogProps) {
  const currency = state.settings.currency;
  const totals = invoice ? getInvoiceTotals(state, invoice) : null;
  const student = invoice ? state.students.find((s) => s.id === invoice.studentId) : null;

  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"Cash" | "Bank deposit" | "Mobile money" | "Card machine">("Cash");
  const [reference, setReference] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (invoice && totals) {
      setAmount((totals.balanceCents / 100).toFixed(2));
      setMethod("Cash");
      setReference("");
      setError(null);
    }
  }, [invoice, totals?.balanceCents]);

  if (!invoice || !totals) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const amountCents = Math.round(Number(amount) * 100);
    const result = recordDemoPayment(state, {
      invoiceId: invoice.id,
      amountCents,
      method,
      channel: "COUNTER",
      reference: reference.trim() || undefined,
      receivedById: currentUser.id,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onSuccess(result.value.state, result.value.payment);
    onOpenChange(false);
  };

  return (
    <Dialog open={Boolean(invoice)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 pr-6">
            <DuoIcon icon={Wallet} tone="success" size="md" />
            <div>
              <DialogTitle>Record counter payment</DialogTitle>
              <DialogDescription>
                {student?.name ?? invoice.studentId} ·{" "}
                <span className="font-mono">{invoice.id}</span>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-lg bg-surface border border-border px-3.5 py-2.5 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Remaining balance</span>
            <span className="font-semibold tabular-nums text-foreground">
              {formatMoney(totals.balanceCents, currency)}
            </span>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="counter-amount">Amount received ({currency})</Label>
            <Input
              id="counter-amount"
              type="number"
              step="0.01"
              min="0.01"
              max={(totals.balanceCents / 100).toFixed(2)}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="tabular-nums font-medium"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="counter-method">Payment method</Label>
            <Select
              value={method}
              onValueChange={(v) =>
                setMethod(v as "Cash" | "Bank deposit" | "Mobile money" | "Card machine")
              }
            >
              <SelectTrigger id="counter-method">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Cash">Cash</SelectItem>
                <SelectItem value="Bank deposit">Bank deposit</SelectItem>
                <SelectItem value="Mobile money">Mobile money</SelectItem>
                <SelectItem value="Card machine">Card machine</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="counter-ref">
              Reference {method === "Bank deposit" ? "(required)" : "(optional)"}
            </Label>
            <Input
              id="counter-ref"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder={method === "Bank deposit" ? "e.g. DEP-2026-9910" : "Receipt / slip ref"}
              className="font-mono"
              required={method === "Bank deposit"}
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

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Confirm payment</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
