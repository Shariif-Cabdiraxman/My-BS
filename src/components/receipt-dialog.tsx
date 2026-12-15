import { CheckCircle2, Printer } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { DuoIcon } from "@/components/ui/duo-icon";
import { formatDateTime, formatMoney } from "@/lib/billing/format";
import type { DemoPayment, DemoState } from "@/lib/billing/demo-store";

interface ReceiptDialogProps {
  payment: DemoPayment | null;
  state: DemoState;
  onOpenChange: (open: boolean) => void;
}

export function ReceiptDialog({ payment, state, onOpenChange }: ReceiptDialogProps) {
  if (!payment) return null;

  const student = state.students.find((s) => s.id === payment.studentId);
  const invoice = state.invoices.find((i) => i.id === payment.invoiceId);
  const receiver = payment.receivedById
    ? state.users.find((u) => u.id === payment.receivedById)
    : undefined;
  const currency = state.settings.currency;

  return (
    <Dialog open={Boolean(payment)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md print-only-card">
        <DialogHeader>
          <div className="flex items-center gap-3 pr-6">
            <DuoIcon icon={CheckCircle2} tone="success" size="md" />
            <div>
              <DialogTitle>Payment Receipt</DialogTitle>
              <DialogDescription className="font-mono text-[11px]">
                {payment.id}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-1 text-xs">
          <div className="rounded-xl border border-border bg-surface p-4 text-center space-y-1">
            <p className="text-[11px] text-muted-foreground uppercase tracking-wider font-medium">
              Amount Paid
            </p>
            <p className="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
              {formatMoney(payment.amountCents, currency)}
            </p>
            <Badge variant="success" className="mx-auto mt-1">
              Confirmed (Simulated)
            </Badge>
          </div>

          <div className="space-y-2.5">
            <Row label="School" value={state.settings.schoolName} />
            <Row label="Student" value={student ? `${student.name} (${student.studentNumber})` : payment.studentId} />
            <Row label="Invoice" value={invoice ? `${invoice.id} · ${invoice.term}` : payment.invoiceId} mono />
            <Row label="Method" value={payment.method} />
            <Row label="Channel" value={payment.channel === "ONLINE" ? "Online checkout" : "Counter desk"} />
            {payment.reference && <Row label="Reference" value={payment.reference} mono />}
            {receiver && <Row label="Received by" value={receiver.name} />}
            <Row label="Date & time" value={formatDateTime(payment.paidAt)} />
          </div>

          <Separator />

          <p className="text-[10px] text-muted-foreground leading-relaxed text-center">
            Demonstration receipt generated locally in the browser. Not a valid tax invoice or
            legal proof of payment.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 no-print">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" />
            Print receipt
          </Button>
          <Button size="sm" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className={`font-medium text-foreground text-right ${mono ? "font-mono" : ""}`}>
        {value}
      </span>
    </div>
  );
}
