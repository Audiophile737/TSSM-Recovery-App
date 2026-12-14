import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
} from "react";
import type { CheckinFeeling, CheckinPrompt } from "@/data/checkinPrompts";
import type { DemoPersonaId } from "@/contexts/DemoPersonaContext";

export type CheckinCompanionHandoff = {
  personaId: DemoPersonaId;
  conversationId: string;
  kept: boolean;
  feeling: CheckinFeeling;
  prompt: CheckinPrompt;
  reflection: string;
};

type CompanionHandoffValue = {
  publish: (handoff: CheckinCompanionHandoff) => void;
  take: (personaId: DemoPersonaId) => CheckinCompanionHandoff | null;
};

const CompanionHandoffContext = createContext<CompanionHandoffValue | null>(
  null,
);

export function CompanionHandoffProvider({
  children,
}: React.PropsWithChildren) {
  const pending = useRef<CheckinCompanionHandoff | null>(null);
  const publish = useCallback((handoff: CheckinCompanionHandoff) => {
    pending.current = handoff;
  }, []);
  const take = useCallback((personaId: DemoPersonaId) => {
    if (pending.current?.personaId !== personaId) return null;
    const handoff = pending.current;
    pending.current = null;
    return handoff;
  }, []);

  return (
    <CompanionHandoffContext.Provider value={{ publish, take }}>
      {children}
    </CompanionHandoffContext.Provider>
  );
}

export function useCompanionHandoff() {
  const value = useContext(CompanionHandoffContext);
  if (!value) {
    throw new Error(
      "useCompanionHandoff must be used inside CompanionHandoffProvider",
    );
  }
  return value;
}
