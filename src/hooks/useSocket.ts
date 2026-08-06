import { useEffect, useRef, useState, useCallback } from 'react';
import { connectSocket, getSocket } from '../services/socketService';
import { ConnectionStatus } from '../types/collaboration';

export function useSocket() {
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [socketId, setSocketId] = useState<string | undefined>(undefined);
  const socketRef = useRef(getSocket());

  useEffect(() => {
    const socket = connectSocket();
    socketRef.current = socket;

    const onConnect = () => {
      setStatus('connected');
      setSocketId(socket.id);
    };
    const onDisconnect = () => setStatus('disconnected');
    const onReconnectAttempt = () => setStatus('reconnecting');
    const onReconnect = () => {
      setStatus('connected');
      setSocketId(socket.id);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.io.on('reconnect_attempt', onReconnectAttempt);
    socket.io.on('reconnect', onReconnect);

    if (socket.connected) {
      setStatus('connected');
      setSocketId(socket.id);
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.io.off('reconnect_attempt', onReconnectAttempt);
      socket.io.off('reconnect', onReconnect);
    };
  }, []);

  const emit = useCallback((event: string, payload?: unknown, callback?: (response: unknown) => void) => {
    if (callback) {
      socketRef.current.emit(event, payload, callback);
    } else {
      socketRef.current.emit(event, payload);
    }
  }, []);

  const on = useCallback((event: string, handler: (...args: unknown[]) => void) => {
    socketRef.current.on(event, handler);
    return () => socketRef.current.off(event, handler);
  }, []);

  return {
    socket: socketRef.current,
    status,
    emit,
    on,
    socketId,
  };
}
