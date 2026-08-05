import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { api, ApiError } from '../../lib/api';
import { CrimeBadge } from '../../components/CrimeBadge';
import { getDeviceId } from '../../lib/device-id';
import { addMyReport } from '../../lib/my-reports';
import {
  CRIME_TYPE_COLORS,
  CRIME_TYPE_ICONS,
  CRIME_TYPE_LABELS,
  TITLE_SUGGESTIONS,
  type CrimeType,
} from '../../types';

type Step = 'type' | 'details';

const CRIME_TYPES: CrimeType[] = [
  'asalto',
  'robo_vehiculo',
  'robo_moto',
  'extorsion',
];

export default function NewReportScreen() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('type');
  const [crimeType, setCrimeType] = useState<CrimeType | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function selectType(t: CrimeType) {
    setCrimeType(t);
    setTitle(TITLE_SUGGESTIONS[t][0]);
    setStep('details');
  }

  async function submit() {
    if (!crimeType) return;
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    if (!trimmedTitle) {
      Alert.alert('Falta el título', 'Escribí un título corto.');
      return;
    }
    if (!trimmedDesc) {
      Alert.alert('Falta la descripción', 'Contanos qué pasó.');
      return;
    }

    setSubmitting(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Sin ubicación',
          'Necesitamos permiso de GPS para enviar el reporte.'
        );
        return;
      }
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const deviceUUID = await getDeviceId();

      const { reportId } = await api.create({
        crimeType,
        title: trimmedTitle,
        description: trimmedDesc,
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        gpsAccuracy: loc.coords.accuracy ?? undefined,
        deviceUUID,
      });

      // Tracking local para "Mis reportes" en el drawer.
      await addMyReport({
        id: reportId,
        crimeType,
        title: trimmedTitle,
        createdAt: new Date().toISOString(),
      });

      router.back();
    } catch (e) {
      const msg = e instanceof ApiError ? `${e.status} ${e.message}` : String(e);
      Alert.alert('No se pudo enviar', msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen
        options={{
          title: step === 'type' ? '¿Qué sucedió?' : 'Cuéntanos qué pasó',
          headerLeft:
            step === 'details'
              ? () => (
                  <Pressable onPress={() => setStep('type')} hitSlop={8}>
                    <Text style={styles.headerLink}>Atrás</Text>
                  </Pressable>
                )
              : undefined,
        }}
      />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        {step === 'type' ? (
          <View style={styles.typeGrid}>
            {CRIME_TYPES.map((t) => (
              <Pressable
                key={t}
                style={({ pressed }) => [
                  styles.typeButton,
                  { backgroundColor: CRIME_TYPE_COLORS[t] },
                  pressed && styles.typeButtonPressed,
                ]}
                onPress={() => selectType(t)}
              >
                <MaterialCommunityIcons
                  name={CRIME_TYPE_ICONS[t]}
                  size={36}
                  color="#fff"
                />
                <Text style={styles.typeButtonLabel}>{CRIME_TYPE_LABELS[t]}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.detailsForm}>
            <Text style={styles.label}>Tipo</Text>
            {crimeType && <CrimeBadge crimeType={crimeType} />}

            <Text style={styles.label}>Título</Text>
            <View style={styles.suggestionsRow}>
              {crimeType &&
                TITLE_SUGGESTIONS[crimeType].map((s) => (
                  <Pressable
                    key={s}
                    style={[
                      styles.suggestion,
                      title === s && styles.suggestionActive,
                    ]}
                    onPress={() => setTitle(s)}
                  >
                    <Text
                      style={[
                        styles.suggestionText,
                        title === s && styles.suggestionTextActive,
                      ]}
                    >
                      {s}
                    </Text>
                  </Pressable>
                ))}
            </View>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              maxLength={255}
              placeholder="Título corto del reporte"
              placeholderTextColor="#9CA3AF"
            />

            <Text style={styles.label}>Descripción</Text>
            <TextInput
              style={[styles.input, styles.textarea]}
              value={description}
              onChangeText={setDescription}
              maxLength={500}
              multiline
              placeholder="Contá lo que pasó (máx. 500 caracteres)"
              placeholderTextColor="#9CA3AF"
              textAlignVertical="top"
            />
            <Text style={styles.charCount}>{description.length}/500</Text>

            <Pressable
              style={({ pressed }) => [
                styles.submitButton,
                pressed && styles.submitButtonPressed,
                submitting && styles.submitButtonDisabled,
              ]}
              onPress={submit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitText}>Reportar</Text>
              )}
            </Pressable>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#fff' },
  scroll: { padding: 20, gap: 16 },
  typeGrid: { gap: 12 },
  typeButton: {
    paddingVertical: 22,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  typeButtonPressed: { opacity: 0.85 },
  typeButtonLabel: { color: '#fff', fontSize: 18, fontWeight: '600' },
  detailsForm: { gap: 12 },
  label: { fontSize: 13, fontWeight: '500', color: '#374151', marginTop: 4 },
  suggestionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  suggestion: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  suggestionActive: { backgroundColor: '#111827', borderColor: '#111827' },
  suggestionText: { color: '#374151' },
  suggestionTextActive: { color: '#fff' },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#111827',
  },
  textarea: { minHeight: 120 },
  charCount: { fontSize: 12, color: '#6B7280', textAlign: 'right' },
  submitButton: {
    backgroundColor: '#DC2626',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonPressed: { backgroundColor: '#B91C1C' },
  submitButtonDisabled: { backgroundColor: '#9CA3AF' },
  submitText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  headerLink: { color: '#DC2626', fontSize: 17, fontWeight: '500' },
});
