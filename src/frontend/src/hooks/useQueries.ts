import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { EvaluationRecord, UserProfile } from "../backend.d";
import { useActor } from "./useActor";

// ── User Profile ──────────────────────────────────────────────────────────────

export function useGetCallerUserProfile() {
  const { actor, isFetching: actorFetching } = useActor();

  const query = useQuery<UserProfile | null>({
    queryKey: ["currentUserProfile"],
    queryFn: async () => {
      if (!actor) throw new Error("Actor not available");
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !actorFetching,
    retry: false,
  });

  return {
    ...query,
    isLoading: actorFetching || query.isLoading,
    isFetched: !!actor && query.isFetched,
  };
}

export function useSaveCallerUserProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (profile: UserProfile) => {
      if (!actor) throw new Error("Actor not available");
      await actor.saveCallerUserProfile(profile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
    },
  });
}

// ── Credits ───────────────────────────────────────────────────────────────────

export function useGetCredits() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<bigint>({
    queryKey: ["credits"],
    queryFn: async () => {
      if (!actor) return 0n;
      return actor.getCredits();
    },
    enabled: !!actor && !actorFetching,
  });
}

export function useAddCredits() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      amount,
      paymentRef,
    }: {
      amount: bigint;
      paymentRef: string;
    }) => {
      if (!actor) throw new Error("Actor not available");
      await actor.addCredits(amount, paymentRef);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["credits"] });
      queryClient.invalidateQueries({ queryKey: ["payments"] });
    },
  });
}

// ── Evaluation ────────────────────────────────────────────────────────────────

export function useGetHistory() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<EvaluationRecord[]>({
    queryKey: ["evaluationHistory"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getHistory();
    },
    enabled: !!actor && !actorFetching,
  });
}

export function useSubmitEvaluation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      imageId,
      question,
      maxMarks,
    }: {
      imageId: string;
      question: string;
      maxMarks: bigint;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.submitEvaluation(imageId, question, maxMarks);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["evaluationHistory"] });
      queryClient.invalidateQueries({ queryKey: ["credits"] });
    },
  });
}

// ── Payments ──────────────────────────────────────────────────────────────────

export function useGetPayments() {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery({
    queryKey: ["payments"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getPayments();
    },
    enabled: !!actor && !actorFetching,
  });
}

export function useCreateCheckoutSession() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async ({
      successUrl,
      cancelUrl,
    }: {
      successUrl: string;
      cancelUrl: string;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.createCheckoutSession(
        [
          {
            productName: "50 Credits",
            productDescription: "50 evaluation credits for StudySprout",
            currency: "inr",
            quantity: 1n,
            priceInCents: 9900n,
          },
        ],
        successUrl,
        cancelUrl,
      );
    },
  });
}

export function useGetStripeSessionStatus(sessionId: string | null) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery({
    queryKey: ["stripeSession", sessionId],
    queryFn: async () => {
      if (!actor || !sessionId) throw new Error("Not ready");
      return actor.getStripeSessionStatus(sessionId);
    },
    enabled: !!actor && !actorFetching && !!sessionId,
    retry: false,
  });
}
