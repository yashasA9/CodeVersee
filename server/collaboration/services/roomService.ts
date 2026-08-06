import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import { DEFAULT_OUTPUT } from '../constants';
import { collaborationConfig } from '../../config';
import { ChatMessage, CollaborationAccess, CollaborationActivity, CollaborationActivityType, Participant, Room, RoomFile, RoomMember } from '../types';
import { generateRoomId } from '../utils/roomId';
import { getParticipantColor } from '../utils/participantColors';

const rooms = new Map<string, Room>();
type ActivityActor = Pick<Participant, 'socketId' | 'username'>;
let persistTimer: ReturnType<typeof setTimeout> | undefined;
let persistQueue = Promise.resolve();

interface PersistedRoom {
  id: string;
  hostUsername: string;
  hostTokenHash: string;
  passwordHash: string;
  members: RoomMember[];
  files: RoomFile[];
  output: Room['output'];
  chatHistory: ChatMessage[];
  activity: CollaborationActivity[];
  createdAt: number;
}

function createSystemMessage(text: string): ChatMessage {
  return {
    id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    username: 'System',
    message: text,
    timestamp: new Date().toISOString(),
    type: 'system',
  };
}

function normalizeUsername(username: string): string {
  return username.trim();
}

function isDuplicateUsername(room: Room, username: string, excludeMemberId?: string): boolean {
  const normalized = normalizeUsername(username).toLowerCase();
  for (const [memberId, member] of room.members) {
    if (excludeMemberId && memberId === excludeMemberId) continue;
    if (member.username.toLowerCase() === normalized) return true;
  }
  return false;
}

export function getRoom(roomId: string): Room | undefined {
  return rooms.get(roomId.toUpperCase());
}

export function getAllRooms(): Map<string, Room> {
  return rooms;
}

export function createRoom(hostSocketId: string, username: string, password: string, files: RoomFile[] = []): { room: Room; hostToken: string; memberId: string; memberToken: string } {
  let roomId = generateRoomId();
  while (rooms.has(roomId)) {
    roomId = generateRoomId();
  }

  const hostToken = randomBytes(32).toString('base64url');
  const memberId = randomBytes(12).toString('base64url');
  const memberToken = randomBytes(32).toString('base64url');
  const now = new Date().toISOString();
  const member: RoomMember = {
    id: memberId,
    username: normalizeUsername(username),
    tokenHash: hashToken(memberToken),
    access: 'edit',
    isHost: true,
    joinedAt: now,
    lastSeenAt: now,
  };
  const participant: Participant = {
    socketId: hostSocketId,
    memberId,
    username: member.username,
    color: getParticipantColor(0),
    isHost: true,
    isOnline: true,
    access: 'edit',
  };

  const room: Room = {
    id: roomId,
    hostSocketId,
    hostUsername: participant.username,
    hostTokenHash: hashHostToken(hostToken),
    passwordHash: hashPassword(password),
    members: new Map([[memberId, member]]),
    files: sanitizeWorkspaceFiles(files, participant),
    output: { ...DEFAULT_OUTPUT },
    chatHistory: [],
    cursors: new Map(),
    participants: new Map([[hostSocketId, participant]]),
    activity: [],
    createdAt: Date.now(),
  };

  appendActivity(room, 'project-shared', participant, '/', `Shared a project with ${room.files.length} file${room.files.length === 1 ? '' : 's'}.`);

  rooms.set(roomId, room);
  schedulePersistRooms();
  return { room, hostToken, memberId, memberToken };
}

