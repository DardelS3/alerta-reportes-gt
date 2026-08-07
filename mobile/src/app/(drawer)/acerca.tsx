import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface Step {
  icon: IconName;
  title: string;
  body: string;
}

const STEPS: Step[] = [
  {
    icon: 'map-marker-plus',
    title: 'Reportá lo que ves',
    body: 'Marcás el tipo de incidente y tu ubicación. No pedimos nombre, teléfono ni cuenta — solo un identificador anónimo del dispositivo.',
  },
  {
    icon: 'account-group',
    title: 'La comunidad valida',
    body: 'Otros usuarios cercanos confirman o descartan el reporte. Si suficientes vecinos lo marcan como falso, se retira solo.',
  },
  {
    icon: 'map-marker-radius',
    title: 'Aparece en el mapa en vivo',
    body: 'Los reportes validados se ven al instante en el mapa, con un radio de alcance según el tipo de delito.',
  },
  {
    icon: 'clock-outline',
    title: 'Expira automáticamente',
    body: 'Cada reporte tiene un tiempo de vida limitado (horas, no días) para que el mapa refleje el riesgo actual, no el histórico.',
  },
];

const PRINCIPLES: Step[] = [
  {
    icon: 'incognito',
    title: 'Anónimo por diseño',
    body: 'No hay registro de usuarios. Nadie —ni nosotros— puede saber quién envió un reporte.',
  },
  {
    icon: 'shield-check-outline',
    title: 'Dato efímero',
    body: 'La información en vivo se borra sola. Solo queda un histórico anonimizado, sin datos que identifiquen al dispositivo.',
  },
  {
    icon: 'hand-heart-outline',
    title: 'Complemento, no reemplazo',
    body: 'ReportaGT no sustituye a la PNC ni a los servicios de emergencia. En una emergencia real, llamá primero.',
  },
];

export default function AcercaScreen() {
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
        <Text style={styles.headerTitle}>Acerca de</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={styles.logoCircle}>
            <MaterialCommunityIcons name="shield-alert" size={36} color="#fff" />
          </View>
          <Text style={styles.appName}>Reportar Robos GT</Text>
          <Text style={styles.tagline}>
            El mapa en vivo de la inseguridad en Guatemala, hecho entre todos.
          </Text>
        </View>

        <Section title="¿Por qué existe?">
          <Text style={styles.paragraph}>
            En Guatemala no existe una app local que centralice, en tiempo
            real, lo que la gente ve y vive en su colonia o ruta diaria. Las
            redes de vecinos comparten esta información por WhatsApp o
            Facebook, pero se pierde rápido y no llega a quien más la
            necesita en el momento.
          </Text>
          <Text style={styles.paragraph}>
            ReportaGT nace para llenar ese vacío: un lugar único, anónimo y
            gratuito donde cualquier persona puede avisar y enterarse de lo
            que está pasando cerca, sin exponerse.
          </Text>
        </Section>

        <Section title="¿Cuál es la meta?">
          <Text style={styles.paragraph}>
            Ayudarte a tomar mejores decisiones sobre tu seguridad —evitar
            una calle, salir antes, avisarle a alguien— con información
            reciente y verificada por la propia comunidad. A largo plazo,
            construir un mapa colectivo de la inseguridad que sirva como
            referencia real, hecho por quienes viven el país día a día.
          </Text>
        </Section>

        <Section title="Cómo funciona">
          <View style={styles.stepList}>
            {STEPS.map((step, i) => (
              <View key={step.title} style={styles.stepRow}>
                <View style={styles.stepIconWrap}>
                  <MaterialCommunityIcons
                    name={step.icon}
                    size={22}
                    color="#DC2626"
                  />
                </View>
                <View style={styles.stepText}>
                  <Text style={styles.stepTitle}>
                    {i + 1}. {step.title}
                  </Text>
                  <Text style={styles.stepBody}>{step.body}</Text>
                </View>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Nuestros principios">
          <View style={styles.stepList}>
            {PRINCIPLES.map((p) => (
              <View key={p.title} style={styles.stepRow}>
                <View style={styles.stepIconWrap}>
                  <MaterialCommunityIcons
                    name={p.icon}
                    size={22}
                    color="#DC2626"
                  />
                </View>
                <View style={styles.stepText}>
                  <Text style={styles.stepTitle}>{p.title}</Text>
                  <Text style={styles.stepBody}>{p.body}</Text>
                </View>
              </View>
            ))}
          </View>
        </Section>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            ReportaGT es un proyecto independiente, sin fines de lucro y sin
            afiliación con ninguna institución de gobierno o seguridad.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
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
  scrollContent: { paddingBottom: 40 },
  hero: { alignItems: 'center', gap: 10, paddingVertical: 28, paddingHorizontal: 24 },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appName: { fontSize: 20, fontWeight: '700', color: '#111827' },
  tagline: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 12,
  },
  section: { paddingHorizontal: 20, paddingTop: 20 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 10,
  },
  paragraph: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 21,
    marginBottom: 10,
  },
  stepList: { gap: 16 },
  stepRow: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  stepIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { flex: 1, gap: 2 },
  stepTitle: { fontSize: 14, fontWeight: '600', color: '#111827' },
  stepBody: { fontSize: 13, color: '#6B7280', lineHeight: 19 },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 28,
  },
  footerText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 17,
  },
});
