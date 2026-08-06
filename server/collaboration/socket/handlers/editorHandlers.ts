import { Server, Socket } from 'socket.io';
import { executeCode } from '../../../execution';
import { canParticipantEdit, createRoomFile, deleteRoomFile, getRoom, renameRoomFile, updateCursor, updateRoomCode, updateRoomOutput } from '../../services/roomService';
import { SOCKET_EVENTS } from '../events';
import type { CodeChangePayload, CursorUpdatePayload, FileCreatePayload, FileDeletePayload, FileRenamePayload, RunCodePayload } from '../../types';
import { getSocketRoomId } from './roomHandlers';

export function registerEditorHandlers(io: Server, socket: Socket): void {
  socket.on(SOCKET_EVENTS.CODE_CHANGE, (payload: CodeChangePayload) => {
    const roomId = payload?.roomId || getSocketRoomId(socket);
    if (!roomId || !payload?.path || typeof payload.code !== 'string') return;
    const room = getRoom(roomId);
    const participant = room?.participants.get(socket.id);
    if (!room || !participant) return;
    if (!canParticipantEdit(participant)) {
      socket.emit(SOCKET_EVENTS.SERVER_ERROR, { message: 'You have read-only access in this room.' });
      return;
    }
    const result = updateRoomCode(roomId, payload.path, payload.code, participant);
    if (!result) return;
    io.to(roomId).emit(SOCKET_EVENTS.CODE_CHANGE, {
      path: result.file.path,
      code: result.file.content,
      socketId: socket.id,
      username: participant.username,
      lastModifiedAt: result.file.lastModifiedAt,
      lastModifiedBy: result.file.lastModifiedBy,
      lastModifiedSocketId: result.file.lastModifiedSocketId,
      version: result.file.version,
    });
    io.to(roomId).emit(SOCKET_EVENTS.ROOM_ACTIVITY, { activity: result.activity });
  });

  socket.on(SOCKET_EVENTS.FILE_CREATE, (payload: FileCreatePayload, callback?: (response: unknown) => void) => {
    const roomId = payload?.roomId || getSocketRoomId(socket);
    const room = roomId ? getRoom(roomId) : undefined;
    const participant = room?.participants.get(socket.id);
    if (!roomId || !participant || !payload?.file) return callback?.({ success: false, error: 'not-in-room' });
    if (!canParticipantEdit(participant)) return callback?.({ success: false, error: 'read-only' });
    const result = createRoomFile(roomId, payload.file, participant);
    if (!result) return callback?.({ success: false, error: 'invalid-or-duplicate-file' });
    io.to(roomId).emit(SOCKET_EVENTS.FILE_CREATE, { file: result.file, socketId: socket.id, username: participant.username });
    io.to(roomId).emit(SOCKET_EVENTS.ROOM_ACTIVITY, { activity: result.activity });
    callback?.({ success: true, file: result.file });
  });

  socket.on(SOCKET_EVENTS.FILE_DELETE, (payload: FileDeletePayload, callback?: (response: unknown) => void) => {
    const roomId = payload?.roomId || getSocketRoomId(socket);
    const room = roomId ? getRoom(roomId) : undefined;
    const participant = room?.participants.get(socket.id);
    if (!roomId || !participant || !payload?.path) return callback?.({ success: false, error: 'not-in-room' });
    if (!canParticipantEdit(participant)) return callback?.({ success: false, error: 'read-only' });
    const activity = deleteRoomFile(roomId, payload.path, participant);
    if (activity) {
      io.to(roomId).emit(SOCKET_EVENTS.FILE_DELETE, { path: activity.path, socketId: socket.id, username: participant.username });
      io.to(roomId).emit(SOCKET_EVENTS.ROOM_ACTIVITY, { activity });
    }
    callback?.({ success: Boolean(activity), error: activity ? undefined : 'file-not-found' });
  });

  socket.on(SOCKET_EVENTS.FILE_RENAME, (payload: FileRenamePayload, callback?: (response: unknown) => void) => {
    const roomId = payload?.roomId || getSocketRoomId(socket);
    const room = roomId ? getRoom(roomId) : undefined;
    const participant = room?.participants.get(socket.id);
    if (!roomId || !participant || !payload?.path || !payload?.newPath) return callback?.({ success: false, error: 'invalid-rename' });
    if (!canParticipantEdit(participant)) return callback?.({ success: false, error: 'read-only' });
    const result = renameRoomFile(roomId, payload.path, payload.newPath, participant);
    if (!result) return callback?.({ success: false, error: 'invalid-or-duplicate-file' });
    io.to(roomId).emit(SOCKET_EVENTS.FILE_RENAME, { previousPath: result.activity.previousPath, file: result.file, socketId: socket.id, username: participant.username });
    io.to(roomId).emit(SOCKET_EVENTS.ROOM_ACTIVITY, { activity: result.activity });
    callback?.({ success: true, file: result.file });
  });

  socket.on(SOCKET_EVENTS.CURSOR_UPDATE, (payload: CursorUpdatePayload) => {
    const roomId = payload?.roomId || getSocketRoomId(socket);
    if (!roomId || !payload?.cursor) return;
    const room = getRoom(roomId);
    if (!room?.participants.has(socket.id)) return;
    updateCursor(roomId, socket.id, payload.cursor);
    const participant = room.participants.get(socket.id);
    socket.to(roomId).emit(SOCKET_EVENTS.CURSOR_UPDATE, { socketId: socket.id, username: participant?.username, color: participant?.color, cursor: payload.cursor });
  });

  socket.on(SOCKET_EVENTS.RUN_CODE, async (payload: RunCodePayload) => {
    const roomId = payload?.roomId || getSocketRoomId(socket);
    if (!roomId || !payload?.path) return;
    const room = getRoom(roomId);
    if (!canParticipantEdit(room?.participants.get(socket.id))) {
      socket.emit(SOCKET_EVENTS.SERVER_ERROR, { message: 'You have read-only access and cannot run shared code.' });
      return;
    }
    const file = room.files.find((item) => item.path === payload.path);
    if (!file) return;
    const participant = room.participants.get(socket.id);
    const runningOutput = { stdout: 'Executing code…', stderr: '', code: 0, executionTime: 0, status: 'running' as const, runBy: participant?.username };
    updateRoomOutput(roomId, runningOutput);
    io.to(roomId).emit(SOCKET_EVENTS.CODE_OUTPUT, { output: runningOutput });
    try {
      const result = await executeCode({ language: file.language, code: file.content, fileName: file.path, stdin: payload.stdin, files: room.files.map((item) => ({ name: item.name, path: item.path, content: item.content })) });
      const output = { stdout: result.stdout || '', stderr: result.stderr || '', code: result.code, executionTime: result.executionTime, status: (result.code === 0 ? 'success' : 'error') as 'success' | 'error', runBy: participant?.username };
      updateRoomOutput(roomId, output);
      io.to(roomId).emit(SOCKET_EVENTS.CODE_OUTPUT, { output });
    } catch (error) {
      const output = { stdout: '', stderr: `Execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`, code: 1, executionTime: 0, status: 'error' as const, runBy: participant?.username };
      updateRoomOutput(roomId, output);
      io.to(roomId).emit(SOCKET_EVENTS.CODE_OUTPUT, { output });
    }
  });
}
