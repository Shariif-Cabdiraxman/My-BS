import { useEffect, useState } from "react";
import {
  Accessibility,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCheck2,
  Lock,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { DuoIcon } from "@/components/ui/duo-icon";
import {
  downloadTextFile,
  formatDateTime,
  type LegalConsentState,
} from "@/lib/billing/format";
import type { DemoState } from "@/lib/billing/demo-store";

export type LegalTab = "accessibility" | "privacy" | "agreements" | "disclaimer";

interface LegalCenterProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: LegalTab;
  consent: LegalConsentState;
  onUpdateConsent: (next: LegalConsentState) => void;
  state: DemoState;
  onResetAllData: () => void;
}

const SECTIONS: Array<{
  id: LegalTab;
  label: string;
  subtitle: string;
  icon: typeof Accessibility;
}> = [
  {
    id: "accessibility",
    label: "Accessibility",
    subtitle: "WCAG status & limits",
    icon: Accessibility,
  },
  {
    id: "privacy",
    label: "Privacy Policy",
    subtitle: "Local-only browser data",
    icon: Lock,
  },
  {
    id: "agreements",
    label: "User Agreements",
    subtitle: "Consent & audit log",
    icon: FileCheck2,
  },
  {
    id: "disclaimer",
    label: "Legal Disclaimer",
    subtitle: "Non-binding notices",
    icon: AlertTriangle,
  },
];

