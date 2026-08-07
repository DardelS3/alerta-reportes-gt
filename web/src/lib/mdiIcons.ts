import { mdiAlertOctagon, mdiCar, mdiMotorbike, mdiPhoneInTalk } from '@mdi/js';

import type { CrimeType } from '../types';

// Mismo set de Material Design Icons que @expo/vector-icons usa en mobile
// (MaterialCommunityIcons), así que el mapeo por tipo es 1:1 por nombre.
export const CRIME_TYPE_ICON_PATHS: Record<CrimeType, string> = {
  asalto: mdiAlertOctagon,
  robo_vehiculo: mdiCar,
  robo_moto: mdiMotorbike,
  extorsion: mdiPhoneInTalk,
};