export function joinRoom(
  roomId: string,
  socketId: string,
  username: string,
  password: string,
): { success: true; room: Room; participant: Participant; memberId: string; memberToken: string } | { success: false; error: string } {
  const room = getRoom(roomId);
  if (!room) {
    return { success: false, error: 'room-not-found' };
  }

  if (!validatePassword(room.passwordHash, password)) {
    return { success: false, error: 'invalid-password' };
  }

  const trimmedUsername = normalizeUsername(username);
  if (!trimmedUsername) {
    return { success: false, error: 'invalid-username' };
  }

  if (trimmedUsername.toLowerCase() === room.hostUsername.toLowerCase()) {
    return { success: false, error: 'host-credential-required' };
  }

  if (isDuplicateUsername(room, trimmedUsername)) {
    return { success: false, error: 'duplicate-username' };
  }

  if (room.participants.size >= collaborationConfig.maxParticipants) {
    return { success: false, error: 'room-full' };
  }

  const memberId = randomBytes(12).toString('base64url');
  const memberToken = randomBytes(32).toString('base64url');
  const now = new Date().toISOString();
  const member: RoomMember = {
    id: memberId,
    username: trimmedUsername,
    tokenHash: hashToken(memberToken),
    access: 'edit',
    isHost: false,
    joinedAt: now,
    lastSeenAt: now,
  };
  const participant: Participant = {
    socketId,
    memberId,
    username: trimmedUsername,
    color: getParticipantColor(room.participants.size),
    isHost: false,
    isOnline: true,
    access: member.access,
  };

  room.members.set(memberId, member);
  room.participants.set(socketId, participant);
  schedulePersistRooms();
  return { success: true, room, participant, memberId, memberToken };
}

export function rejoinRoom(
  roomId: string,
  socketId: string,
  username?: string,
  hostToken?: string,
  memberId?: string,
  memberToken?: string,
): { success: true; room: Room; participant: Participant } | { success: false; error: string } {
  const room = getRoom(roomId);
  if (!room) {
    return { success: false, error: 'room-not-found' };
  }

  const isHost = validateHostToken(room, hostToken);
  let member = memberId ? room.members.get(memberId) : undefined;
  if (isHost) {
    member = Array.from(room.members.values()).find((item) => item.isHost);
    if (!member) return { success: false, error: 'identity-not-found' };
    for (const [existingSocketId, existingParticipant] of room.participants) {
      if (existingParticipant.isHost) {
        room.participants.delete(existingSocketId);
        room.cursors.delete(existingSocketId);
      }
    }
    const participant: Participant = {
      socketId,
      memberId: member.id,
      username: member.username,
      color: getParticipantColor(0),
      isHost: true,
      isOnline: true,
      access: 'edit',
    };
    room.participants.set(socketId, participant);
    room.hostSocketId = socketId;
    member.lastSeenAt = new Date().toISOString();
    return { success: true, room, participant };
  }

  if (!member || !memberToken || !validateToken(member.tokenHash, memberToken)) {
    return { success: false, error: 'identity-invalid' };
  }
  if (room.participants.size >= collaborationConfig.maxParticipants && !Array.from(room.participants.values()).some((item) => item.memberId === member!.id)) {
    return { success: false, error: 'room-full' };
  }
  for (const [existingSocketId, existingParticipant] of room.participants) {
    if (existingParticipant.memberId === member.id) {
      room.participants.delete(existingSocketId);
      room.cursors.delete(existingSocketId);
    }
  }
  member.lastSeenAt = new Date().toISOString();
  const participant: Participant = {
    socketId,
    memberId: member.id,
    username: member.username,
    color: getParticipantColor(room.participants.size),
    isHost: member.isHost,
    isOnline: true,
    access: member.access,
  };
  room.participants.set(socketId, participant);
  return { success: true, room, participant };
}

export function leaveRoom(roomId: string, socketId: string): {
  room: Room | null;
  participant: Participant | null;
  systemMessage: ChatMessage | null;
  newHostSocketId: string | null;
} {
  const room = getRoom(roomId);
  if (!room) {
    return { room: null, participant: null, systemMessage: null, newHostSocketId: null };
  }

  const participant = room.participants.get(socketId) ?? null;
  if (!participant) {
    return { room, participant: null, systemMessage: null, newHostSocketId: null };
  }

  room.participants.delete(socketId);
  room.cursors.delete(socketId);
  const member = room.members.get(participant.memberId);
  if (member) member.lastSeenAt = new Date().toISOString();

  const newHostSocketId: string | null = null;
  if (participant.isHost) room.hostSocketId = '';

  let systemMessage: ChatMessage | null = null;
  systemMessage = createSystemMessage(`${participant.username} left the room`);
  room.chatHistory.push(systemMessage);
  schedulePersistRooms();

  return { room, participant, systemMessage, newHostSocketId };
}

