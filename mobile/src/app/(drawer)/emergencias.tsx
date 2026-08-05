import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface EmergencyEntry {
  id: string;
  name: string;
  number: string;
  description: string;
  icon: IconName;
  color: string;
}

// Servicios de emergencia en Guatemala. Botones grandes y confirm modal antes
// de marcar — clave en situaciones donde el usuario está bajo estrés.
const ENTRIES: EmergencyEntry[] = [
  {
    id: 'pnc',
    name: 'PNC',
    number: '110',
    description: 'Policía Nacional Civil',
    icon: 'shield',
    color: '#1D4ED8',
  },
  {
    id: 'bomberos-voluntarios',
    name: 'Bomberos Voluntarios',
    number: '122',
    description: 'Emergencias médicas y rescate',
    icon: 'fire-truck',
    color: '#DC2626',
  },
  {
    id: 'bomberos-municipales',
    name: 'Bomberos Municipales',
    number: '123',
    description: 'Emergencias y siniestros',
    icon: 'fire-truck',
    color: '#EA580C',
  },
  {
    id: 'cruz-roja',
    name: 'Cruz Roja',
    number: '125',
    description: 'Asistencia médica',
    icon: 'medical-bag',
    color: '#B91C1C',
  },
  {
    id: 'asistur',
    name: 'Asistencia Turística',
    number: '1500',
    description: 'PROATUR — apoyo a turistas',
    icon: 'compass',
    color: '#059669',
  },
];

function callNumber(entry: EmergencyEntry) {
  Alert.alert(
    `Llamar a ${entry.name}`,
    `Vas a marcar al ${entry.number}. ¿Continuar?`,
    [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Llamar',
        style: 'destructive',
        onPress: () => {
          Linking.openURL(`tel:${entry.number}`).catch((e) => {
            Alert.alert(
              'No se pudo llamar',
              'Tu dispositivo no permite marcar desde la app. Marcalo manualmente.'
            );
            console.warn('[emergencias] Linking falló:', e);
          });
        },
      },
    ]
  );
}

export default function EmergenciasScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  function openDrawer() {
    navigation.dispatch(DrawerActions.openDrawer());
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          onPress={openDrawer}
          hitSlop={8}
          accessibilityLabel="Abrir menú"
        >
          <MaterialCommunityIcons name="menu" size={24} color="#374151" />
        </Pressable>
        <Text style={styles.headerTitle}>Emergencias</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.intro}>
        <Text style={styles.introText}>
          Tocá un servicio para marcar. En una emergencia real, llamá primero —
          luego podés reportar el incidente en el mapa.
        </Text>
      </View>

      <View style={styles.list}>
        {ENTRIES.map((entry) => (
          <Pressable
            key={entry.id}
            style={({ pressed }) => [
              styles.card,
              pressed && styles.cardPressed,
            ]}
            onPress={() => callNumber(entry)}
            accessibilityLabel={`Llamar a ${entry.name}, ${entry.number}`}
          >
            <View style={[styles.iconWrap, { backgroundColor: entry.color }]}>
              <MaterialCommunityIcons
                name={entry.icon}
                size={26}
                color="#fff"
              />
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.cardName}>{entry.name}</Text>
              <Text style={styles.cardDesc}>{entry.description}</Text>
            </View>
            <View style={styles.numberWrap}>
              <Text style={[styles.number, { color: entry.color }]}>
                {entry.number}
              </Text>
              <MaterialCommunityIcons
                name="phone"
                size={18}
                color={entry.color}
              />
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: { fontSize: 17, fontWeight: '600', color: '#111827' },
  intro: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  introText: { fontSize: 14, color: '#6B7280', lineHeight: 20 },
  list: { paddingHorizontal: 20, paddingTop: 8, gap: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
    minHeight: 80,
  },
  cardPressed: { backgroundColor: '#F9FAFB' },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { flex: 1, gap: 2 },
  cardName: { fontSize: 16, fontWeight: '700', color: '#111827' },
  cardDesc: { fontSize: 13, color: '#6B7280' },
  numberWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  number: { fontSize: 18, fontWeight: '700' },
});
