export type TerminalStatus = 'idle' | 'running' | 'exited' | 'error';

export type TerminalThemeName = 'dark-plus';

export type TerminalTransport = 'rest' | 'websocket';

export interface TerminalSession {
  id: string;
  title: string;
  createdAt: number;
  status: TerminalStatus;
  isActive: boolean;
  cwd: string;
  shell: string;
  transport: TerminalTransport;
  clearVersion: number;
  websocketUrl?: string;
  remoteSessionId?: string;
}

export interface TerminalPanelState {
  isOpen: boolean;
  isCollapsed: boolean;
  isMaximized: boolean;
  height: number;
  theme: TerminalThemeName;
  activeTerminalId: string | null;
  terminals: TerminalSession[];
}
