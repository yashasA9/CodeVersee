export type RoomLanguage = 'python' | 'javascript' | 'c' | 'cpp' | 'java' | 'go' | 'rust' | 'html' | 'css' | 'json' | 'markdown' | 'plaintext';

export interface RoomFile {
  path: string;
  name: string;
  content: string;
  language: RoomLanguage;
  createdAt?: string;
  createdBy?: string;
  lastModifiedAt?: string;
  lastModifiedBy?: string;
  lastModifiedSocketId?: string;
  version?: number;
}

export type CollaborationActivityType = 'project-shared' | 'code-change' | 'file-create' | 'file-delete' | 'file-rename';

export interface CollaborationActivity {
  id: string;
  type: CollaborationActivityType;
  username: string;
  socketId: string;
  timestamp: string;
  path: string;
  previousPath?: string;
  summary: string;
  lineStart?: number;
  lineEnd?: number;
  addedLines?: number;
  removedLines?: number;
  version?: number;
  beforeSnippet?: string;
  afterSnippet?: string;
}

export interface CursorPosition {
  filePath?: string;
  lineNumber: number;
  column: number;
  selectionStartLineNumber?: number;
  selectionStartColumn?: number;
  selectionEndLineNumber?: number;
  selectionEndColumn?: number;
}

export interface Participant {
  socketId: string;
  memberId: string;
  username: string;
  color: string;
  isHost: boolean;
  isOnline: boolean;
  access: CollaborationAccess;
  cursor?: CursorPosition;
}

export type CollaborationAccess = 'edit' | 'read';

export interface RoomMember {
  id: string;
  username: string;
  tokenHash: string;
  access: CollaborationAccess;
  isHost: boolean;
  joinedAt: string;
  lastSeenAt: string;
}

export interface ChatMessage {
  id: string;
  username: string;
  message: string;
  timestamp: string;
  type: 'user' | 'system';
}

export interface RoomOutput {
  stdout: string;
  stderr: string;
  code: number;
  executionTime: number;
  status: 'idle' | 'running' | 'success' | 'error';
  runBy?: string;
}

export interface Room {
  id: string;
  hostSocketId: string;
  hostUsername: string;
  hostTokenHash: string;
  passwordHash: string;
  members: Map<string, RoomMember>;
  files: RoomFile[];
  output: RoomOutput;
  chatHistory: ChatMessage[];
  cursors: Map<string, CursorPosition>;
  participants: Map<string, Participant>;
  activity: CollaborationActivity[];
  createdAt: number;
}

export interface CreateRoomPayload {
  username: string;
  password: string;
  files?: RoomFile[];
}

export interface JoinRoomPayload {
  roomId: string;
  username: string;
  password: string;
}

export interface TerminateRoomPayload {
  roomId: string;
  hostToken: string;
}

export interface LeaveRoomPayload {
  roomId: string;
}

export interface CodeChangePayload {
  roomId: string;
  path: string;
  code: string;
}

export interface FileCreatePayload { roomId: string; file: RoomFile }
export interface FileDeletePayload { roomId: string; path: string }
export interface FileRenamePayload { roomId: string; path: string; newPath: string }

export interface CursorUpdatePayload {
  roomId: string;
  cursor: CursorPosition;
}

export interface RunCodePayload {
  roomId: string;
  path: string;
  stdin?: string;
}

export interface ChatMessagePayload {
  roomId: string;
  message: string;
}

export interface TypingPayload {
  roomId: string;
  username: string;
}

export interface RejoinRoomPayload {
  roomId: string;
  username?: string;
  hostToken?: string;
  memberId?: string;
  memberToken?: string;
}

export interface SetMemberAccessPayload { roomId: string; memberId: string; access: CollaborationAccess }
export interface RemoveMemberPayload { roomId: string; memberId: string }
