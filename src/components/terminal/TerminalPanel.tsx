import React from 'react';
import { useTerminal } from '../../hooks/useTerminal';
import { TERMINAL_COLLAPSED_HEIGHT, TERMINAL_MAX_HEIGHT } from '../../store/terminalStore';
import { TerminalContainer } from './TerminalContainer';
import { TerminalResizeHandle } from './TerminalResizeHandle';
import { TerminalTabs } from './TerminalTabs';
import { TerminalToolbar } from './TerminalToolbar';

interface TerminalPanelProps {
  workspaceFiles?: Array<{ name: string; path: string; content?: string }>;
  recordIdeEntries?: boolean;
}

export const TerminalPanel: React.FC<TerminalPanelProps> = ({ workspaceFiles, recordIdeEntries = true }) => {
  const terminal = useTerminal();
  const activeTerminal =
    terminal.terminals.find((session) => session.id === terminal.activeTerminalId) ?? null;
  const panelHeight = terminal.isCollapsed
    ? TERMINAL_COLLAPSED_HEIGHT
    : terminal.isMaximized
      ? Math.min(TERMINAL_MAX_HEIGHT, Math.max(terminal.height, window.innerHeight - 96))
      : terminal.height;

  return (
    <section
      aria-label="Integrated terminal"
      className={`relative flex shrink-0 flex-col overflow-hidden border-t border-[#2d2d2d] bg-[#1e1e1e] text-[#cccccc] shadow-[0_-12px_32px_rgba(0,0,0,0.28)] transition-[height] duration-150 ease-out ${
        terminal.isMaximized ? 'shadow-[0_-18px_48px_rgba(0,0,0,0.42)]' : ''
      }`}
      style={{ height: panelHeight }}
    >
      <TerminalResizeHandle
        height={terminal.height}
        disabled={terminal.isCollapsed}
        onResize={terminal.resize}
      />
      <TerminalToolbar
        terminals={terminal.terminals}
        activeTerminal={activeTerminal}
        isCollapsed={terminal.isCollapsed}
        isMaximized={terminal.isMaximized}
        onCreateTerminal={() => terminal.createTerminal()}
        onRemoveTerminal={terminal.removeTerminal}
        onClearTerminal={terminal.clear}
        onSelectTerminal={terminal.setActive}
        onToggleCollapse={() => (terminal.isCollapsed ? terminal.expand() : terminal.collapse())}
        onToggleMaximize={() => (terminal.isMaximized ? terminal.restore() : terminal.maximize())}
        onClosePanel={terminal.close}
      />
      <div className={terminal.isCollapsed ? 'hidden' : 'contents'}>
        <TerminalTabs
          terminals={terminal.terminals}
          activeTerminalId={terminal.activeTerminalId}
          onSelect={terminal.setActive}
          onClose={terminal.removeTerminal}
        />
      </div>
      <TerminalContainer
        terminals={terminal.terminals}
        activeTerminal={activeTerminal}
        isCollapsed={terminal.isCollapsed}
        height={panelHeight}
        onCreateTerminal={() => terminal.createTerminal()}
        workspaceFiles={workspaceFiles}
        recordIdeEntries={recordIdeEntries}
      />
    </section>
  );
};
