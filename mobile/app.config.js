// app.config.js en vez de app.json: los valores que cambian por entorno
// (API real, API key, Google Maps) se leen de process.env (cargado desde
// .env por el propio Expo CLI) en vez de vivir hardcodeados y versionados.
// Sin un .env presente, caen a los valores de dev de siempre — `expo start`
// sigue funcionando igual que antes sin configuración adicional.
// Ver .env.example para las variables disponibles.
module.exports = {
  expo: {
    name: 'Reportar Robos GT',
    slug: 'reportar-robos-gt',
    version: '0.1.0',
    orientation: 'portrait',
    icon: './assets/images/icon.png',
    scheme: 'reportarrobos',
    userInterfaceStyle: 'automatic',
    ios: {
      icon: './assets/expo.icon',
      bundleIdentifier: 'gt.reportarrobos.app',
      supportsTablet: true,
      config: {
        googleMapsApiKey:
          process.env.IOS_GOOGLE_MAPS_API_KEY ??
          'REPLACE_WITH_IOS_GOOGLE_MAPS_API_KEY',
      },
      infoPlist: {
        NSLocationWhenInUseUsageDescription:
          'Necesitamos tu ubicación para mostrar reportes cercanos y geolocalizar los que tú reportes.',
        ITSAppUsesNonExemptEncryption: false,
      },
    },
    android: {
      package: 'gt.reportarrobos.app',
      adaptiveIcon: {
        backgroundColor: '#E6F4FE',
        foregroundImage: './assets/images/android-icon-foreground.png',
        backgroundImage: './assets/images/android-icon-background.png',
        monochromeImage: './assets/images/android-icon-monochrome.png',
      },
      predictiveBackGestureEnabled: false,
      permissions: ['ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'VIBRATE'],
      config: {
        googleMaps: {
          apiKey:
            process.env.ANDROID_GOOGLE_MAPS_API_KEY ??
            'REPLACE_WITH_ANDROID_GOOGLE_MAPS_API_KEY',
        },
      },
    },
    web: {
      output: 'static',
      favicon: './assets/images/favicon.png',
    },
    plugins: [
      'expo-router',
      [
        'expo-splash-screen',
        {
          backgroundColor: '#208AEF',
          android: {
            image: './assets/images/splash-icon.png',
            imageWidth: 76,
          },
        },
      ],
      'expo-secure-store',
      [
        'expo-location',
        {
          locationAlwaysAndWhenInUsePermission:
            'Necesitamos tu ubicación para mostrar reportes cercanos.',
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
    },
    extra: {
      apiUrl: process.env.API_URL ?? 'http://localhost:3000',
      apiKey: process.env.API_KEY ?? 'dev-api-key-local',
    },
  },
};
