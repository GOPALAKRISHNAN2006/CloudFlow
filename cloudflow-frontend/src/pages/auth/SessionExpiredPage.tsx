import { Clock, LogIn } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import { AuthBanner, AuthLayout } from "@/components/auth";
import { Button } from "@/components/common";
import { useAuth } from "@/hooks/useAuth";

export function SessionExpiredPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { clearSessionExpired } = useAuth();

  const handleSignInAgain = () => {
    clearSessionExpired();
    navigate("/login", {
      replace: true,
      state: location.state,
    });
  };

  return (
    <AuthLayout
      title="Session expired"
      subtitle="For your security, your CloudFlow authentication session has ended."
    >
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-warning-bg text-status-warning-text">
          <Clock className="h-6 w-6" aria-hidden="true" />
        </div>

        <AuthBanner
          variant="info"
          title="Re-authentication required"
          message="Your access token expired and could not be refreshed automatically. Sign in again to resume where you left off."
        />

        <Button
          type="button"
          variant="primary"
          size="lg"
          fullWidth
          leftIcon={<LogIn className="h-4 w-4" />}
          onClick={handleSignInAgain}
        >
          Sign In Again
        </Button>
      </div>
    </AuthLayout>
  );
}
