import { Server, Socket } from 'socket.io';
import { collaborationConfig } from '../../../config';
import { addChatMessage, getRoom } from '../../services/roomService';
import { SOCKET_EVENTS } from '../events';
import { ChatMessagePayload, TypingPayload } from '../../types';
import { getSocketRoomId } from './roomHandlers';

const typingUsers = new Map<string, ReturnType<typeof setTimeout>>();

export function registerChatHandlers(io: Server, socket: Socket): void {
  socket.on(SOCKET_EVENTS.CHAT_MESSAGE, (payload: ChatMessagePayload) => {
    const roomId = payload?.roomId || getSocketRoomId(socket);
    if (!roomId) return;

    const room = getRoom(roomId);
    if (!room) return;

    const participant = room.participants.get(socket.id);
    if (!participant) return;

    const message = payload?.message?.trim();
    if (!message || message.length > collaborationConfig.maxChatMessageLength) return;

    const chatMessage = addChatMessage(roomId, participant.username, message);
    if (!chatMessage) return;

    io.to(roomId).emit(SOCKET_EVENTS.CHAT_MESSAGE, { message: chatMessage });
  });

  socket.on(SOCKET_EVENTS.TYPING, (payload: TypingPayload) => {
    const roomId = payload?.roomId || getSocketRoomId(socket);
    if (!roomId) return;

    const room = getRoom(roomId);
    if (!room || !room.participants.has(socket.id)) return;

    const username = room.participants.get(socket.id)?.username;
    if (!username) return;

    const key = `${roomId}:${socket.id}`;
    if (typingUsers.has(key)) {
      clearTimeout(typingUsers.get(key)!);
    }

    socket.to(roomId).emit(SOCKET_EVENTS.TYPING, { username, socketId: socket.id });

    const timeout = setTimeout(() => {
      socket.to(roomId).emit(SOCKET_EVENTS.STOP_TYPING, { username, socketId: socket.id });
      typingUsers.delete(key);
    }, 3000);

    typingUsers.set(key, timeout);
  });

  socket.on(SOCKET_EVENTS.STOP_TYPING, (payload: TypingPayload) => {
    const roomId = payload?.roomId || getSocketRoomId(socket);
    if (!roomId) return;

    const key = `${roomId}:${socket.id}`;
    if (typingUsers.has(key)) {
      clearTimeout(typingUsers.get(key)!);
      typingUsers.delete(key);
    }

    const username = socket.data.username;
    socket.to(roomId).emit(SOCKET_EVENTS.STOP_TYPING, { username, socketId: socket.id });
  });

  socket.on('disconnect', () => {
    for (const [key, timeout] of typingUsers) {
      if (key.endsWith(`:${socket.id}`)) {
        clearTimeout(timeout);
        typingUsers.delete(key);
      }
    }
  });
}
