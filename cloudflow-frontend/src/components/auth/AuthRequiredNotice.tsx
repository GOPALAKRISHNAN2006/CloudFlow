import { LockKeyhole } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button, Card } from "@/components/common";

export interface AuthRequiredNoticeProps {
  title?: string;
  description?: string;
  redirectFrom?: string;
}

export function AuthRequiredNotice({
  title = "Authentication required",
  description = "Sign in with your CloudFlow work account to access this resource.",
  redirectFrom,
}: AuthRequiredNoticeProps) {
  const navigate = useNavigate();

  return (
    <Card className="mx-auto max-w-md p-6 text-center shadow-cf-sm">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
        <LockKeyhole className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-semibold text-ink-primary">{title}</h2>
      <p className="mt-1.5 text-sm text-ink-secondary">{description}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        <Button
          variant="primary"
          onClick={() =>
            navigate("/login", {
              state: redirectFrom ? { from: { pathname: redirectFrom } } : undefined,
            })
          }
        >
          Sign In
        </Button>
        <Button variant="outline" onClick={() => navigate("/register")}>
          Create Organization
        </Button>
      </div>
    </Card>
  );
}