export function terminateRoom(
  roomId: string,
  socketId: string,
  hostToken?: string,
): { success: true; room: Room; participantSocketIds: string[] } | { success: false; error: string } {
  const room = getRoom(roomId);
  if (!room) return { success: false, error: 'room-not-found' };
  const participant = room.participants.get(socketId);
  if (!participant?.isHost || !validateHostToken(room, hostToken)) {
    return { success: false, error: 'host-only' };
  }
  const participantSocketIds = [...room.participants.keys()];
  rooms.delete(room.id);
  schedulePersistRooms();
  return { success: true, room, participantSocketIds };
}

export function getParticipantsList(room: Room): Participant[] {
  return Array.from(room.participants.values());
}

export function getRoomMembersList(room: Room) {
  return Array.from(room.members.values()).map((member) => ({
    id: member.id,
    username: member.username,
    access: member.access,
    isHost: member.isHost,
    joinedAt: member.joinedAt,
    lastSeenAt: member.lastSeenAt,
    isOnline: Array.from(room.participants.values()).some((participant) => participant.memberId === member.id),
  }));
}

export function canParticipantEdit(participant: Participant | undefined): boolean {
  return Boolean(participant && (participant.isHost || participant.access === 'edit'));
}

export function setMemberAccess(
  roomId: string,
  actorSocketId: string,
  memberId: string,
  access: CollaborationAccess,
): { success: true; room: Room; member: RoomMember; participant?: Participant } | { success: false; error: string } {
  const room = getRoom(roomId);
  if (!room) return { success: false, error: 'room-not-found' };
  const actor = room.participants.get(actorSocketId);
  if (!actor?.isHost) return { success: false, error: 'host-only' };
  const member = room.members.get(memberId);
  if (!member || member.isHost) return { success: false, error: 'invalid-member' };
  if (access !== 'edit' && access !== 'read') return { success: false, error: 'invalid-access' };
  member.access = access;
  member.lastSeenAt = new Date().toISOString();
  const participant = Array.from(room.participants.values()).find((item) => item.memberId === memberId);
  if (participant) participant.access = access;
  schedulePersistRooms();
  return { success: true, room, member, participant };
}

export function removeRoomMember(
  roomId: string,
  actorSocketId: string,
  memberId: string,
): { success: true; room: Room; member: RoomMember; targetSocketId?: string; systemMessage: ChatMessage } | { success: false; error: string } {
  const room = getRoom(roomId);
  if (!room) return { success: false, error: 'room-not-found' };
  const actor = room.participants.get(actorSocketId);
  if (!actor?.isHost) return { success: false, error: 'host-only' };
  const member = room.members.get(memberId);
  if (!member || member.isHost) return { success: false, error: 'invalid-member' };
  const onlineEntry = Array.from(room.participants.entries()).find(([, participant]) => participant.memberId === memberId);
  if (onlineEntry) {
    room.participants.delete(onlineEntry[0]);
    room.cursors.delete(onlineEntry[0]);
  }
  room.members.delete(memberId);
  const systemMessage = createSystemMessage(`${member.username} was removed by the host`);
  room.chatHistory.push(systemMessage);
  schedulePersistRooms();
  return { success: true, room, member, targetSocketId: onlineEntry?.[0], systemMessage };
}

export function updateRoomCode(roomId: string, path: string, code: string, actor: ActivityActor): { file: RoomFile; activity: CollaborationActivity } | null {
  const room = getRoom(roomId);
  if (!room) return null;
  const file = room.files.find((item) => item.path === normalizePath(path));
  if (!file || file.content === code || Buffer.byteLength(code, 'utf8') > collaborationConfig.maxFileBytes) return null;
  const change = describeCodeChange(file.content, code);
  const timestamp = new Date().toISOString();
  file.content = code;
  file.lastModifiedAt = timestamp;
  file.lastModifiedBy = actor.username;
  file.lastModifiedSocketId = actor.socketId;
  file.version = (file.version ?? 0) + 1;
  const activity = appendActivity(room, 'code-change', actor, file.path, change.summary, {
    ...change,
    version: file.version,
    timestamp,
  });
  schedulePersistRooms();
  return { file, activity };
}

