import type { ReactNode } from "react";

import { AuthHeader } from "@/components/auth/AuthHeader";
import { AuthIllustration } from "@/components/auth/AuthIllustration";
import { Card } from "@/components/common";

export interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen bg-surface-canvas text-ink-primary">
      <AuthIllustration />

      <div className="flex min-w-0 flex-1 flex-col">
        <AuthHeader />

        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
          <div className="w-full max-w-md space-y-6">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-ink-primary">
                {title}
              </h1>
              <p className="mt-1.5 text-sm text-ink-secondary">{subtitle}</p>
            </div>

            <Card className="p-6 shadow-cf-sm sm:p-7">{children}</Card>

            {footer && (
              <div className="text-center text-sm text-ink-secondary">
                {footer}
              </div>
            )}
          </div>
        </main>

        <footer className="px-4 py-4 text-center text-xs text-ink-muted sm:px-8">
          CloudFlow Platform · Multi-Tenant Workflow &amp; Incident Management
        </footer>
      </div>
    </div>
  );
}
