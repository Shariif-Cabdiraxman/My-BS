import { Badge } from "@/components/ui/badge";

export function InvoiceStatusBadge({ status }: { status: string }) {
  const variant = (() => {
    switch (status) {
      case "Paid":
        return "success" as const;
      case "Overdue":
        return "destructive" as const;
      case "Partially paid":
        return "warning" as const;
      case "Unpaid":
        return "info" as const;
      case "Cancelled":
      default:
        return "secondary" as const;
    }
  })();

  return <Badge variant={variant}>{status}</Badge>;
}

export function PaymentMethodBadge({ method }: { method: string }) {
  const variant = (() => {
    switch (method) {
      case "Cash":
        return "success" as const;
      case "Card":
        return "info" as const;
      case "Mobile money":
        return "default" as const;
      case "Bank deposit":
        return "warning" as const;
      case "Card machine":
      default:
        return "secondary" as const;
    }
  })();

  return <Badge variant={variant}>{method}</Badge>;
}
