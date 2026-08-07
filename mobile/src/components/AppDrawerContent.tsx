import { StyleSheet, Text, View } from 'react-native';
import {
  DrawerContentScrollView,
  DrawerItem,
  type DrawerContentComponentProps,
} from '@react-navigation/drawer';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface DrawerEntry {
  routeName: string;
  label: string;
  icon: IconName;
}

const ENTRIES: DrawerEntry[] = [
  { routeName: 'index', label: 'Mapa', icon: 'map-outline' },
  { routeName: 'reports', label: 'Mis reportes', icon: 'clipboard-list-outline' },
  { routeName: 'emergencias', label: 'Emergencias', icon: 'phone-alert' },
  { routeName: 'acerca', label: 'Acerca de', icon: 'information-outline' },
];

const ACTIVE_BG = '#FEF2F2';
const ACTIVE_TINT = '#DC2626';
const INACTIVE_TINT = '#374151';

export function AppDrawerContent(props: DrawerContentComponentProps) {
  const insets = useSafeAreaInsets();
  const activeRoute = props.state.routes[props.state.index]?.name;
  const version = Constants.expoConfig?.version ?? '0.1.0';

  return (
    <View style={styles.container}>
      <DrawerContentScrollView
        {...props}
        contentContainerStyle={{ paddingTop: insets.top + 8 }}
      >
        <View style={styles.header}>
          <View style={styles.logoCircle}>
            <MaterialCommunityIcons name="shield-alert" size={24} color="#fff" />
          </View>
          <Text style={styles.brand}>ReportaGT</Text>
        </View>

        <View style={styles.itemsBlock}>
          {ENTRIES.map((entry) => {
            const isActive = activeRoute === entry.routeName;
            return (
              <DrawerItem
                key={entry.routeName}
                label={entry.label}
                onPress={() => props.navigation.navigate(entry.routeName)}
                icon={({ size }) => (
                  <MaterialCommunityIcons
                    name={entry.icon}
                    size={size}
                    color={isActive ? ACTIVE_TINT : INACTIVE_TINT}
                  />
                )}
                focused={isActive}
                activeBackgroundColor={ACTIVE_BG}
                activeTintColor={ACTIVE_TINT}
                inactiveTintColor={INACTIVE_TINT}
                labelStyle={styles.itemLabel}
              />
            );
          })}
        </View>
      </DrawerContentScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Text style={styles.footerVersion}>Versión {version}</Text>
        <Text style={styles.footerCopy}>reportaGT ©</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E7EB',
    marginBottom: 8,
  },
  logoCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { fontSize: 18, fontWeight: '700', color: '#111827' },
  itemsBlock: { paddingHorizontal: 4 },
  itemLabel: { fontSize: 15, fontWeight: '500', marginLeft: -12 },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E7EB',
    gap: 2,
  },
  footerVersion: { fontSize: 12, color: '#6B7280' },
  footerCopy: { fontSize: 11, color: '#9CA3AF' },
});
