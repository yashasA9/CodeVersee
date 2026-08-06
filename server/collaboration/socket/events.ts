export const SOCKET_EVENTS = {
  CREATE_ROOM: 'create-room',
  JOIN_ROOM: 'join-room',
  LEAVE_ROOM: 'leave-room',
  TERMINATE_ROOM: 'terminate-room',
  SET_MEMBER_ACCESS: 'set-member-access',
  REMOVE_MEMBER: 'remove-member',
  REJOIN_ROOM: 'rejoin-room',

  ROOM_CREATED: 'room-created',
  ROOM_JOINED: 'room-joined',
  ROOM_FULL: 'room-full',
  ROOM_NOT_FOUND: 'room-not-found',
  DUPLICATE_USERNAME: 'duplicate-username',
  SERVER_ERROR: 'server-error',
  ROOM_TERMINATED: 'room-terminated',
  MEMBER_ACCESS_UPDATED: 'member-access-updated',
  MEMBER_REMOVED: 'member-removed',

  PARTICIPANT_LIST: 'participant-list',
  USER_JOINED: 'user-joined',
  USER_LEFT: 'user-left',

  CODE_CHANGE: 'code-change',
  FILE_CREATE: 'file-create',
  FILE_DELETE: 'file-delete',
  FILE_RENAME: 'file-rename',
  ROOM_ACTIVITY: 'room-activity',
  CURSOR_UPDATE: 'cursor-update',
  RUN_CODE: 'run-code',
  CODE_OUTPUT: 'code-output',

  CHAT_MESSAGE: 'chat-message',
  CHAT_HISTORY: 'chat-history',
  TYPING: 'typing',
  STOP_TYPING: 'stop-typing',

  ROOM_STATE: 'room-state',
} as const;

export type SocketEventName = (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS];
