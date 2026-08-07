import { io, type Socket } from 'socket.io-client';

import { API_URL, API_KEY } from './config';
import type { NearbyReport } from '../types';

// Eventos que el servidor emite / escucha. Mantener en sync con
// backend/src/realtime.js.
type ServerToClientEvents = {
  'report:created': (report: NearbyReport) => void;
  'report:resolved': (payload: { id: string }) => void;
};

type SubscribeAck = { ok: boolean; cells?: number };

type ClientToServerEvents = {
  'region:subscribe': (
    region: {
      latitude: number;
      longitude: number;
      latitudeDelta: number;
      longitudeDelta: number;
    },
    ack?: (res: SubscribeAck) => void
  ) => void;
};

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: AppSocket | null = null;

// Singleton: el socket vive mientras la app esté abierta. Quien lo usa
// hace connect()/disconnect() según el ciclo de vida de su pantalla.
export function getSocket(): AppSocket {
  if (!socket) {
    socket = io(API_URL, {
      auth: { apiKey: API_KEY },
      transports: ['websocket'],
      autoConnect: false,
    });
  }
  return socket;
}
