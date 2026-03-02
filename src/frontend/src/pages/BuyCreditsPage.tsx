import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Link, useSearch } from "@tanstack/react-router";
import { CheckCircle2, CreditCard, Loader2, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  useAddCredits,
  useCreateCheckoutSession,
  useGetCredits,
  useGetStripeSessionStatus,
} from "../hooks/useQueries";

const CREDITS_AMOUNT = 50n;
const PRICE_DISPLAY = "₹99";

function SuccessHandler({
  sessionId,
  onDone,
}: {
  sessionId: string;
  onDone: (credits: number) => void;
}) {
  const { data: status, isLoading } = useGetStripeSessionStatus(sessionId);
  const { mutate: addCredits, isPending: addingCredits } = useAddCredits();
  const [processed, setProcessed] = useState(false);

  useEffect(() => {
    if (!status || processed) return;

    if (status.__kind__ === "completed") {
      setProcessed(true);
      addCredits(
        { amount: CREDITS_AMOUNT, paymentRef: sessionId },
        {
          onSuccess: () => {
            onDone(Number(CREDITS_AMOUNT));
            toast.success("50 credits added to your account!");
          },
          onError: () => {
            toast.error("Failed to add credits. Please contact support.");
          },
        },
      );
    }
  }, [status, processed, addCredits, sessionId, onDone]);

  if (isLoading || addingCredits) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Verifying payment...</span>
      </div>
    );
  }

  if (status?.__kind__ === "failed") {
    const failedStatus = status as {
      __kind__: "failed";
      failed: { error: string };
    };
    return (
      <div className="flex items-start gap-3 p-4 border border-destructive/30 bg-destructive/5 rounded">
        <XCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-foreground">Payment failed</p>
          <p className="text-sm text-muted-foreground mt-0.5">
            {failedStatus.failed.error}
          </p>
        </div>
      </div>
    );
  }

  return null;
}

export default function BuyCreditsPage() {
  // Read search params from the URL manually since TanStack Router requires registered routes
  const urlParams = new URLSearchParams(window.location.search);
  const isSuccess = urlParams.get("success") === "true";
  const isCancelled = urlParams.get("cancelled") === "true";
  const sessionId = urlParams.get("session_id");

  const { data: credits } = useGetCredits();
  const { mutate: createSession, isPending: creatingSession } =
    useCreateCheckoutSession();

  const [creditsAdded, setCreditsAdded] = useState(0);

  const handleBuy = () => {
    const origin = window.location.origin;
    const successUrl = `${origin}/buy-credits?success=true&session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${origin}/buy-credits?cancelled=true`;

    createSession(
      { successUrl, cancelUrl },
      {
        onSuccess: (url) => {
          window.location.href = url;
        },
        onError: () => {
          toast.error("Failed to start checkout. Please try again.");
        },
      },
    );
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold text-foreground tracking-tight">
          Buy Credits
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Credits are used for evaluations. Each evaluation costs 10 credits.
        </p>
      </div>

      {/* Current credits */}
      <div className="flex items-center gap-3 px-4 py-3 border border-border rounded bg-card">
        <span className="text-sm text-muted-foreground">Your balance:</span>
        <span className="text-sm font-semibold text-foreground">
          {credits?.toString() ?? "—"} credits
        </span>
      </div>

      {/* Success message */}
      {isSuccess && sessionId && (
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 border border-success/30 bg-success/5 rounded">
            <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-foreground">
                Payment successful
              </p>
              {creditsAdded > 0 ? (
                <p className="text-sm text-muted-foreground mt-0.5">
                  {creditsAdded} credits have been added to your account.
                </p>
              ) : (
                <p className="text-sm text-muted-foreground mt-0.5">
                  Processing your credits...
                </p>
              )}
            </div>
          </div>

          {creditsAdded === 0 && (
            <SuccessHandler sessionId={sessionId} onDone={setCreditsAdded} />
          )}

          <div className="flex gap-3">
            <Button asChild size="sm" className="text-sm">
              <Link to="/evaluate">Go to Evaluate</Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="text-sm">
              <Link to="/dashboard">Dashboard</Link>
            </Button>
          </div>
        </div>
      )}

      {/* Cancelled message */}
      {isCancelled && (
        <div className="flex items-start gap-3 p-4 border border-border rounded bg-muted/30">
          <XCircle className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-foreground">
              Payment cancelled
            </p>
            <p className="text-sm text-muted-foreground mt-0.5">
              No charges were made. You can try again below.
            </p>
          </div>
        </div>
      )}

      {/* Credit package */}
      {!isSuccess && (
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-foreground">
            Available Packages
          </h2>

          <div className="border border-border rounded p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  50 Credits
                </p>
                <p className="text-xs text-muted-foreground">
                  Evaluate up to 5 answers (10 credits each)
                </p>
              </div>
              <p className="text-xl font-bold text-foreground shrink-0">
                {PRICE_DISPLAY}
              </p>
            </div>

            <Separator />

            <ul className="space-y-1.5">
              {[
                "Full rubric-based evaluation",
                "AI-generated model answer",
                "Cosine similarity scoring",
                "Alignment classification",
              ].map((feature) => (
                <li
                  key={feature}
                  className="flex items-center gap-2 text-xs text-muted-foreground"
                >
                  <span className="text-foreground font-medium">·</span>
                  {feature}
                </li>
              ))}
            </ul>

            <Button
              onClick={handleBuy}
              disabled={creatingSession}
              className="w-full text-sm font-medium"
            >
              {creatingSession ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Redirecting to checkout...
                </>
              ) : (
                <>
                  <CreditCard className="mr-2 h-4 w-4" />
                  Buy 50 Credits for {PRICE_DISPLAY}
                </>
              )}
            </Button>

            <p className="text-xs text-center text-muted-foreground">
              Secure payment via Stripe · Instant credit delivery
            </p>
          </div>
        </div>
      )}

      {/* FAQ */}
      {!isSuccess && (
        <div className="space-y-3 pt-2 border-t border-border">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            FAQ
          </h3>
          {[
            {
              q: "How many evaluations do I get?",
              a: "Each evaluation costs 10 credits. 50 credits = 5 evaluations.",
            },
            {
              q: "Do unused credits expire?",
              a: "No. Credits stay in your account indefinitely.",
            },
            {
              q: "What payment methods are accepted?",
              a: "Cards, UPI, and net banking via Stripe.",
            },
          ].map((item) => (
            <div key={item.q} className="space-y-0.5">
              <p className="text-xs font-medium text-foreground">{item.q}</p>
              <p className="text-xs text-muted-foreground">{item.a}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
