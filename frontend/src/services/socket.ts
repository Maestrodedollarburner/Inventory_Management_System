import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export const connectSocket = (token: string) => {
  if (socket?.connected) return socket;

  const socketUrl =
    import.meta.env.VITE_SOCKET_URL ||
    (import.meta.env.DEV ? 'http://localhost:5000' : window.location.origin);

  socket = io(socketUrl, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = () => socket;
