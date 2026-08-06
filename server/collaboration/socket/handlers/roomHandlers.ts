import { Server, Socket } from 'socket.io';
import { collaborationConfig } from '../../../config';
import {
  addJoinSystemMessage,
  createRoom,
  findRoomBySocketId,
  getParticipantsList,
  getRoomMembersList,
  joinRoom,
  leaveRoom,
  rejoinRoom,
  serializeRoomState,
  setMemberAccess,
  terminateRoom,
  removeRoomMember,
} from '../../services/roomService';
import { SOCKET_EVENTS } from '../events';
import {
  CreateRoomPayload,
  JoinRoomPayload,
  RejoinRoomPayload,
  RemoveMemberPayload,
  SetMemberAccessPayload,
  TerminateRoomPayload,
} from '../../types';

function getSocketRoomId(socket: Socket): string | undefined {
  return socket.data.roomId as string | undefined;
}

function setSocketRoom(socket: Socket, roomId: string, username: string, memberId: string): void {
  socket.data.roomId = roomId;
  socket.data.username = username;
  socket.data.memberId = memberId;
}

function clearSocketRoom(socket: Socket): void {
  delete socket.data.roomId;
  delete socket.data.username;
  delete socket.data.hostToken;
  delete socket.data.memberId;
}

export function registerRoomHandlers(io: Server, socket: Socket): void {
  socket.on(SOCKET_EVENTS.CREATE_ROOM, (payload: CreateRoomPayload, callback?: (response: unknown) => void) => {
    try {
      const username = payload?.username?.trim();
      const password = payload?.password || '';
      if (!username || password.length < collaborationConfig.minPasswordLength || password.length > collaborationConfig.maxPasswordLength) {
        const message = `Username and a ${collaborationConfig.minPasswordLength}-${collaborationConfig.maxPasswordLength} character password are required.`;
        socket.emit(SOCKET_EVENTS.SERVER_ERROR, { message });
        callback?.({ success: false, error: 'invalid-credentials' });
        return;
      }

      const existingRoom = findRoomBySocketId(socket.id);
      if (existingRoom) {
        socket.leave(existingRoom.id);
        leaveRoom(existingRoom.id, socket.id);
      }

      const { room, hostToken, memberId, memberToken } = createRoom(socket.id, username, password, payload.files);
      socket.data.hostToken = hostToken;
      setSocketRoom(socket, room.id, username, memberId);
      socket.join(room.id);

      const state = serializeRoomState(room);
      socket.emit(SOCKET_EVENTS.ROOM_CREATED, state);
      socket.emit(SOCKET_EVENTS.PARTICIPANT_LIST, {
        participants: getParticipantsList(room),
        members: getRoomMembersList(room),
        count: room.participants.size,
        max: collaborationConfig.maxParticipants,
      });
      socket.emit(SOCKET_EVENTS.CHAT_HISTORY, { messages: room.chatHistory });

      callback?.({ success: true, ...state, hostToken, memberId, memberToken });
    } catch (error) {
      console.error('[Socket] create-room error:', error);
      socket.emit(SOCKET_EVENTS.SERVER_ERROR, { message: 'Failed to create room' });
      callback?.({ success: false, error: 'server-error' });
    }
  });

  socket.on(SOCKET_EVENTS.JOIN_ROOM, (payload: JoinRoomPayload, callback?: (response: unknown) => void) => {
    try {
      const roomId = payload?.roomId?.trim().toUpperCase();
      const username = payload?.username?.trim();
      const password = payload?.password || '';

      if (!roomId || !username || !password) {
        socket.emit(SOCKET_EVENTS.SERVER_ERROR, { message: 'Room ID, username, and password are required' });
        callback?.({ success: false, error: 'invalid-payload' });
        return;
      }

      const existingRoom = findRoomBySocketId(socket.id);
      if (existingRoom) {
        socket.leave(existingRoom.id);
        leaveRoom(existingRoom.id, socket.id);
      }

      const result = joinRoom(roomId, socket.id, username, password);

      if (!result.success) {
        const error = 'error' in result ? result.error : 'server-error';
        if (error === 'room-not-found') {
          socket.emit(SOCKET_EVENTS.ROOM_NOT_FOUND, { roomId });
        } else if (error === 'room-full') {
          socket.emit(SOCKET_EVENTS.ROOM_FULL, { roomId });
        } else if (error === 'duplicate-username') {
          socket.emit(SOCKET_EVENTS.DUPLICATE_USERNAME, { roomId });
        } else if (error === 'host-credential-required') {
          socket.emit(SOCKET_EVENTS.SERVER_ERROR, { message: 'That name belongs to the room host. Rejoin from the host browser.' });
        } else if (error === 'invalid-password') {
          socket.emit(SOCKET_EVENTS.SERVER_ERROR, { message: 'Incorrect room password.' });
        } else {
          socket.emit(SOCKET_EVENTS.SERVER_ERROR, { message: error });
        }
        callback?.({ success: false, error });
        return;
      }

      const { room, participant } = result;
      setSocketRoom(socket, room.id, participant.username, participant.memberId);
      socket.join(room.id);

      const systemMessage = addJoinSystemMessage(room, participant.username);
      const state = serializeRoomState(room);

      socket.emit(SOCKET_EVENTS.ROOM_JOINED, state);
      socket.emit(SOCKET_EVENTS.PARTICIPANT_LIST, {
        participants: getParticipantsList(room),
        members: getRoomMembersList(room),
        count: room.participants.size,
        max: collaborationConfig.maxParticipants,
      });
      socket.emit(SOCKET_EVENTS.CHAT_HISTORY, { messages: room.chatHistory });

      socket.to(room.id).emit(SOCKET_EVENTS.USER_JOINED, {
        participant,
        count: room.participants.size,
        max: collaborationConfig.maxParticipants,
      });
      socket.to(room.id).emit(SOCKET_EVENTS.PARTICIPANT_LIST, {
        participants: getParticipantsList(room),
        members: getRoomMembersList(room),
        count: room.participants.size,
        max: collaborationConfig.maxParticipants,
      });

      if (systemMessage) {
        io.to(room.id).emit(SOCKET_EVENTS.CHAT_MESSAGE, { message: systemMessage });
      }

      callback?.({ success: true, ...state, memberId: result.memberId, memberToken: result.memberToken });
    } catch (error) {
      console.error('[Socket] join-room error:', error);
      socket.emit(SOCKET_EVENTS.SERVER_ERROR, { message: 'Failed to join room' });
      callback?.({ success: false, error: 'server-error' });
    }
  });

  socket.on(SOCKET_EVENTS.REJOIN_ROOM, (payload: RejoinRoomPayload, callback?: (response: unknown) => void) => {
    try {
      const roomId = payload?.roomId?.trim().toUpperCase();
      const username = payload?.username?.trim();

      if (!roomId || (!payload.hostToken && (!payload.memberId || !payload.memberToken))) {
        callback?.({ success: false, error: 'invalid-payload' });
        return;
      }

      const result = rejoinRoom(roomId, socket.id, username, payload.hostToken, payload.memberId, payload.memberToken);

      if (!result.success) {
        const error = 'error' in result ? result.error : 'server-error';
        if (error === 'room-not-found') {
          socket.emit(SOCKET_EVENTS.ROOM_NOT_FOUND, { roomId });
        } else if (error === 'room-full') {
          socket.emit(SOCKET_EVENTS.ROOM_FULL, { roomId });
        } else if (error === 'duplicate-username') {
          socket.emit(SOCKET_EVENTS.DUPLICATE_USERNAME, { roomId });
        } else if (error === 'host-credential-required') {
          socket.emit(SOCKET_EVENTS.SERVER_ERROR, { message: 'The saved host credential is missing or invalid.' });
        } else if (error === 'identity-invalid' || error === 'identity-not-found') {
          socket.emit(SOCKET_EVENTS.SERVER_ERROR, { message: 'Your saved collaboration login is no longer valid. Join with the room password again.' });
        }
        callback?.({ success: false, error });
        return;
      }

      const { room, participant } = result;
      if (participant.isHost && payload.hostToken) socket.data.hostToken = payload.hostToken;
      setSocketRoom(socket, room.id, participant.username, participant.memberId);
      socket.join(room.id);

      const state = serializeRoomState(room);
      socket.emit(SOCKET_EVENTS.ROOM_STATE, state);
      socket.emit(SOCKET_EVENTS.PARTICIPANT_LIST, {
        participants: getParticipantsList(room),
        members: getRoomMembersList(room),
        count: room.participants.size,
        max: collaborationConfig.maxParticipants,
      });
      socket.emit(SOCKET_EVENTS.CHAT_HISTORY, { messages: room.chatHistory });

      socket.to(room.id).emit(SOCKET_EVENTS.PARTICIPANT_LIST, {
        participants: getParticipantsList(room),
        members: getRoomMembersList(room),
        count: room.participants.size,
        max: collaborationConfig.maxParticipants,
      });

      callback?.({ success: true, ...state });
    } catch (error) {
      console.error('[Socket] rejoin-room error:', error);
      callback?.({ success: false, error: 'server-error' });
    }
  });

  socket.on(SOCKET_EVENTS.LEAVE_ROOM, () => {
    handleLeave(io, socket);
  });

  socket.on(SOCKET_EVENTS.SET_MEMBER_ACCESS, (payload: SetMemberAccessPayload, callback?: (response: unknown) => void) => {
    const roomId = payload?.roomId?.trim().toUpperCase() || getSocketRoomId(socket);
    if (!roomId || !payload?.memberId) return callback?.({ success: false, error: 'invalid-payload' });
    const result = setMemberAccess(roomId, socket.id, payload.memberId, payload.access);
    if (!result.success) {
      const error = 'error' in result ? result.error : 'server-error';
      callback?.({ success: false, error });
      return;
    }
    io.to(roomId).emit(SOCKET_EVENTS.MEMBER_ACCESS_UPDATED, {
      memberId: result.member.id,
      access: result.member.access,
      updatedBy: socket.data.username,
    });
    io.to(roomId).emit(SOCKET_EVENTS.PARTICIPANT_LIST, {
      participants: getParticipantsList(result.room),
      members: getRoomMembersList(result.room),
      count: result.room.participants.size,
      max: collaborationConfig.maxParticipants,
    });
    callback?.({ success: true, memberId: result.member.id, access: result.member.access });
  });

  socket.on(SOCKET_EVENTS.REMOVE_MEMBER, (payload: RemoveMemberPayload, callback?: (response: unknown) => void) => {
    const roomId = payload?.roomId?.trim().toUpperCase() || getSocketRoomId(socket);
    if (!roomId || !payload?.memberId) return callback?.({ success: false, error: 'invalid-payload' });
    const result = removeRoomMember(roomId, socket.id, payload.memberId);
    if (!result.success) {
      const error = 'error' in result ? result.error : 'server-error';
      callback?.({ success: false, error });
      return;
    }
    if (result.targetSocketId) {
      const targetSocket = io.sockets.sockets.get(result.targetSocketId);
      if (targetSocket) {
        targetSocket.emit(SOCKET_EVENTS.MEMBER_REMOVED, { roomId, message: 'You were removed from the room by the host.' });
        targetSocket.leave(roomId);
        clearSocketRoom(targetSocket);
      }
    }
    io.to(roomId).emit(SOCKET_EVENTS.PARTICIPANT_LIST, {
      participants: getParticipantsList(result.room),
      members: getRoomMembersList(result.room),
      count: result.room.participants.size,
      max: collaborationConfig.maxParticipants,
    });
    io.to(roomId).emit(SOCKET_EVENTS.CHAT_MESSAGE, { message: result.systemMessage });
    callback?.({ success: true, memberId: result.member.id });
  });

  socket.on(SOCKET_EVENTS.TERMINATE_ROOM, (payload: TerminateRoomPayload, callback?: (response: unknown) => void) => {
    const roomId = payload?.roomId?.trim().toUpperCase() || getSocketRoomId(socket);
    if (!roomId) return callback?.({ success: false, error: 'not-in-room' });
    const result = terminateRoom(roomId, socket.id, payload?.hostToken || socket.data.hostToken);
    if (!result.success) {
      const error = 'error' in result ? result.error : 'server-error';
      const message = error === 'host-only' ? 'Only the original room host can terminate this room.' : 'Room not found.';
      socket.emit(SOCKET_EVENTS.SERVER_ERROR, { message });
      callback?.({ success: false, error });
      return;
    }

    io.to(roomId).emit(SOCKET_EVENTS.ROOM_TERMINATED, {
      roomId,
      terminatedBy: result.room.hostUsername,
    });
    for (const participantSocketId of result.participantSocketIds) {
      const participantSocket = io.sockets.sockets.get(participantSocketId);
      if (participantSocket) clearSocketRoom(participantSocket);
    }
    io.in(roomId).socketsLeave(roomId);
    callback?.({ success: true, roomId });
  });

  socket.on('disconnect', () => {
    handleLeave(io, socket);
  });
}

function handleLeave(io: Server, socket: Socket): void {
  const roomId = getSocketRoomId(socket);
  if (!roomId) return;

  const { room, participant, systemMessage, newHostSocketId } = leaveRoom(roomId, socket.id);
  socket.leave(roomId);
  clearSocketRoom(socket);

  if (!participant) return;

  if (room) {
    socket.to(roomId).emit(SOCKET_EVENTS.USER_LEFT, {
      socketId: participant.socketId,
      username: participant.username,
      count: room.participants.size,
      max: collaborationConfig.maxParticipants,
      newHostSocketId,
    });
    io.to(roomId).emit(SOCKET_EVENTS.PARTICIPANT_LIST, {
      participants: getParticipantsList(room),
      members: getRoomMembersList(room),
      count: room.participants.size,
      max: collaborationConfig.maxParticipants,
    });

    if (systemMessage) {
      io.to(roomId).emit(SOCKET_EVENTS.CHAT_MESSAGE, { message: systemMessage });
    }
  }
}

export { getSocketRoomId };