export function createRoomFile(roomId: string, input: RoomFile, actor: ActivityActor): { file: RoomFile; activity: CollaborationActivity } | null {
  const room = getRoom(roomId);
  if (!room || room.files.length >= collaborationConfig.maxFiles) return null;
  const [file] = sanitizeWorkspaceFiles([input], actor);
  if (!file || room.files.some((item) => item.path === file.path)) return null;
  room.files.push(file);
  const activity = appendActivity(room, 'file-create', actor, file.path, `Created ${file.path}.`, { version: file.version });
  schedulePersistRooms();
  return { file, activity };
}

export function deleteRoomFile(roomId: string, path: string, actor: ActivityActor): CollaborationActivity | null {
  const room = getRoom(roomId);
  if (!room) return null;
  const normalized = normalizePath(path);
  const existing = room.files.find((file) => file.path === normalized);
  if (!existing) return null;
  const next = room.files.filter((file) => file.path !== normalized);
  room.files = next;
  for (const [socketId, cursor] of room.cursors) {
    if (cursor.filePath === normalized) {
      room.cursors.delete(socketId);
      const participant = room.participants.get(socketId);
      if (participant) delete participant.cursor;
    }
  }
  const activity = appendActivity(room, 'file-delete', actor, normalized, `Deleted ${normalized}.`, { version: existing.version });
  schedulePersistRooms();
  return activity;
}

export function renameRoomFile(roomId: string, path: string, newPath: string, actor: ActivityActor): { file: RoomFile; activity: CollaborationActivity } | null {
  const room = getRoom(roomId);
  if (!room) return null;
  const normalized = normalizePath(path);
  const nextPath = normalizePath(newPath);
  if (nextPath === '/' || nextPath.includes('..') || room.files.some((file) => file.path === nextPath)) return null;
  const file = room.files.find((item) => item.path === normalized);
  if (!file) return null;
  const timestamp = new Date().toISOString();
  file.path = nextPath;
  file.name = nextPath.split('/').pop() || file.name;
  file.language = languageForPath(nextPath);
  file.lastModifiedAt = timestamp;
  file.lastModifiedBy = actor.username;
  file.lastModifiedSocketId = actor.socketId;
  file.version = (file.version ?? 0) + 1;
  for (const [socketId, cursor] of room.cursors) {
    if (cursor.filePath === normalized) {
      const nextCursor = { ...cursor, filePath: nextPath };
      room.cursors.set(socketId, nextCursor);
      const participant = room.participants.get(socketId);
      if (participant) participant.cursor = nextCursor;
    }
  }
  const activity = appendActivity(room, 'file-rename', actor, nextPath, `Renamed ${normalized} to ${nextPath}.`, {
    previousPath: normalized,
    version: file.version,
    timestamp,
  });
  schedulePersistRooms();
  return { file, activity };
}

export function updateRoomOutput(
  roomId: string,
  output: Room['output'],
): boolean {
  const room = getRoom(roomId);
  if (!room) return false;
  room.output = output;
  schedulePersistRooms();
  return true;
}

export function updateCursor(
  roomId: string,
  socketId: string,
  cursor: Room['cursors'] extends Map<string, infer C> ? C : never,
): boolean {
  const room = getRoom(roomId);
  if (!room || !room.participants.has(socketId)) return false;
  room.cursors.set(socketId, cursor);

  const participant = room.participants.get(socketId);
  if (participant) {
    participant.cursor = cursor;
  }
  return true;
}

export function addChatMessage(
  roomId: string,
  username: string,
  message: string,
): ChatMessage | null {
  const room = getRoom(roomId);
  if (!room) return null;

  const chatMessage: ChatMessage = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    username,
    message: message.trim(),
    timestamp: new Date().toISOString(),
    type: 'user',
  };

  room.chatHistory.push(chatMessage);
  schedulePersistRooms();
  return chatMessage;
}

export function addJoinSystemMessage(room: Room, username: string): ChatMessage {
  const systemMessage = createSystemMessage(`${username} joined the room`);
  room.chatHistory.push(systemMessage);
  schedulePersistRooms();
  return systemMessage;
}

