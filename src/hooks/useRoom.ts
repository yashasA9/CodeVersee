import { useCallback, useEffect, useRef, useState } from 'react';
import { useSocket } from './useSocket';
import {
  type CollaborationActivity,
  type CollaborationFile,
  type CollaborationAccess,
  type CollaborationMember,
  type ConnectionStatus,
  type Participant,
  type RemoteCursor,
  type RoomOutput,
  type RoomState,
  SOCKET_EVENTS,
} from '../types/collaboration';
import { throttle } from '../utils/debounce';

const SESSIONS_KEY = 'codeverse-room-sessions';
const ACTIVE_SESSION_KEY = 'codeverse-active-room';

interface RoomSession { roomId: string; username: string; hostToken?: string; memberId: string; memberToken: string }

interface UseRoomReturn {
  roomState: RoomState | null;
  participants: Participant[];
  participantCount: number;
  participantMax: number;
  remoteCursors: RemoteCursor[];
  lastFileRename: { previousPath: string; path: string } | null;
  connectionStatus: ConnectionStatus;
  error: string | null;
  isExecuting: boolean;
  isInRoom: boolean;
  createRoom: (username: string, password: string, files: CollaborationFile[]) => Promise<RoomState | null>;
  joinRoom: (roomId: string, username: string, password: string) => Promise<RoomState | null>;
  leaveRoom: () => void;
  terminateRoom: () => Promise<boolean>;
  setMemberAccess: (memberId: string, access: CollaborationAccess) => Promise<boolean>;
  removeMember: (memberId: string) => Promise<boolean>;
  emitFileChange: (path: string, code: string) => void;
  createFile: (file: CollaborationFile) => Promise<boolean>;
  deleteFile: (path: string) => Promise<boolean>;
  renameFile: (path: string, newPath: string) => Promise<CollaborationFile | null>;
  emitCursorUpdate: (cursor: RemoteCursor['cursor']) => void;
  runCode: (path: string) => void;
  clearError: () => void;
}

function saveSession(session: RoomSession) {
  const sessions = loadSessions();
  sessions[session.roomId] = {
    ...session,
    hostToken: session.hostToken ?? sessions[session.roomId]?.hostToken,
  };
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  localStorage.setItem(ACTIVE_SESSION_KEY, session.roomId);
  localStorage.setItem('codeverse-collab-username', session.username);
}

