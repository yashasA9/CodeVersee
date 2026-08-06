import { create } from 'zustand';
import { TerminalPanelState, TerminalSession, TerminalStatus, TerminalThemeName } from '../types/terminal';

export const TERMINAL_MIN_HEIGHT = 160;
export const TERMINAL_DEFAULT_HEIGHT = 280;
export const TERMINAL_MAX_HEIGHT = 720;
export const TERMINAL_COLLAPSED_HEIGHT = 38;

interface TerminalStore extends TerminalPanelState {
  open: () => void;
  close: () => void;
  toggle: () => void;
  collapse: () => void;
  expand: () => void;
  resize: (height: number) => void;
  createTerminal: (title?: string) => TerminalSession;
  removeTerminal: (terminalId: string) => void;
  clear: (terminalId?: string) => void;
  maximize: () => void;
  restore: () => void;
  setActive: (terminalId: string) => void;
  setTheme: (theme: TerminalThemeName) => void;
  setTerminalStatus: (terminalId: string, status: TerminalStatus) => void;
}

const createSession = (index: number): TerminalSession => ({
  id: `terminal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  title: `Terminal ${index}`,
  createdAt: Date.now(),
  status: 'idle',
  isActive: true,
  cwd: '/workspace/codeverse',
  shell: 'CodeVerse REST',
  transport: 'rest',
  clearVersion: 0,
});

const initialTerminal = createSession(1);
const storedTerminalHeight = Number(window.localStorage.getItem('codeverse.terminalHeight'));
const initialTerminalHeight = Number.isFinite(storedTerminalHeight)
  ? Math.max(TERMINAL_MIN_HEIGHT, Math.min(storedTerminalHeight, TERMINAL_MAX_HEIGHT))
  : TERMINAL_DEFAULT_HEIGHT;

export const useTerminalStore = create<TerminalStore>((set, get) => ({
  isOpen: false,
  isCollapsed: false,
  isMaximized: false,
  height: initialTerminalHeight,
  theme: 'dark-plus',
  activeTerminalId: initialTerminal.id,
  terminals: [initialTerminal],

  open: () => set({ isOpen: true, isCollapsed: false }),
  close: () => set({ isOpen: false }),
  toggle: () => {
    const { isOpen, isCollapsed } = get();
    if (!isOpen) {
      set({ isOpen: true, isCollapsed: false });
      return;
    }
    set({ isCollapsed: !isCollapsed });
  },
  collapse: () => set({ isCollapsed: true, isMaximized: false }),
  expand: () => set({ isOpen: true, isCollapsed: false }),
  resize: (height) => {
    const boundedHeight = Math.max(TERMINAL_MIN_HEIGHT, Math.min(height, TERMINAL_MAX_HEIGHT));
    window.localStorage.setItem('codeverse.terminalHeight', String(Math.round(boundedHeight)));
    set({ height: boundedHeight, isCollapsed: false, isMaximized: false });
  },
  createTerminal: (title) => {
    const session = {
      ...createSession(get().terminals.length + 1),
      title: title || `Terminal ${get().terminals.length + 1}`,
    };
    set((state) => ({
      isOpen: true,
      isCollapsed: false,
      activeTerminalId: session.id,
      terminals: [
        ...state.terminals.map((terminal) => ({ ...terminal, isActive: false })),
        session,
      ],
    }));
    return session;
  },
  removeTerminal: (terminalId) => {
    set((state) => {
      const remaining = state.terminals.filter((terminal) => terminal.id !== terminalId);
      const nextActiveId =
        state.activeTerminalId === terminalId
          ? remaining[remaining.length - 1]?.id ?? null
          : state.activeTerminalId;

      return {
        activeTerminalId: nextActiveId,
        terminals: remaining.map((terminal) => ({
          ...terminal,
          isActive: terminal.id === nextActiveId,
          status: terminal.id === terminalId ? 'exited' : terminal.status,
        })),
      };
    });
  },
  clear: (terminalId) => {
    const targetId = terminalId ?? get().activeTerminalId;
    if (!targetId) {
      return;
    }

    set((state) => ({
      terminals: state.terminals.map((terminal) =>
        terminal.id === targetId
          ? { ...terminal, clearVersion: terminal.clearVersion + 1 }
          : terminal,
      ),
    }));
  },
  maximize: () => set({ isMaximized: true, isCollapsed: false, isOpen: true }),
  restore: () => set({ isMaximized: false, isCollapsed: false, isOpen: true }),
  setActive: (terminalId) =>
    set((state) => ({
      activeTerminalId: terminalId,
      terminals: state.terminals.map((terminal) => ({
        ...terminal,
        isActive: terminal.id === terminalId,
      })),
    })),
  setTheme: (theme) => set({ theme }),
  setTerminalStatus: (terminalId, status) =>
    set((state) => ({
      terminals: state.terminals.map((terminal) =>
        terminal.id === terminalId ? { ...terminal, status } : terminal,
      ),
    })),
}));
