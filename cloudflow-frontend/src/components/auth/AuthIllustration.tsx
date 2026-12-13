import { GitBranch, LockKeyhole, ShieldAlert, Timer } from "lucide-react";

const PLATFORM_HIGHLIGHTS = [
  {
    icon: LockKeyhole,
    title: "Multi-Tenant Isolation",
    description:
      "Organization-scoped RBAC, encrypted sessions, and immutable audit trails.",
  },
  {
    icon: GitBranch,
    title: "Dynamic Approval Workflows",
    description:
      "Configurable state transitions with role guards and approval checkpoints.",
  },
  {
    icon: Timer,
    title: "Automated SLA Enforcement",
    description:
      "Real-time SEV-1 to SEV-4 response clocks and scheduled breach escalation.",
  },
];

export function AuthIllustration() {
  return (
    <aside
      aria-label="CloudFlow platform overview"
      className="hidden lg:flex lg:w-[44%] xl:w-[42%] flex-col justify-between border-r border-surface-border bg-surface-card p-10"
    >
      <div>
        <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
          Enterprise Workflow &amp; Incident Operations
        </div>

        <h2 className="mt-6 text-2xl font-semibold tracking-tight text-ink-primary">
          Unified operational governance for cloud-native engineering teams.
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
          Manage projects, enforce change approvals, triage production incidents,
          and monitor SLA compliance from one multi-tenant workspace.
        </p>

        <div className="mt-8 space-y-5">
          {PLATFORM_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-surface-border bg-surface-subtle text-brand-600">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-ink-primary">
                    {item.title}
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-surface-border bg-surface-canvas p-5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono font-semibold text-brand-600">
            SLA-MONITOR · ACTIVE
          </span>
          <span className="rounded-full bg-status-success-bg px-2 py-0.5 font-medium text-status-success-text">
            98.4% Compliant
          </span>
        </div>
        <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
          Refresh tokens are designed for HttpOnly, Secure, SameSite cookie
          transport and never persisted to browser storage.
        </p>
      </div>
    </aside>
  );
}
