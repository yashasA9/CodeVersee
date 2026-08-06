import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { registerRoomHandlers } from './handlers/roomHandlers';
import { registerEditorHandlers } from './handlers/editorHandlers';
import { registerChatHandlers } from './handlers/chatHandlers';
import { collaborationConfig, serverConfig } from '../../config';

export function setupCollaborationSocket(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: serverConfig.corsOrigins,
      credentials: true,
    },
    pingTimeout: collaborationConfig.pingTimeoutMs,
    pingInterval: collaborationConfig.pingIntervalMs,
    connectionStateRecovery: {
      maxDisconnectionDuration: collaborationConfig.recoveryDurationMs,
      skipMiddlewares: true,
    },
  });

  io.on('connection', (socket: Socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    registerRoomHandlers(io, socket);
    registerEditorHandlers(io, socket);
    registerChatHandlers(io, socket);

    socket.on('disconnect', (reason) => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id} (${reason})`);
    });
  });

  return io;
}
