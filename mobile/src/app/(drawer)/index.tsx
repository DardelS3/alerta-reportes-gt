import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { useFocusEffect, useRouter } from 'expo-router';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { api, ApiError } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { useOnboarding } from '../../lib/onboarding';
import { getActiveTypes, toggleType } from '../../lib/map-filters';
import { MIN_RADIUS_METERS, MAX_RADIUS_METERS } from '../../lib/radius';
import { MapFilterChips } from '../../components/MapFilterChips';
import { MapTour, MAP_UI } from '../../components/MapTour';
import { NewReportAlert } from '../../components/NewReportAlert';
import { ReportMarker } from '../../components/ReportMarker';
import { type CrimeType, type NearbyReport } from '../../types';

const GUATEMALA_CITY: Region = {
  latitude: 14.6349,
  longitude: -90.5069,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

// ~111 km por grado de latitud. Convertimos el zoom del mapa a radio
// para pedir reportes proporcionales a lo que el usuario ve en pantalla.
// Acotado a [MIN_RADIUS_METERS, MAX_RADIUS_METERS] (debe coincidir con la
// validación del backend en GET /reports/nearby).
function regionToRadiusMeters(r: Region): number {
  const approx = r.latitudeDelta * 111_000;
  return Math.min(MAX_RADIUS_METERS, Math.max(MIN_RADIUS_METERS, Math.round(approx)));
}

export default function MapScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { tourSeen, completeTour } = useOnboarding();
  const mapRef = useRef<MapView>(null);
  // Última región visible — usada para refetch on focus sin re-renderizar el MapView.
  const lastRegion = useRef<Region>(GUATEMALA_CITY);
  const [reports, setReports] = useState<NearbyReport[]>([]);
  const [showUserLocation, setShowUserLocation] = useState(false);
  // Reporte recién llegado por socket, para la alerta in-app.
  const [alertReport, setAlertReport] = useState<NearbyReport | null>(null);
  // Filtros activos por tipo de delito. null mientras se carga la persistencia
  // — usamos null para evitar un flash de "todos visibles" antes del hydrate.
  const [activeTypes, setActiveTypes] = useState<Set<CrimeType> | null>(null);
  // Espejo de `reports` para consultar desde handlers del socket sin
  // meter lógica con efectos secundarios dentro de updaters de estado.
  const reportsRef = useRef<NearbyReport[]>([]);
  reportsRef.current = reports;
  // Espejo de filtros para el handler del socket (que se setea una vez al montar).
  const activeTypesRef = useRef<Set<CrimeType> | null>(null);
  activeTypesRef.current = activeTypes;

  async function loadNearby(r: Region) {
    lastRegion.current = r;
    // Re-suscribe el socket a la zona visible para recibir reportes en vivo.
    const socket = getSocket();
    if (socket.connected) {
      socket.emit('region:subscribe', r);
    }
    try {
      const data = await api.getNearby(
        r.latitude,
        r.longitude,
        regionToRadiusMeters(r)
      );
      setReports(data);
    } catch (e) {
      const msg = e instanceof ApiError ? `${e.status} ${e.message}` : String(e);
      console.warn('[map] no se pudieron cargar reportes:', msg);
    }
  }

  // Refetch cuando el mapa recupera el foco (ej. al cerrar el formulario o el detalle).
  useFocusEffect(
    useCallback(() => {
      loadNearby(lastRegion.current);
    }, [])
  );

  function openDrawer() {
    navigation.dispatch(DrawerActions.openDrawer());
  }

  async function handleToggleType(t: CrimeType) {
    const next = await toggleType(t);
    // Devolvemos una copia nueva para forzar re-render — Set mutado no dispara.
    setActiveTypes(new Set(next));
  }

  function resetNorth() {
    // heading=0 apunta al norte; pitch=0 elimina la inclinación 3D.
    mapRef.current?.animateCamera(
      { heading: 0, pitch: 0 },
      { duration: 400 }
    );
  }

  async function centerOnUser() {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Sin ubicación',
          'Activá los permisos de ubicación para centrar el mapa donde estás.'
        );
        return;
      }
      setShowUserLocation(true);
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      mapRef.current?.animateToRegion(
        {
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        },
        500
      );
    } catch (e) {
      console.warn('[map] no se pudo centrar en ubicación:', e);
    }
  }

  // Reportes en vivo: el socket se suscribe a la región visible y agrega
  // pines al instante cuando alguien reporta dentro de ella.
  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => {
      // Cubre conexión inicial y reconexiones (el server olvida las salas).
      socket.emit('region:subscribe', lastRegion.current);
    };
    const onReportCreated = (report: NearbyReport) => {
      // Solo alertamos si es genuinamente nuevo (no un duplicado).
      if (reportsRef.current.some((r) => r.id === report.id)) return;
      // Si el tipo está filtrado, ignoramos el reporte completo (ni pin ni banner).
      // null = aún cargando filtros → dejamos pasar para no perder el reporte.
      const filters = activeTypesRef.current;
      if (filters && !filters.has(report.crimeType)) return;
      setReports((prev) =>
        prev.some((r) => r.id === report.id) ? prev : [report, ...prev]
      );
      setAlertReport(report);
    };
    // El backend retira un reporte del mapa en vivo cuando se auto-resuelve
    // (ej. demasiados votos de "falso"). Quitamos el pin y, si la alerta
    // in-app seguía mostrando ese mismo reporte, la cerramos.
    const onReportResolved = ({ id }: { id: string }) => {
      setReports((prev) => prev.filter((r) => r.id !== id));
      setAlertReport((prev) => (prev?.id === id ? null : prev));
    };

    socket.on('connect', onConnect);
    socket.on('report:created', onReportCreated);
    socket.on('report:resolved', onReportResolved);
    socket.connect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('report:created', onReportCreated);
      socket.off('report:resolved', onReportResolved);
      socket.disconnect();
    };
  }, []);

  // Hydrate de filtros desde SecureStore al montar.
  useEffect(() => {
    getActiveTypes().then((set) => setActiveTypes(new Set(set)));
  }, []);

  useEffect(() => {
    (async () => {
      loadNearby(GUATEMALA_CITY);

      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            'Sin ubicación',
            'Mostrando Ciudad de Guatemala como referencia. Activa los permisos para ver reportes a tu alrededor.'
          );
          return;
        }
        setShowUserLocation(true);

        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        const userRegion: Region = {
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        };
        mapRef.current?.animateToRegion(userRegion, 600);
        loadNearby(userRegion);
      } catch (e) {
        console.warn('[map] error obteniendo ubicación:', e);
      }
    })();
  }, []);

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={PROVIDER_GOOGLE}
        initialRegion={GUATEMALA_CITY}
        showsUserLocation={showUserLocation}
        onRegionChangeComplete={loadNearby}
      >
        {reports
          .filter((r) => !activeTypes || activeTypes.has(r.crimeType))
          .map((r) => (
            <ReportMarker
              key={r.id}
              report={r}
              onPress={() => router.push(`/report/${r.id}`)}
            />
          ))}
      </MapView>

      {/* Hamburger — abre el drawer. Top-left, respeta la safe area. */}
      <Pressable
        style={({ pressed }) => [
          styles.menuButton,
          { top: insets.top + 12 },
          pressed && styles.controlButtonPressed,
        ]}
        onPress={openDrawer}
        accessibilityLabel="Abrir menú"
        hitSlop={8}
      >
        <MaterialCommunityIcons name="menu" size={24} color="#374151" />
      </Pressable>

      {/* Filtros por tipo de delito, a la derecha del hamburger. */}
      {activeTypes && (
        <View
          style={[styles.filtersBar, { top: insets.top + 18 }]}
          pointerEvents="box-none"
        >
          <MapFilterChips active={activeTypes} onToggle={handleToggleType} />
        </View>
      )}

      <View style={styles.mapControls} pointerEvents="box-none">
        <Pressable
          style={({ pressed }) => [
            styles.controlButton,
            pressed && styles.controlButtonPressed,
          ]}
          onPress={resetNorth}
          accessibilityLabel="Reestablecer norte"
        >
          <MaterialCommunityIcons name="compass" size={22} color="#374151" />
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.controlButton,
            pressed && styles.controlButtonPressed,
          ]}
          onPress={centerOnUser}
          accessibilityLabel="Centrar en mi ubicación"
        >
          <MaterialCommunityIcons
            name="crosshairs-gps"
            size={22}
            color="#374151"
          />
        </Pressable>
      </View>

      <Pressable
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
        onPress={() => router.push('/report/new')}
        accessibilityLabel="Crear nuevo reporte"
      >
        <Text style={styles.fabIcon}>+</Text>
      </Pressable>

      {/* Recorrido inicial: solo la primera vez que se llega al mapa. */}
      {tourSeen === false && <MapTour onDone={completeTour} />}

      {alertReport && (
        <NewReportAlert
          report={alertReport}
          onPress={() => router.push(`/report/${alertReport.id}`)}
          onDismiss={() => setAlertReport(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  // Botón redondo top-left para abrir el drawer. Mismo tamaño/estilo
  // que los controles del mapa (MAP_UI.controls) para coherencia visual.
  menuButton: {
    position: 'absolute',
    left: 20,
    width: MAP_UI.controls.buttonSize,
    height: MAP_UI.controls.buttonSize,
    borderRadius: MAP_UI.controls.buttonSize / 2,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  // Banda horizontal de chips a la derecha del hamburger.
  // left = 20 (hamburger left) + 44 (size) + 12 (gap).
  filtersBar: {
    position: 'absolute',
    left: 76,
    right: 8,
  },
  // Posiciones compartidas con las réplicas del tour (ver MapTour.MAP_UI).
  mapControls: {
    position: 'absolute',
    right: MAP_UI.controls.right,
    bottom: MAP_UI.controls.bottom, // arriba del FAB (FAB ocupa hasta los 96px)
    gap: MAP_UI.controls.gap,
  },
  controlButton: {
    width: MAP_UI.controls.buttonSize,
    height: MAP_UI.controls.buttonSize,
    borderRadius: MAP_UI.controls.buttonSize / 2,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  controlButtonPressed: {
    backgroundColor: '#F3F4F6',
  },
  fab: {
    position: 'absolute',
    right: MAP_UI.fab.right,
    bottom: MAP_UI.fab.bottom,
    width: MAP_UI.fab.size,
    height: MAP_UI.fab.size,
    borderRadius: MAP_UI.fab.size / 2,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  fabPressed: {
    backgroundColor: '#B91C1C',
  },
  fabIcon: {
    color: '#fff',
    fontSize: 32,
    fontWeight: '600',
    lineHeight: 36,
  },
});