export function LegalCenter({
  open,
  onOpenChange,
  defaultTab = "accessibility",
  consent,
  onUpdateConsent,
  state,
  onResetAllData,
}: LegalCenterProps) {
  const [activeTab, setActiveTab] = useState<LegalTab>(defaultTab);
  const [feedback, setFeedback] = useState("");
  const [localPrivacy, setLocalPrivacy] = useState(consent.privacyAccepted);
  const [localNotice, setLocalNotice] = useState(consent.prototypeNoticeAccepted);

  useEffect(() => {
    if (open) setActiveTab(defaultTab);
  }, [open, defaultTab]);

  const allChecked = localPrivacy && localNotice;

  const handleSaveAgreements = () => {
    const now = new Date().toISOString();
    onUpdateConsent({
      ...consent,
      termsAccepted: true,
      privacyAccepted: localPrivacy,
      prototypeNoticeAccepted: localNotice,
      acceptedAt: allChecked ? now : consent.acceptedAt,
    });
    toast.success("Agreement preferences saved locally.");
  };

  const handleToggleHighContrast = (checked: boolean) => {
    onUpdateConsent({ ...consent, highContrast: checked });
    document.documentElement.classList.toggle("high-contrast", checked);
    toast.success(checked ? "High-contrast mode enabled." : "High-contrast mode disabled.");
  };

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = feedback.trim();
    if (trimmed.length < 10) {
      toast.error("Please describe the accessibility issue in at least 10 characters.");
      return;
    }
    const next: LegalConsentState = {
      ...consent,
      feedbackLog: [
        { id: `A11Y-${Date.now()}`, message: trimmed, createdAt: new Date().toISOString() },
        ...consent.feedbackLog,
      ].slice(0, 10),
    };
    onUpdateConsent(next);
    setFeedback("");
    toast.success("Accessibility report logged locally.");
  };

  const handleExportLocalData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      notice: "Greenfield Academy Billing browser-only demo export (synthetic data only).",
      legalConsent: consent,
      billingState: state,
    };
    downloadTextFile(
      `greenfield-billing-data-export-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
      "application/json",
    );
    toast.success("Exported local workspace data as JSON.");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[82vh] flex flex-col p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 py-4 border-b border-border bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 pr-8">
            <div className="flex items-center gap-3">
              <DuoIcon icon={Scale} tone="primary" size="md" />
              <div>
                <DialogTitle className="text-base">Legal & Accessibility Center</DialogTitle>
                <DialogDescription>
                  WCAG conformance disclosures, non-compliance limits, privacy, and local data controls.
                </DialogDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="warning">Non-Certified Prototype</Badge>
              <Badge variant={consent.acceptedAt ? "success" : "outline"}>
                {consent.acceptedAt ? "Agreements Accepted" : "Review Pending"}
              </Badge>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 grid md:grid-cols-[210px_1fr] min-h-0 overflow-hidden">
          <aside className="border-b md:border-b-0 md:border-r border-border bg-sidebar p-3 flex md:flex-col gap-1 overflow-x-auto">
            {SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const active = activeTab === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveTab(sec.id)}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-left transition-colors shrink-0 ${
                    active
                      ? "bg-surface-elevated text-foreground ring-1 ring-border"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? "text-primary" : ""}`} />
                  <div className="min-w-0">
                    <p className="text-xs font-medium leading-tight">{sec.label}</p>
                    <p className="text-[10px] text-muted-foreground hidden md:block truncate">
                      {sec.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </aside>

          <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
            {activeTab === "accessibility" && (
              <div className="space-y-5">
                <div className="flex items-start gap-3 rounded-lg bg-warning-subtle/60 px-4 py-3 text-foreground">
                  <ShieldAlert className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      Accessibility Non-Compliance & Prototype Disclosure
                    </p>
                    <p className="text-muted-foreground leading-relaxed">
                      This workspace targets <strong>WCAG 2.1 Level AA</strong>, but is{" "}
                      <strong>not formally audited or certified</strong> under ADA Title III, Section 508,
                      or EN 301 549. Do not deploy for regulated institutional use without formal
                      assistive-technology remediation.
                    </p>
                  </div>
                </div>

                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-2">
                    <h4 className="font-semibold text-foreground">Built-in Accessibility Controls</h4>
                    <ul className="text-muted-foreground space-y-1.5 list-disc pl-4 leading-relaxed">
                      <li>Skip-to-main-content keyboard landmark</li>
                      <li>Keyboard-navigable <code>⌘K</code> command palette & dialogs</li>
                      <li>Respects OS <code>prefers-reduced-motion</code> setting</li>
                      <li>Semantic light/dark & high-contrast display modes</li>
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-semibold text-foreground">Known Non-Compliance Gaps</h4>
                    <ul className="text-muted-foreground space-y-1.5 list-disc pl-4 leading-relaxed">
                      <li>SVG area charts lack full screen-reader data table fallback</li>
                      <li>Print receipt layout is optimized for visual PDF output</li>
                      <li>Not certified across JAWS, NVDA, and VoiceOver combinations</li>
                    </ul>
                  </div>
                </div>

                <Separator />

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <Label htmlFor="high-contrast-toggle" className="text-xs font-semibold">
                      High-Contrast Borders & Text
                    </Label>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Strengthens border outlines and secondary label contrast across all screens.
                    </p>
                  </div>
                  <Switch
                    id="high-contrast-toggle"
                    checked={consent.highContrast}
                    onCheckedChange={handleToggleHighContrast}
                  />
                </div>

                <Separator />

                <form onSubmit={handleSubmitFeedback} className="space-y-2.5">
                  <Label htmlFor="a11y-feedback" className="text-xs font-semibold">
                    Log an Accessibility Barrier
                  </Label>
                  <textarea
                    id="a11y-feedback"
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    rows={2}
                    placeholder="Describe any keyboard navigation, contrast, or screen-reader issue..."
                    className="w-full rounded-lg border border-input bg-surface-elevated px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:border-foreground/50"
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-muted-foreground">
                      Saved locally ({consent.feedbackLog.length} logged).
                    </span>
                    <Button type="submit" size="sm" variant="outline">
                      Submit report
                    </Button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === "privacy" && (
              <div className="space-y-5 text-muted-foreground leading-relaxed">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">Privacy & Data Governance</h3>
                  <Badge variant="success">Zero Third-Party Trackers</Badge>
                </div>

                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-foreground">1. Local-Only Storage</h4>
                    <p className="mt-1">
                      All workspace data resides solely in your browser&apos;s <code>localStorage</code>.
                      Nothing is transmitted to external servers.
                    </p>
                  </div>
                  <Separator />
                  <div>
                    <h4 className="font-semibold text-foreground">2. FERPA / GDPR / PCI-DSS Notice</h4>
                    <p className="mt-1">
                      This prototype is <strong>not compliant</strong> with FERPA, GDPR, COPPA, or PCI-DSS.
                      Never enter real student, personal, or payment card details.
                    </p>
                  </div>
                </div>

                <Separator />

                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={handleExportLocalData}>
                    <Download className="h-3.5 w-3.5" />
                    Export local data (JSON)
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      onResetAllData();
                      onOpenChange(false);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Erase & reset all data
                  </Button>
                </div>
              </div>
            )}

            {activeTab === "agreements" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-foreground">User Agreement Acknowledgments</h4>
                  {consent.acceptedAt && (
                    <Badge variant="success">Accepted {formatDateTime(consent.acceptedAt)}</Badge>
                  )}
                </div>

                <div className="space-y-2.5">
                  <label className="flex items-start gap-2.5 cursor-pointer py-2">
                    <input
                      type="checkbox"
                      checked={localPrivacy}
                      onChange={(e) => setLocalPrivacy(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-primary rounded"
                    />
                    <span className="text-foreground leading-relaxed">
                      I accept the <strong>Privacy Policy</strong> and agree to use synthetic demo data only.
                    </span>
                  </label>

                  <Separator />

                  <label className="flex items-start gap-2.5 cursor-pointer py-2">
                    <input
                      type="checkbox"
                      checked={localNotice}
                      onChange={(e) => setLocalNotice(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-primary rounded"
                    />
                    <span className="text-foreground leading-relaxed">
                      I understand this prototype is provided <strong>&ldquo;AS IS&rdquo;</strong> and is{" "}
                      <strong>not legally certified</strong> for accessibility or production financial compliance.
                    </span>
                  </label>
                </div>

                <div className="flex justify-end pt-2">
                  <Button size="sm" onClick={handleSaveAgreements} disabled={!allChecked}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirm & save agreement
                  </Button>
                </div>
              </div>
            )}

            {activeTab === "disclaimer" && (
              <div className="space-y-4 text-muted-foreground leading-relaxed">
                <div className="flex items-start gap-3 rounded-lg bg-destructive-subtle/60 px-4 py-3 text-foreground">
                  <ShieldCheck className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold">Non-Binding Financial Disclaimer</p>
                    <p className="text-muted-foreground">
                      Greenfield Academy Billing is a frontend UI demonstration. No real school, bank,
                      card network, or tax authority is connected.
                    </p>
                  </div>
                </div>
                <ul className="space-y-2 list-disc pl-5">
                  <li>Demo accounts use the public password <code>demo123</code> for exploration.</li>
                  <li>Test card numbers (<code>4242...4242</code> / <code>4000...0002</code>) are local mock rules.</li>
                  <li>Consult qualified legal and accessibility counsel before any production deployment.</li>
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border bg-surface px-6 py-3">
          <p className="text-[11px] text-muted-foreground">
            Template legal & accessibility disclosures for prototype transparency.
          </p>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