export function serializeRoomState(room: Room) {
  return {
    roomId: room.id,
    files: room.files,
    activity: room.activity,
    output: room.output,
    chatHistory: room.chatHistory,
    hostSocketId: room.hostSocketId,
    hostUsername: room.hostUsername,
    hostConnected: Array.from(room.participants.values()).some((participant) => participant.isHost),
    participants: getParticipantsList(room),
    members: getRoomMembersList(room),
    cursors: Object.fromEntries(room.cursors),
    limits: {
      maxParticipants: collaborationConfig.maxParticipants,
      maxChatMessageLength: collaborationConfig.maxChatMessageLength,
      maxFiles: collaborationConfig.maxFiles,
      maxFileBytes: collaborationConfig.maxFileBytes,
      maxActivityItems: collaborationConfig.maxActivityItems,
    },
  };
}

function sanitizeWorkspaceFiles(files: RoomFile[], actor: ActivityActor): RoomFile[] {
  const seen = new Set<string>();
  return files.slice(0, collaborationConfig.maxFiles).flatMap((input) => {
    const path = normalizePath(input.path || input.name);
    if (path === '/' || path.includes('..') || seen.has(path) || Buffer.byteLength(input.content || '', 'utf8') > collaborationConfig.maxFileBytes) return [];
    seen.add(path);
    const timestamp = new Date().toISOString();
    return [{
      path,
      name: path.split('/').pop() || input.name,
      content: input.content || '',
      language: input.language || languageForPath(path),
      createdAt: timestamp,
      createdBy: actor.username,
      lastModifiedAt: timestamp,
      lastModifiedBy: actor.username,
      lastModifiedSocketId: actor.socketId,
      version: 1,
    }];
  });
}

