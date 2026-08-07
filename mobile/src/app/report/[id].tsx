import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { api, ApiError } from '../../lib/api';
import { CrimeBadge } from '../../components/CrimeBadge';
import { getDeviceId } from '../../lib/device-id';
import { timeAgo } from '../../lib/format';
import {
  type ReportDetail,
  type ValidationType,
} from '../../types';

export default function ReportDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [voted, setVoted] = useState<ValidationType | null>(null);
  // Se marca cuando este voto hizo que el reporte cruzara el umbral de
  // auto-resolución del backend (ver reportStatus en ValidateReportResponse).
  const [autoResolved, setAutoResolved] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const data = await api.getById(id);
        setReport(data);
      } catch (e) {
        const msg = e instanceof ApiError ? `${e.status} ${e.message}` : String(e);
        Alert.alert('No se pudo cargar', msg, [
          { text: 'OK', onPress: () => router.back() },
        ]);
      } finally {
        setLoading(false);
      }
    })();
  }, [id, router]);

  async function vote(type: ValidationType) {
    if (!report || voting) return;
    setVoting(true);
    try {
      const deviceUUID = await getDeviceId();
      const result = await api.validate(report.id, {
        deviceUUID,
        validationType: type,
      });
      setReport({
        ...report,
        confirmations: result.confirmations ?? report.confirmations,
        falseReports: result.falseReports ?? report.falseReports,
        status: result.reportStatus ?? report.status,
      });
      setVoted(type);
      if (result.reportStatus === 'false') {
        setAutoResolved(true);
      }
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        setVoted(type);
        Alert.alert('Ya votaste', 'Ya habías validado este reporte antes.');
      } else {
        const msg = e instanceof ApiError ? `${e.status} ${e.message}` : String(e);
        Alert.alert('Error', msg);
      }
    } finally {
      setVoting(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!report) {
    return (
      <View style={styles.centered}>
        <Text>Reporte no encontrado.</Text>
      </View>
    );
  }

  const minutesAgo = Math.floor(
    (Date.now() - new Date(report.createdAt).getTime()) / 60_000
  );

  return (
    <ScrollView contentContainerStyle={styles.container}>
        <CrimeBadge crimeType={report.crimeType} />

        <Text style={styles.title}>{report.title}</Text>
        <Text style={styles.meta}>{timeAgo(minutesAgo)}</Text>

        <Text style={styles.description}>{report.description}</Text>

        <View style={styles.counters}>
          <View style={[styles.counter, styles.counterPositive]}>
            <Text style={styles.counterIcon}>✓</Text>
            <Text style={styles.counterNumber}>{report.confirmations}</Text>
            <Text style={styles.counterLabel}>confirmaciones</Text>
          </View>
          <View style={[styles.counter, styles.counterNegative]}>
            <Text style={styles.counterIcon}>✗</Text>
            <Text style={styles.counterNumber}>{report.falseReports}</Text>
            <Text style={styles.counterLabel}>reportes falsos</Text>
          </View>
        </View>

        {autoResolved ? (
          <View style={[styles.votedBanner, styles.resolvedBanner]}>
            <Text style={[styles.votedText, styles.resolvedText]}>
              ✗ La comunidad marcó este reporte como falso y se retiró del
              mapa
            </Text>
          </View>
        ) : voted ? (
          <View style={styles.votedBanner}>
            <Text style={styles.votedText}>
              {voted === 'confirm'
                ? '✓ Confirmaste este reporte'
                : '✗ Marcaste este reporte como falso'}
            </Text>
          </View>
        ) : (
          <View style={styles.voteButtons}>
            <Pressable
              style={({ pressed }) => [
                styles.voteButton,
                styles.voteConfirm,
                pressed && styles.voteConfirmPressed,
                voting && styles.voteDisabled,
              ]}
              onPress={() => vote('confirm')}
              disabled={voting}
            >
              <Text style={styles.voteButtonText}>Confirmo</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.voteButton,
                styles.voteFalse,
                pressed && styles.voteFalsePressed,
                voting && styles.voteDisabled,
              ]}
              onPress={() => vote('false')}
              disabled={voting}
            >
              <Text style={styles.voteButtonText}>Es falso</Text>
            </Pressable>
          </View>
        )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 32,
    gap: 14,
    backgroundColor: '#fff',
    flexGrow: 1,
  },
  title: { fontSize: 24, fontWeight: '700', color: '#111827' },
  meta: { fontSize: 14, color: '#6B7280' },
  description: { fontSize: 16, color: '#374151', lineHeight: 22 },
  counters: { flexDirection: 'row', gap: 12, marginTop: 8 },
  counter: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    gap: 4,
  },
  counterPositive: { backgroundColor: '#ECFDF5' },
  counterNegative: { backgroundColor: '#FEF2F2' },
  counterIcon: { fontSize: 20 },
  counterNumber: { fontSize: 26, fontWeight: '700', color: '#111827' },
  counterLabel: { fontSize: 12, color: '#6B7280' },
  voteButtons: { flexDirection: 'row', gap: 12, marginTop: 8 },
  voteButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  voteConfirm: { backgroundColor: '#059669' },
  voteConfirmPressed: { backgroundColor: '#047857' },
  voteFalse: { backgroundColor: '#DC2626' },
  voteFalsePressed: { backgroundColor: '#B91C1C' },
  voteDisabled: { opacity: 0.6 },
  voteButtonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  votedBanner: {
    padding: 14,
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  votedText: { color: '#374151', fontWeight: '500' },
  resolvedBanner: { backgroundColor: '#FEF2F2' },
  resolvedText: { color: '#B91C1C' },
});
