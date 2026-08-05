import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as SplashScreen from 'expo-splash-screen';

import { OnboardingProvider, useOnboarding } from '../lib/onboarding';

// Evita que la splash se oculte antes de que los fonts custom estén listos.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  return (
    <OnboardingProvider>
      <RootNavigator />
    </OnboardingProvider>
  );
}

function RootNavigator() {
  // Pre-carga el font de MaterialCommunityIcons. Sin esto, los markers del mapa
  // capturan su bitmap antes de que el font cargue → quedan como círculos vacíos.
  const [fontsLoaded] = useFonts({
    ...MaterialCommunityIcons.font,
  });
  const { onboarded } = useOnboarding();

  const ready = fontsLoaded && onboarded !== null;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <Stack>
      {/* Primera apertura: solo existe la bienvenida. Al completarla, el
          guard se invierte y expo-router redirige solo al mapa (ancla). */}
      <Stack.Protected guard={!onboarded}>
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={onboarded === true}>
        <Stack.Screen name="(drawer)" options={{ headerShown: false }} />
        <Stack.Screen
          name="report/new"
          options={{ presentation: 'modal', title: 'Nuevo reporte' }}
        />
        <Stack.Screen
          name="report/[id]"
          options={{
            presentation: 'formSheet',
            sheetAllowedDetents: [0.5, 1.0],
            sheetGrabberVisible: true,
            sheetCornerRadius: 24,
            sheetExpandsWhenScrolledToEdge: true,
            headerShown: false,
          }}
        />
      </Stack.Protected>
    </Stack>
  );
}
