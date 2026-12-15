import { createFileRoute } from "@tanstack/react-router";
import { BillingApp } from "@/components/billing-app";

export const Route = createFileRoute("/")({
  component: BillingApp,
});
