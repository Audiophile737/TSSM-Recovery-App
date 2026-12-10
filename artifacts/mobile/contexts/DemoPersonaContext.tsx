import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { View, StyleSheet } from "react-native";
import { AppText } from "@/components/AppText";
import { useColors } from "@/hooks/useColors";

export const DEMO_PERSONA_STORAGE_KEY = "tssm.demoPersona";

export const demoPersonas = [
  { id: "alex", displayName: "Alex" },
  { id: "sam", displayName: "Sam" },
  { id: "jordan", displayName: "Jordan" },
] as const;

export type DemoPersonaId = (typeof demoPersonas)[number]["id"];

type DemoPersonaContextValue = {
  personaId: DemoPersonaId;
  displayName: string;
  personas: typeof demoPersonas;
  selectPersona: (personaId: DemoPersonaId) => Promise<void>;
  selectionError: string | null;
};

const DemoPersonaContext = createContext<DemoPersonaContextValue | null>(null);

function isDemoPersonaId(value: string | null): value is DemoPersonaId {
  return demoPersonas.some((persona) => persona.id === value);
}

export function DemoPersonaProvider({
  children,
}: React.PropsWithChildren) {
  const colors = useColors();
  const queryClient = useQueryClient();
  const [personaId, setPersonaId] = useState<DemoPersonaId>("alex");
  const [ready, setReady] = useState(false);
  const [selectionError, setSelectionError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(DEMO_PERSONA_STORAGE_KEY)
      .then(async (stored) => {
        const selected = isDemoPersonaId(stored) ? stored : "alex";
        if (!isDemoPersonaId(stored)) {
          await AsyncStorage.setItem(DEMO_PERSONA_STORAGE_KEY, selected);
        }
        if (active) {
          setPersonaId(selected);
          setReady(true);
        }
      })
      .catch(() => {
        if (active) setSelectionError("Couldn't load the saved demo persona.");
      });
    return () => {
      active = false;
    };
  }, []);

  const selectPersona = useCallback(
    async (nextPersonaId: DemoPersonaId) => {
      setSelectionError(null);
      try {
        await queryClient.cancelQueries();
        queryClient.clear();
        await AsyncStorage.setItem(DEMO_PERSONA_STORAGE_KEY, nextPersonaId);
        setPersonaId(nextPersonaId);
      } catch {
        setSelectionError("Couldn't save that demo persona. Please try again.");
      }
    },
    [queryClient],
  );

  const selectedPersona = demoPersonas.find((persona) => persona.id === personaId)!;
  const value = useMemo(
    () => ({
      personaId,
      displayName: selectedPersona.displayName,
      personas: demoPersonas,
      selectPersona,
      selectionError,
    }),
    [personaId, selectedPersona.displayName, selectPersona, selectionError],
  );

  if (selectionError && !ready) {
    return (
      <View style={[styles.error, { backgroundColor: colors.background }]}>
        <AppText style={[styles.errorText, { color: colors.foreground }]}>
          {selectionError} Restart the app and try again.
        </AppText>
      </View>
    );
  }
  if (!ready) return null;

  return (
    <DemoPersonaContext.Provider value={value}>
      {children}
    </DemoPersonaContext.Provider>
  );
}

export function useDemoPersona(): DemoPersonaContextValue {
  const value = useContext(DemoPersonaContext);
  if (!value) {
    throw new Error("useDemoPersona must be used inside DemoPersonaProvider");
  }
  return value;
}

const styles = StyleSheet.create({
  error: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  errorText: {
    fontSize: 17,
    lineHeight: 24,
    textAlign: "center",
  },
});
