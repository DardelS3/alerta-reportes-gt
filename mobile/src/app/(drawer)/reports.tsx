import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { CrimeBadge } from '../../components/CrimeBadge';
import { getMyReports, type MyReportRef } from '../../lib/my-reports';
import { timeAgo } from '../../lib/format';

function minutesSince(iso: string): number {
  const created = new Date(iso).getTime();
  return Math.max(0, Math.floor((Date.now() - created) / 60000));
}

export default function MyReportsScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<MyReportRef[] | null>(null);

  // Refresca al entrar a la pantalla (también cubre el regreso desde el detalle).
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      getMyReports().then((list) => {
        if (!cancelled) setItems(list);
      });
      return () => {
        cancelled = true;
      };
    }, [])
  );

  function openDrawer() {
    navigation.dispatch(DrawerActions.openDrawer());
  }

  function renderItem({ item }: { item: MyReportRef }) {
    const mins = minutesSince(item.createdAt);
    return (
      <Pressable
        style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
        onPress={() => router.push(`/report/${item.id}`)}
      >
        <View style={styles.rowMain}>
          <CrimeBadge crimeType={item.crimeType} size="sm" />
          <Text style={styles.title} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.meta}>{timeAgo(mins)}</Text>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={22} color="#9CA3AF" />
      </Pressable>
    );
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
        <Text style={styles.headerTitle}>Mis reportes</Text>
        <View style={{ width: 24 }} />
      </View>

      {items === null ? null : items.length === 0 ? (
        <View style={styles.empty}>
          <MaterialCommunityIcons
            name="clipboard-text-outline"
            size={56}
            color="#9CA3AF"
          />
          <Text style={styles.emptyTitle}>Aún no has reportado</Text>
          <Text style={styles.emptyBody}>
            Cuando crees un reporte, aparecerá acá para que puedas verle el
            seguimiento.
          </Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(r) => r.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}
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
  listContent: { paddingVertical: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 12,
  },
  rowPressed: { backgroundColor: '#F9FAFB' },
  rowMain: { flex: 1, gap: 6 },
  title: { fontSize: 15, fontWeight: '600', color: '#111827' },
  meta: { fontSize: 12, color: '#6B7280' },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#E5E7EB',
    marginLeft: 20,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 10,
  },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: '#111827', marginTop: 8 },
  emptyBody: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
});