function loadSessions(): Record<string, RoomSession> {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function loadSession(roomId?: string): RoomSession | null {
  const targetRoomId = roomId?.toUpperCase() || localStorage.getItem(ACTIVE_SESSION_KEY);
  return targetRoomId ? loadSessions()[targetRoomId] ?? null : null;
}

function removeSession(roomId: string): void {
  const sessions = loadSessions();
  delete sessions[roomId];
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  if (localStorage.getItem(ACTIVE_SESSION_KEY) === roomId) localStorage.removeItem(ACTIVE_SESSION_KEY);
}

export function useRoom(initialRoomId?: string): UseRoomReturn {
  const { socket, status, emit, on } = useSocket();
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [participantCount, setParticipantCount] = useState(0);
  const [participantMax, setParticipantMax] = useState(0);
  const [remoteCursors, setRemoteCursors] = useState<RemoteCursor[]>([]);
  const [lastFileRename, setLastFileRename] = useState<{ previousPath: string; path: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const hasAttemptedRejoin = useRef(false);
  const suppressRejoin = useRef(false);
  const pendingFileChanges = useRef(new Map<string, { timer: ReturnType<typeof setTimeout>; roomId: string; code: string }>());

  const applyRoomState = useCallback((state: RoomState) => {
    const normalized = { ...state, activity: state.activity ?? [], members: state.members ?? [], chatHistory: state.chatHistory ?? [] };
    setRoomState(normalized);
    setParticipants(normalized.participants);
    setParticipantCount(normalized.participants.length);
    setParticipantMax(normalized.limits.maxParticipants);
  }, []);

  useEffect(() => {
    const appendActivity = (activity: CollaborationActivity) => {
      setRoomState((previous) => {
        if (!previous || previous.activity.some((item) => item.id === activity.id)) return previous;
        return {
          ...previous,
          activity: [...previous.activity, activity].slice(-previous.limits.maxActivityItems),
        };
      });
    };

    const cleanups = [
      on(SOCKET_EVENTS.ROOM_CREATED, (data) => applyRoomState(data as RoomState)),
      on(SOCKET_EVENTS.ROOM_JOINED, (data) => applyRoomState(data as RoomState)),
      on(SOCKET_EVENTS.ROOM_STATE, (data) => applyRoomState(data as RoomState)),
      on(SOCKET_EVENTS.PARTICIPANT_LIST, (data) => {
        const payload = data as { participants: Participant[]; members?: CollaborationMember[]; count: number; max: number };
        setParticipants(payload.participants);
        setParticipantCount(payload.count);
        setParticipantMax(payload.max);
        setRoomState((previous) => previous ? {
          ...previous,
          participants: payload.participants,
          members: payload.members ?? previous.members,
          hostConnected: payload.participants.some((participant) => participant.isHost),
          hostSocketId: payload.participants.find((participant) => participant.isHost)?.socketId || '',
        } : previous);
      }),
      on(SOCKET_EVENTS.CODE_CHANGE, (data) => {
        const payload = data as {
          path: string; code: string; lastModifiedAt?: string; lastModifiedBy?: string;
          lastModifiedSocketId?: string; version?: number;
        };
        setRoomState((previous) => previous ? {
          ...previous,
          files: previous.files.map((file) => file.path === payload.path ? {
            ...file,
            content: payload.code,
            lastModifiedAt: payload.lastModifiedAt,
            lastModifiedBy: payload.lastModifiedBy,
            lastModifiedSocketId: payload.lastModifiedSocketId,
            version: payload.version,
          } : file),
        } : previous);
      }),
      on(SOCKET_EVENTS.FILE_CREATE, (data) => {
        const { file } = data as { file: CollaborationFile };
        setRoomState((previous) => previous && !previous.files.some((item) => item.path === file.path)
          ? { ...previous, files: [...previous.files, file] }
          : previous);
      }),
      on(SOCKET_EVENTS.FILE_DELETE, (data) => {
        const { path } = data as { path: string };
        setRoomState((previous) => previous ? {
          ...previous,
          files: previous.files.filter((file) => file.path !== path),
        } : previous);
        setRemoteCursors((previous) => previous.filter((item) => item.cursor.filePath !== path));
        setParticipants((previous) => previous.map((participant) => participant.cursor?.filePath === path ? { ...participant, cursor: undefined } : participant));
      }),
      on(SOCKET_EVENTS.FILE_RENAME, (data) => {
        const { previousPath, file } = data as { previousPath: string; file: CollaborationFile };
        setRoomState((previous) => previous ? {
          ...previous,
          files: previous.files.map((item) => item.path === previousPath ? file : item),
        } : previous);
        setRemoteCursors((previous) => previous.map((item) => item.cursor.filePath === previousPath
          ? { ...item, cursor: { ...item.cursor, filePath: file.path } }
          : item));
        setParticipants((previous) => previous.map((participant) => participant.cursor?.filePath === previousPath
          ? { ...participant, cursor: { ...participant.cursor, filePath: file.path } }
          : participant));
        setLastFileRename({ previousPath, path: file.path });
      }),
      on(SOCKET_EVENTS.ROOM_ACTIVITY, (data) => appendActivity((data as { activity: CollaborationActivity }).activity)),
      on(SOCKET_EVENTS.CURSOR_UPDATE, (data) => {
        const payload = data as RemoteCursor;
        if (payload.socketId === socket.id) return;
        setRemoteCursors((previous) => [...previous.filter((item) => item.socketId !== payload.socketId), payload]);
        setParticipants((previous) => previous.map((participant) => participant.socketId === payload.socketId ? { ...participant, cursor: payload.cursor } : participant));
        setRoomState((previous) => previous ? { ...previous, participants: previous.participants.map((participant) => participant.socketId === payload.socketId ? { ...participant, cursor: payload.cursor } : participant) } : previous);
      }),
      on(SOCKET_EVENTS.USER_LEFT, (data) => {
        const { socketId } = data as { socketId: string };
        setRemoteCursors((previous) => previous.filter((item) => item.socketId !== socketId));
      }),
      on(SOCKET_EVENTS.CODE_OUTPUT, (data) => {
        const { output } = data as { output: RoomOutput };
        setRoomState((previous) => previous ? { ...previous, output } : previous);
        setIsExecuting(output.status === 'running');
      }),
      on(SOCKET_EVENTS.ROOM_FULL, () => setError('Room is full.')),
      on(SOCKET_EVENTS.ROOM_NOT_FOUND, () => setError('Room not found. Check the Room ID.')),
      on(SOCKET_EVENTS.DUPLICATE_USERNAME, () => setError('That username is already in this room.')),
      on(SOCKET_EVENTS.SERVER_ERROR, (data) => setError((data as { message?: string }).message || 'Collaboration server error.')),
      on(SOCKET_EVENTS.ROOM_TERMINATED, (data) => {
        const payload = data as { roomId: string; terminatedBy?: string };
        removeSession(payload.roomId);
        setRoomState(null);
        setParticipants([]);
        setParticipantCount(0);
        setParticipantMax(0);
        setRemoteCursors([]);
        setError(`Room ${payload.roomId} was terminated by ${payload.terminatedBy || 'the host'}.`);
        suppressRejoin.current = true;
      }),
      on(SOCKET_EVENTS.MEMBER_ACCESS_UPDATED, (data) => {
        const payload = data as { memberId: string; access: CollaborationAccess };
        setParticipants((previous) => previous.map((participant) => participant.memberId === payload.memberId ? { ...participant, access: payload.access } : participant));
        setRoomState((previous) => previous ? {
          ...previous,
          participants: previous.participants.map((participant) => participant.memberId === payload.memberId ? { ...participant, access: payload.access } : participant),
          members: previous.members.map((member) => member.id === payload.memberId ? { ...member, access: payload.access } : member),
        } : previous);
      }),
      on(SOCKET_EVENTS.MEMBER_REMOVED, (data) => {
        const session = loadSession(initialRoomId);
        if (session) removeSession(session.roomId);
        setRoomState(null);
        setParticipants([]);
        setParticipantCount(0);
        setRemoteCursors([]);
        setError((data as { message?: string }).message || 'You were removed from the room.');
        suppressRejoin.current = true;
      }),
    ];
    return () => cleanups.forEach((cleanup) => cleanup());
  }, [on, socket.id, applyRoomState, initialRoomId]);

  useEffect(() => {
    if (status !== 'connected' || hasAttemptedRejoin.current || suppressRejoin.current) return;
    const session = loadSession(initialRoomId);
    if (session) {
      hasAttemptedRejoin.current = true;
      emit(SOCKET_EVENTS.REJOIN_ROOM, session, (response) => {
        const state = response as RoomState & { success?: boolean };
        if (state.success && state.roomId) applyRoomState(state);
      });
    }
  }, [status, emit, initialRoomId, applyRoomState]);

  const createRoom = useCallback((username: string, password: string, files: CollaborationFile[]) => new Promise<RoomState | null>((resolve) => {
    setError(null);
    emit(SOCKET_EVENTS.CREATE_ROOM, { username, password, files }, (response) => {
      const state = response as RoomState & { success?: boolean; error?: string; hostToken?: string; memberId?: string; memberToken?: string };
      if (state.success && state.roomId && state.memberId && state.memberToken) {
        saveSession({ roomId: state.roomId, username, hostToken: state.hostToken, memberId: state.memberId, memberToken: state.memberToken });
        suppressRejoin.current = false;
        hasAttemptedRejoin.current = false;
        applyRoomState(state);
        resolve(state);
      } else {
        setError(roomErrorMessage(state.error, 'Unable to create the collaboration room.'));
        resolve(null);
      }
    });
  }), [emit, applyRoomState]);

  const joinRoom = useCallback((roomId: string, username: string, password: string) => new Promise<RoomState | null>((resolve) => {
    setError(null);
    const savedIdentity = loadSession(roomId);
    if (savedIdentity && savedIdentity.username.toLowerCase() === username.trim().toLowerCase()) {
      emit(SOCKET_EVENTS.REJOIN_ROOM, savedIdentity, (response) => {
        const state = response as RoomState & { success?: boolean; error?: string };
        if (state.success && state.roomId) {
          saveSession(savedIdentity);
          suppressRejoin.current = false;
          hasAttemptedRejoin.current = false;
          applyRoomState(state);
          resolve(state);
        } else {
          removeSession(savedIdentity.roomId);
          setError('Your saved login was revoked or expired. Join again with the room password.');
          resolve(null);
        }
      });
      return;
    }
    emit(SOCKET_EVENTS.JOIN_ROOM, { roomId: roomId.toUpperCase(), username, password }, (response) => {
      const state = response as RoomState & { success?: boolean; error?: string; memberId?: string; memberToken?: string };
      if (state.success && state.roomId && state.memberId && state.memberToken) {
        saveSession({ roomId: state.roomId, username, memberId: state.memberId, memberToken: state.memberToken });
        suppressRejoin.current = false;
        hasAttemptedRejoin.current = false;
        applyRoomState(state);
        resolve(state);
      } else {
        setError(roomErrorMessage(state.error, 'Unable to join the collaboration room.'));
        resolve(null);
      }
    });
  }), [emit, applyRoomState]);

  const leaveRoom = useCallback(() => {
    for (const [path, pending] of pendingFileChanges.current) {
      clearTimeout(pending.timer);
      emit(SOCKET_EVENTS.CODE_CHANGE, { roomId: pending.roomId, path, code: pending.code });
    }
    pendingFileChanges.current.clear();
    emit(SOCKET_EVENTS.LEAVE_ROOM);
    setRoomState(null);
    setParticipants([]);
    setParticipantCount(0);
    setParticipantMax(0);
    setRemoteCursors([]);
    setLastFileRename(null);
    hasAttemptedRejoin.current = false;
    suppressRejoin.current = true;
  }, [emit]);

  const terminateRoom = useCallback(() => new Promise<boolean>((resolve) => {
    if (!roomState) return resolve(false);
    const session = loadSession(roomState.roomId);
    if (!session?.hostToken) {
      setError('The private host credential is unavailable in this browser.');
      return resolve(false);
    }
    emit(SOCKET_EVENTS.TERMINATE_ROOM, {
      roomId: roomState.roomId,
      hostToken: session.hostToken,
    }, (response) => {
      const result = response as { success?: boolean; error?: string };
      if (!result.success) {
        setError(result.error === 'host-only' ? 'Only the original host can terminate this room.' : 'Unable to terminate the room.');
      }
      resolve(Boolean(result.success));
    });
  }), [roomState, emit]);

  const setMemberAccess = useCallback((memberId: string, access: CollaborationAccess) => new Promise<boolean>((resolve) => {
    if (!roomState) return resolve(false);
    emit(SOCKET_EVENTS.SET_MEMBER_ACCESS, { roomId: roomState.roomId, memberId, access }, (response) => {
      const result = response as { success?: boolean; error?: string };
      if (!result.success) setError(result.error === 'host-only' ? 'Only the host can change collaborator access.' : 'Unable to update collaborator access.');
      resolve(Boolean(result.success));
    });
  }), [roomState, emit]);

  const removeMember = useCallback((memberId: string) => new Promise<boolean>((resolve) => {
    if (!roomState) return resolve(false);
    emit(SOCKET_EVENTS.REMOVE_MEMBER, { roomId: roomState.roomId, memberId }, (response) => {
      const result = response as { success?: boolean; error?: string };
      if (!result.success) setError(result.error === 'host-only' ? 'Only the host can remove collaborators.' : 'Unable to remove collaborator.');
      resolve(Boolean(result.success));
    });
  }), [roomState, emit]);

  const emitFileChange = useCallback((path: string, code: string) => {
    if (!roomState) return;
    const self = participants.find((participant) => participant.socketId === socket.id);
    setRoomState((previous) => previous ? {
      ...previous,
      files: previous.files.map((file) => file.path === path ? {
        ...file,
        content: code,
        lastModifiedAt: new Date().toISOString(),
        lastModifiedBy: self?.username || file.lastModifiedBy,
        lastModifiedSocketId: socket.id,
      } : file),
    } : previous);
    const existing = pendingFileChanges.current.get(path);
    if (existing) clearTimeout(existing.timer);
    const timer = setTimeout(() => {
      emit(SOCKET_EVENTS.CODE_CHANGE, { roomId: roomState.roomId, path, code });
      pendingFileChanges.current.delete(path);
    }, 120);
    pendingFileChanges.current.set(path, { timer, roomId: roomState.roomId, code });
  }, [roomState, participants, socket.id, emit]);

  const throttledCursor = useRef(throttle((roomId: string, cursor: RemoteCursor['cursor']) => {
    emit(SOCKET_EVENTS.CURSOR_UPDATE, { roomId, cursor });
  }, 50)).current;

  const emitCursorUpdate = useCallback((cursor: RemoteCursor['cursor']) => {
    if (!roomState) return;
    setParticipants((previous) => previous.map((participant) => participant.socketId === socket.id ? { ...participant, cursor } : participant));
    setRoomState((previous) => previous ? { ...previous, participants: previous.participants.map((participant) => participant.socketId === socket.id ? { ...participant, cursor } : participant) } : previous);
    throttledCursor(roomState.roomId, cursor);
  }, [roomState, throttledCursor, socket.id]);

  const createFile = useCallback((file: CollaborationFile) => new Promise<boolean>((resolve) => {
    if (!roomState) return resolve(false);
    emit(SOCKET_EVENTS.FILE_CREATE, { roomId: roomState.roomId, file }, (response) => {
      const result = response as { success?: boolean; error?: string };
      if (!result.success) setError(result.error || 'Unable to create the shared file.');
      resolve(Boolean(result.success));
    });
  }), [roomState, emit]);

  const deleteFile = useCallback((path: string) => new Promise<boolean>((resolve) => {
    if (!roomState) return resolve(false);
    emit(SOCKET_EVENTS.FILE_DELETE, { roomId: roomState.roomId, path }, (response) => {
      const result = response as { success?: boolean; error?: string };
      if (!result.success) setError(result.error || 'Unable to delete the shared file.');
      resolve(Boolean(result.success));
    });
  }), [roomState, emit]);

  const renameFile = useCallback((path: string, newPath: string) => new Promise<CollaborationFile | null>((resolve) => {
    if (!roomState) return resolve(null);
    const pending = pendingFileChanges.current.get(path);
    if (pending) {
      clearTimeout(pending.timer);
      emit(SOCKET_EVENTS.CODE_CHANGE, { roomId: pending.roomId, path, code: pending.code });
      pendingFileChanges.current.delete(path);
    }
    emit(SOCKET_EVENTS.FILE_RENAME, { roomId: roomState.roomId, path, newPath }, (response) => {
      const result = response as { success?: boolean; error?: string; file?: CollaborationFile };
      if (!result.success) setError(result.error || 'Unable to rename the shared file.');
      resolve(result.success && result.file ? result.file : null);
    });
  }), [roomState, emit]);

  const runCode = useCallback((path: string) => {
    if (roomState) {
      setIsExecuting(true);
      emit(SOCKET_EVENTS.RUN_CODE, { roomId: roomState.roomId, path });
    }
  }, [roomState, emit]);

  const clearError = useCallback(() => setError(null), []);

  return {
    roomState,
    participants,
    participantCount,
    participantMax,
    remoteCursors,
    lastFileRename,
    connectionStatus: status,
    error,
    isExecuting,
    isInRoom: Boolean(roomState),
    createRoom,
    joinRoom,
    leaveRoom,
    terminateRoom,
    setMemberAccess,
    removeMember,
    emitFileChange,
    createFile,
    deleteFile,
    renameFile,
    emitCursorUpdate,
    runCode,
    clearError,
  };
}

function roomErrorMessage(error: string | undefined, fallback: string): string {
  if (error === 'invalid-password') return 'Incorrect room password.';
  if (error === 'duplicate-username') return 'That username already belongs to a room member. Your saved login will reconnect automatically when available.';
  if (error === 'invalid-credentials') return 'Enter a username and a password that meets the room security requirements.';
  if (error === 'room-full') return 'Room is full.';
  if (error === 'room-not-found') return 'Room not found. Check the Room ID.';
  return error && error !== 'server-error' ? error : fallback;
}