function appendActivity(
  room: Room,
  type: CollaborationActivityType,
  actor: ActivityActor,
  path: string,
  summary: string,
  details: Partial<CollaborationActivity> = {},
): CollaborationActivity {
  const activity: CollaborationActivity = {
    id: `activity-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    username: actor.username,
    socketId: actor.socketId,
    timestamp: details.timestamp || new Date().toISOString(),
    path,
    summary,
    ...details,
  };
  room.activity.push(activity);
  if (room.activity.length > collaborationConfig.maxActivityItems) {
    room.activity.splice(0, room.activity.length - collaborationConfig.maxActivityItems);
  }
  return activity;
}

function describeCodeChange(previous: string, next: string): Pick<CollaborationActivity, 'summary' | 'lineStart' | 'lineEnd' | 'addedLines' | 'removedLines' | 'beforeSnippet' | 'afterSnippet'> {
  const oldLines = previous ? previous.split('\n') : [];
  const newLines = next ? next.split('\n') : [];
  let prefix = 0;
  while (prefix < oldLines.length && prefix < newLines.length && oldLines[prefix] === newLines[prefix]) prefix += 1;
  let oldSuffix = oldLines.length - 1;
  let newSuffix = newLines.length - 1;
  while (oldSuffix >= prefix && newSuffix >= prefix && oldLines[oldSuffix] === newLines[newSuffix]) {
    oldSuffix -= 1;
    newSuffix -= 1;
  }
  const removedLines = Math.max(0, oldSuffix - prefix + 1);
  const addedLines = Math.max(0, newSuffix - prefix + 1);
  const lineStart = prefix + 1;
  const lineEnd = Math.max(lineStart, prefix + Math.max(addedLines, 1));
  const beforeSnippet = oldLines.slice(prefix, oldSuffix + 1).join('\n').slice(0, collaborationConfig.activitySnippetChars);
  const afterSnippet = newLines.slice(prefix, newSuffix + 1).join('\n').slice(0, collaborationConfig.activitySnippetChars);
  const changeParts = [
    addedLines ? `+${addedLines}` : '',
    removedLines ? `-${removedLines}` : '',
  ].filter(Boolean).join(' / ');
  return {
    lineStart,
    lineEnd,
    addedLines,
    removedLines,
    beforeSnippet,
    afterSnippet,
    summary: `Edited lines ${lineStart}${lineEnd === lineStart ? '' : `–${lineEnd}`} (${changeParts || 'content changed'}).`,
  };
}

function languageForPath(path: string): RoomFile['language'] {
  const extension = path.split('.').pop()?.toLowerCase();
  if (extension === 'py') return 'python';
  if (['js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx'].includes(extension || '')) return 'javascript';
  if (extension === 'c' || extension === 'h') return 'c';
  if (['cpp', 'cc', 'cxx', 'hpp'].includes(extension || '')) return 'cpp';
  if (extension === 'java') return 'java';
  if (extension === 'go') return 'go';
  if (extension === 'rs') return 'rust';
  if (extension === 'html' || extension === 'htm') return 'html';
  if (extension === 'css') return 'css';
  if (extension === 'json') return 'json';
  if (extension === 'md') return 'markdown';
  return 'plaintext';
}

function normalizePath(value: string): string {
  return `/${String(value || '').replace(/\\/g, '/').replace(/^\/+/, '')}`;
}

export function findRoomBySocketId(socketId: string): Room | undefined {
  for (const room of rooms.values()) {
    if (room.participants.has(socketId)) {
      return room;
    }
  }
  return undefined;
}

export function cleanupEmptyRooms(): void {
  // Rooms intentionally remain available until their host terminates them.
}

export async function loadPersistedRooms(): Promise<void> {
  try {
    const raw = await fs.readFile(collaborationConfig.roomsFile, 'utf8');
    const parsed = JSON.parse(raw) as { rooms?: PersistedRoom[] };
    for (const saved of parsed.rooms ?? []) {
      if (!saved?.id || !saved.hostUsername || !saved.hostTokenHash || !saved.passwordHash || !Array.isArray(saved.members) || !Array.isArray(saved.files)) continue;
      rooms.set(saved.id.toUpperCase(), {
        id: saved.id.toUpperCase(),
        hostSocketId: '',
        hostUsername: saved.hostUsername,
        hostTokenHash: saved.hostTokenHash,
        passwordHash: saved.passwordHash,
        members: new Map((saved.members ?? []).map((member) => [member.id, member])),
        files: saved.files,
        output: saved.output ?? { ...DEFAULT_OUTPUT },
        chatHistory: Array.isArray(saved.chatHistory) ? saved.chatHistory : [],
        cursors: new Map(),
        participants: new Map(),
        activity: Array.isArray(saved.activity) ? saved.activity : [],
        createdAt: Number(saved.createdAt) || Date.now(),
      });
    }
    console.log(`[Collaboration] Restored ${rooms.size} persistent room${rooms.size === 1 ? '' : 's'}.`);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.error('[Collaboration] Unable to load persistent rooms:', error);
    }
  }
}

export async function flushPersistedRooms(): Promise<void> {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = undefined;
  }
  await queuePersistRooms();
}

function schedulePersistRooms(): void {
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    persistTimer = undefined;
    void queuePersistRooms();
  }, collaborationConfig.persistDebounceMs);
  persistTimer.unref?.();
}

function queuePersistRooms(): Promise<void> {
  const snapshot: PersistedRoom[] = Array.from(rooms.values()).map((room) => ({
    id: room.id,
    hostUsername: room.hostUsername,
    hostTokenHash: room.hostTokenHash,
    passwordHash: room.passwordHash,
    members: Array.from(room.members.values()),
    files: room.files,
    output: room.output,
    chatHistory: room.chatHistory,
    activity: room.activity,
    createdAt: room.createdAt,
  }));
  persistQueue = persistQueue
    .then(async () => {
      await fs.mkdir(path.dirname(collaborationConfig.roomsFile), { recursive: true });
      await fs.writeFile(collaborationConfig.roomsFile, JSON.stringify({ rooms: snapshot }, null, 2), 'utf8');
    })
    .catch((error) => console.error('[Collaboration] Unable to persist rooms:', error));
  return persistQueue;
}

function hashHostToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function validateHostToken(room: Room, token?: string): boolean {
  if (!token) return false;
  const supplied = Buffer.from(hashHostToken(token), 'hex');
  const expected = Buffer.from(room.hostTokenHash, 'hex');
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const digest = scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${digest}`;
}

function validatePassword(stored: string, password: string): boolean {
  if (!stored || !password) return false;
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, 'hex');
  const supplied = scryptSync(password, salt, expected.length);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function validateToken(storedHash: string, token: string): boolean {
  const supplied = Buffer.from(hashToken(token), 'hex');
  const expected = Buffer.from(storedHash, 'hex');
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
