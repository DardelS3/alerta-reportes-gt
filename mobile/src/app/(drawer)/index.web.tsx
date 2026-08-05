import { StyleSheet, Text, View } from 'react-native';

// Stub para la build de web. react-native-maps solo funciona en iOS/Android,
// así que en el navegador mostramos un mensaje. Metro elige este archivo
// automáticamente cuando bundlea para web; en mobile usa index.tsx.
export default function MapScreenWeb() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>📱 Solo para dispositivos móviles</Text>
      <Text style={styles.body}>
        Reportar Robos GT está disponible para iOS y Android.
      </Text>
      <Text style={styles.body}>Abrí esta URL desde Expo Go en tu teléfono.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#0F172A',
    gap: 12,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '600',
    textAlign: 'center',
  },
  body: {
    color: '#CBD5F5',
    fontSize: 15,
    textAlign: 'center',
  },
});
