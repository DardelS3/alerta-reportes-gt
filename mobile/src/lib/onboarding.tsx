import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const ONBOARDED_KEY = 'onboarded_v1';
const TOUR_KEY = 'map_tour_v1';

// SecureStore no existe en web; ahí el stub de "solo móvil" hace de pantalla
// única, así que tratamos al usuario web como ya onboardeado y con tour visto.
async function readFlag(key: string): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  try {
    return (await SecureStore.getItemAsync(key)) === 'true';
  } catch {
    return false;
  }
}

async function persistFlag(key: string): Promise<void> {
  if (Platform.OS === 'web') return;
  await SecureStore.setItemAsync(key, 'true');
}

type OnboardingState = {
  // null = aún leyendo de storage (mantener la splash visible).
  onboarded: boolean | null;
  // Recorrido guiado sobre el mapa. Flag aparte del onboarding para que
  // usuarios que ya pasaron la bienvenida también lo vean una vez.
  tourSeen: boolean | null;
  completeOnboarding: () => Promise<void>;
  completeTour: () => Promise<void>;
};

const OnboardingContext = createContext<OnboardingState>({
  onboarded: null,
  tourSeen: null,
  completeOnboarding: async () => {},
  completeTour: async () => {},
});

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [onboarded, setOnboarded] = useState<boolean | null>(null);
  const [tourSeen, setTourSeen] = useState<boolean | null>(null);

  useEffect(() => {
    readFlag(ONBOARDED_KEY).then(setOnboarded);
    readFlag(TOUR_KEY).then(setTourSeen);
  }, []);

  async function completeOnboarding() {
    await persistFlag(ONBOARDED_KEY);
    setOnboarded(true);
  }

  async function completeTour() {
    await persistFlag(TOUR_KEY);
    setTourSeen(true);
  }

  return (
    <OnboardingContext.Provider
      value={{ onboarded, tourSeen, completeOnboarding, completeTour }}
    >
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding(): OnboardingState {
  return useContext(OnboardingContext);
}
