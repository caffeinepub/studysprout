import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

export default function LoginPage() {
  const { login, clear, loginStatus, identity, isInitializing } =
    useInternetIdentity();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const isAuthenticated = !!identity;
  const isLoggingIn = loginStatus === "logging-in";

  useEffect(() => {
    if (isAuthenticated) {
      void navigate({ to: "/dashboard" });
    }
  }, [isAuthenticated, navigate]);

  const handleLogin = async () => {
    try {
      await login();
    } catch (error: unknown) {
      const err = error as Error;
      if (err.message === "User is already authenticated") {
        await clear();
        queryClient.clear();
        setTimeout(() => login(), 300);
      }
    }
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-8">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            StudySprout
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            UPSC handwritten answer evaluator. Get instant AI-powered feedback
            on your answers with rubric-based scoring.
          </p>
        </div>

        {/* Divider */}
        <div className="border-t border-border" />

        {/* Login section */}
        <div className="space-y-4">
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">Sign in</p>
            <p className="text-xs text-muted-foreground">
              New accounts receive 10 free evaluation credits.
            </p>
          </div>

          <Button
            onClick={handleLogin}
            disabled={isLoggingIn}
            className="w-full text-sm font-medium"
          >
            {isLoggingIn ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              "Sign in with Internet Identity"
            )}
          </Button>
        </div>

        {/* Feature list */}
        <div className="border-t border-border pt-6 space-y-2">
          {[
            "Upload handwritten answer images",
            "AI-powered UPSC rubric evaluation",
            "Model answers with current affairs",
            "Cosine similarity scoring",
          ].map((item) => (
            <div
              key={item}
              className="flex items-start gap-2 text-xs text-muted-foreground"
            >
              <span className="mt-0.5 text-foreground font-medium">·</span>
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
