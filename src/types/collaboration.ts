export type RoomLanguage = 'python' | 'javascript' | 'c' | 'cpp' | 'java' | 'go' | 'rust' | 'html' | 'css' | 'json' | 'markdown' | 'plaintext';

export interface CollaborationFile {
  path: string; name: string; content: string; language: RoomLanguage;
  createdAt?: string; createdBy?: string; lastModifiedAt?: string; lastModifiedBy?: string; lastModifiedSocketId?: string; version?: number;
}
export type CollaborationActivityType = 'project-shared' | 'code-change' | 'file-create' | 'file-delete' | 'file-rename';
export interface CollaborationActivity {
  id: string; type: CollaborationActivityType; username: string; socketId: string; timestamp: string; path: string;
  previousPath?: string; summary: string; lineStart?: number; lineEnd?: number; addedLines?: number; removedLines?: number; version?: number; beforeSnippet?: string; afterSnippet?: string;
}
export interface CursorPosition { filePath?: string; lineNumber: number; column: number; selectionStartLineNumber?: number; selectionStartColumn?: number; selectionEndLineNumber?: number; selectionEndColumn?: number }
export type CollaborationAccess = 'edit' | 'read';
export interface Participant { socketId: string; memberId: string; username: string; color: string; isHost: boolean; isOnline: boolean; access: CollaborationAccess; cursor?: CursorPosition }
export interface CollaborationMember { id: string; username: string; access: CollaborationAccess; isHost: boolean; isOnline: boolean; joinedAt: string; lastSeenAt: string }
export interface ChatMessage { id: string; username: string; message: string; timestamp: string; type: 'user' | 'system' }
export interface RoomOutput { stdout: string; stderr: string; code: number; executionTime: number; status: 'idle' | 'running' | 'success' | 'error'; runBy?: string }
export interface CollaborationLimits { maxParticipants: number; maxChatMessageLength: number; maxFiles: number; maxFileBytes: number; maxActivityItems: number }
export interface RoomState { roomId: string; files: CollaborationFile[]; activity: CollaborationActivity[]; output: RoomOutput; chatHistory: ChatMessage[]; hostSocketId: string; hostUsername: string; hostConnected: boolean; participants: Participant[]; members: CollaborationMember[]; cursors: Record<string, CursorPosition>; limits: CollaborationLimits }
export interface RemoteCursor { socketId: string; username: string; color: string; cursor: CursorPosition }
export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'reconnecting';

export const SOCKET_EVENTS = {
  CREATE_ROOM: 'create-room', JOIN_ROOM: 'join-room', LEAVE_ROOM: 'leave-room', TERMINATE_ROOM: 'terminate-room', SET_MEMBER_ACCESS: 'set-member-access', REMOVE_MEMBER: 'remove-member', REJOIN_ROOM: 'rejoin-room',
  ROOM_CREATED: 'room-created', ROOM_JOINED: 'room-joined', ROOM_FULL: 'room-full', ROOM_NOT_FOUND: 'room-not-found', DUPLICATE_USERNAME: 'duplicate-username', SERVER_ERROR: 'server-error', ROOM_TERMINATED: 'room-terminated', MEMBER_ACCESS_UPDATED: 'member-access-updated', MEMBER_REMOVED: 'member-removed',
  PARTICIPANT_LIST: 'participant-list', USER_JOINED: 'user-joined', USER_LEFT: 'user-left',
  CODE_CHANGE: 'code-change', FILE_CREATE: 'file-create', FILE_DELETE: 'file-delete', FILE_RENAME: 'file-rename', ROOM_ACTIVITY: 'room-activity', CURSOR_UPDATE: 'cursor-update', RUN_CODE: 'run-code', CODE_OUTPUT: 'code-output',
  CHAT_MESSAGE: 'chat-message', CHAT_HISTORY: 'chat-history', TYPING: 'typing', STOP_TYPING: 'stop-typing', ROOM_STATE: 'room-state',
} as const;

export const LANGUAGE_OPTIONS: { value: RoomLanguage; label: string; monaco: string }[] = [
  { value: 'python', label: 'Python', monaco: 'python' }, { value: 'javascript', label: 'JavaScript', monaco: 'javascript' },
  { value: 'c', label: 'C', monaco: 'c' }, { value: 'html', label: 'HTML', monaco: 'html' },
  { value: 'cpp', label: 'C++', monaco: 'cpp' }, { value: 'java', label: 'Java', monaco: 'java' },
  { value: 'go', label: 'Go', monaco: 'go' }, { value: 'rust', label: 'Rust', monaco: 'rust' },
  { value: 'css', label: 'CSS', monaco: 'css' }, { value: 'json', label: 'JSON', monaco: 'json' },
  { value: 'markdown', label: 'Markdown', monaco: 'markdown' }, { value: 'plaintext', label: 'Plain text', monaco: 'plaintext' },
];

export function collaborationLanguageForPath(path: string): RoomLanguage {
  const extension = path.split('.').pop()?.toLowerCase();
  if (extension === 'py') return 'python'; if (['js','mjs','cjs','ts','tsx','jsx'].includes(extension || '')) return 'javascript';
  if (extension === 'c' || extension === 'h') return 'c'; if (extension === 'html' || extension === 'htm') return 'html';
  if (['cpp','cc','cxx','hpp'].includes(extension || '')) return 'cpp'; if (extension === 'java') return 'java'; if (extension === 'go') return 'go'; if (extension === 'rs') return 'rust';
  if (extension === 'css') return 'css'; if (extension === 'json') return 'json'; if (extension === 'md') return 'markdown'; return 'plaintext';
}
