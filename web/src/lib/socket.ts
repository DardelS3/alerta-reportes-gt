import { io, type Socket } from 'socket.io-client';

import { API_URL } from './config';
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

// Singleton: el socket vive mientras la pestaña esté abierta. Sin auth en el
// handshake — el backend deja el socket abierto para lectura pública, igual
// que GET /reports/nearby y GET /reports/:id.
export function getSocket(): AppSocket {
  if (!socket) {
    socket = io(API_URL, {
      transports: ['websocket'],
      autoConnect: false,
    });
  }
  return socket;
}
