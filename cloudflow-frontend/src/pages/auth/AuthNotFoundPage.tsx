import { ShieldQuestion } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { AuthLayout } from "@/components/auth";
import { EmptyState } from "@/components/common";

export function AuthNotFoundPage() {
  const navigate = useNavigate();

  return (
    <AuthLayout
      title="Authentication page not found"
      subtitle="The requested authentication link does not exist."
    >
      <EmptyState
        icon={<ShieldQuestion className="h-6 w-6" />}
        title="Unknown authentication route"
        description="Use the button below to return to the CloudFlow sign-in screen."
        actionLabel="Go to Sign In"
        onAction={() => navigate("/login")}
        className="border-none px-2 py-6"
      />
    </AuthLayout>
  );
}
