// admin-web/src/services/socket.ts
import { io, Socket } from 'socket.io-client';

// L'admin-web tourne dans le navigateur sur la même machine que le backend
// en développement, donc localhost fonctionne (contrairement au mobile qui
// est sur un appareil physique séparé et a besoin de l'IP locale du PC).
const SOCKET_URL = 'http://localhost:3000/queue';

let socket: Socket | null = null;
let connecting: Promise<Socket> | null = null;

export const connectSocket = async (): Promise<Socket> => {
  if (socket?.connected) return socket;
  if (connecting) return connecting;

  connecting = new Promise((resolve, reject) => {
    const s = io(SOCKET_URL, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
    });

    s.on('connect', () => {
      console.log('🔌 Socket admin-web connecté:', s.id);
      socket = s;
      connecting = null;
      resolve(s);
    });

    s.on('disconnect', () => {
      console.log('🔌 Socket admin-web déconnecté');
    });

    s.on('connect_error', (err) => {
      console.log('⚠️ Erreur socket admin-web:', err.message);
      connecting = null;
      reject(err);
    });
  });

  return connecting;
};

export const getSocket = (): Socket | null => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    connecting = null;
  }
};