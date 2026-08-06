export type SupportedLanguage = 'python' | 'javascript' | 'c' | 'cpp' | 'java' | 'go' | 'rust' | 'html' | 'css' | 'json' | 'markdown' | 'plaintext';

export type ActivityTab = 'explorer' | 'search' | 'debug' | 'extensions' | 'settings';

export type ThemeName = 'vs-dark' | 'one-dark' | 'monokai' | 'cyberpunk' | 'vs-light';

export interface FileNode {
  id: string;
  name: string;
  path: string;
  type: 'file' | 'folder';
  content?: string;
  parentId?: string | null;
  children?: FileNode[];
  isExpanded?: boolean;
}

export interface TabItem {
  id: string;
  fileId: string;
  title: string;
  path: string;
  language: SupportedLanguage;
  isDirty?: boolean;
  isPinned?: boolean;
}

export interface ExecutionResult {
  stdout: string;
  stderr: string;
  code: number;
  executionTime: number;
  memory?: string;
  language?: string;
  version?: string;
  runtime?: string;
  executionMode?: 'local';
  status: 'idle' | 'running' | 'success' | 'error';
  timestamp?: string;
}

export interface TerminalEntry {
  id: string;
  command: string;
  output: string;
  type: 'command' | 'output' | 'error' | 'system';
  timestamp: string;
}

export interface WebConsoleLog {
  id: string;
  type: 'log' | 'warn' | 'error' | 'info';
  message: string;
  timestamp: string;
}

export interface EditorSettings {
  theme: ThemeName;
  fontSize: number;
  fontFamily: string;
  tabSize: number;
  wordWrap: 'on' | 'off';
  autoSave: 'off' | 'afterDelay' | 'onFocusChange';
  minimap: boolean;
  lineNumbers: 'on' | 'off' | 'relative';
  cursorBlinking: 'blink' | 'smooth' | 'phase' | 'expand' | 'solid';
}

export interface CommandPaletteItem {
  id: string;
  label: string;
  shortcut?: string;
  category: string;
  icon?: string;
  action: () => void;
}

export type {
  TerminalPanelState,
  TerminalSession,
  TerminalStatus,
  TerminalThemeName,
  TerminalTransport,
} from './terminal';
