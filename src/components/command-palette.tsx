import { useEffect } from "react";
import { Command } from "cmdk";
import {
  FileText,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Moon,
  Receipt,
  Scale,
  Search,
  Settings,
  Sun,
  UserCog,
} from "lucide-react";
import type { DemoRole, DemoState } from "@/lib/billing/demo-store";
import type { LegalTab } from "@/components/legal-center";

export type AppView =
  | "dashboard"
  | "invoices"
  | "payments"
  | "students"
  | "fees"
  | "staff"
  | "settings";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: DemoRole;
  state: DemoState;
  isDark: boolean;
  onNavigate: (view: AppView) => void;
  onToggleTheme: () => void;
  onOpenLegal: (tab?: LegalTab) => void;
  onSelectInvoice: (invoiceId: string) => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  role,
  state,
  isDark,
  onNavigate,
  onToggleTheme,
  onOpenLegal,
  onSelectInvoice,
}: CommandPaletteProps) {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      }
      if (e.key === "Escape" && open) {
        onOpenChange(false);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open, onOpenChange]);

  if (!open) return null;

  const run = (fn: () => void) => {
    fn();
    onOpenChange(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 backdrop-blur-[2px] pt-[12vh] px-4"
      onClick={() => onOpenChange(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-xl border border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Command className="flex flex-col">
          <div className="flex items-center border-b border-border px-3.5">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground mr-2.5" />
            <Command.Input
              autoFocus
              placeholder="Jump to a page, invoice, or action..."
              className="flex h-11 w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            <kbd className="hidden sm:inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-2 space-y-2">
            <Command.Empty className="py-8 text-center text-xs text-muted-foreground">
              No matching commands found.
            </Command.Empty>

            <Command.Group
              heading="Navigation"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground"
            >
              <CommandItem icon={LayoutDashboard} onSelect={() => run(() => onNavigate("dashboard"))}>
                Dashboard
              </CommandItem>
              <CommandItem icon={FileText} onSelect={() => run(() => onNavigate("invoices"))}>
                Invoices
              </CommandItem>
              <CommandItem icon={Receipt} onSelect={() => run(() => onNavigate("payments"))}>
                Payments & Receipts
              </CommandItem>
              {(role === "Admin" || role === "Cashier") && (
                <CommandItem icon={GraduationCap} onSelect={() => run(() => onNavigate("students"))}>
                  Students
                </CommandItem>
              )}
              {role === "Admin" && (
                <>
                  <CommandItem icon={Layers} onSelect={() => run(() => onNavigate("fees"))}>
                    Fee structures
                  </CommandItem>
                  <CommandItem icon={UserCog} onSelect={() => run(() => onNavigate("staff"))}>
                    Staff users
                  </CommandItem>
                  <CommandItem icon={Settings} onSelect={() => run(() => onNavigate("settings"))}>
                    Settings
                  </CommandItem>
                </>
              )}
            </Command.Group>

            {role !== "Student" && (
              <Command.Group
                heading="Recent Invoices"
                className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground"
              >
                {state.invoices.slice(0, 5).map((inv) => {
                  const student = state.students.find((s) => s.id === inv.studentId);
                  return (
                    <CommandItem
                      key={inv.id}
                      icon={FileText}
                      onSelect={() =>
                        run(() => {
                          onNavigate("invoices");
                          onSelectInvoice(inv.id);
                        })
                      }
                    >
                      <span className="font-mono text-xs mr-1.5">{inv.id}</span>
                      <span className="text-muted-foreground truncate">
                        {student?.name ?? inv.studentId}
                      </span>
                    </CommandItem>
                  );
                })}
              </Command.Group>
            )}

            <Command.Group
              heading="Preferences & Compliance"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted-foreground"
            >
              <CommandItem icon={isDark ? Sun : Moon} onSelect={() => run(onToggleTheme)}>
                Switch to {isDark ? "light" : "dark"} mode
              </CommandItem>
              <CommandItem icon={Scale} onSelect={() => run(() => onOpenLegal("accessibility"))}>
                Legal, Privacy & Accessibility Center
              </CommandItem>
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}

function CommandItem({
  icon: Icon,
  children,
  onSelect,
}: {
  icon: typeof LayoutDashboard;
  children: React.ReactNode;
  onSelect: () => void;
}) {
  return (
    <Command.Item
      onSelect={onSelect}
      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-foreground transition-colors data-[selected=true]:bg-muted"
    >
      <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
      <span className="flex items-center truncate">{children}</span>
    </Command.Item>
  );
}
