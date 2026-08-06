import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eraser,
  Maximize2,
  Minimize2,
  PanelBottomClose,
  Plus,
  Terminal as TerminalIcon,
  Trash2,
} from 'lucide-react';
import { TerminalSession } from '../../types/terminal';

interface TerminalToolbarProps {
  terminals: TerminalSession[];
  activeTerminal: TerminalSession | null;
  isCollapsed: boolean;
  isMaximized: boolean;
  onCreateTerminal: () => void;
  onRemoveTerminal: (terminalId: string) => void;
  onClearTerminal: (terminalId: string) => void;
  onSelectTerminal: (terminalId: string) => void;
  onToggleCollapse: () => void;
  onToggleMaximize: () => void;
  onClosePanel: () => void;
}

export const TerminalToolbar: React.FC<TerminalToolbarProps> = ({
  terminals,
  activeTerminal,
  isCollapsed,
  isMaximized,
  onCreateTerminal,
  onRemoveTerminal,
  onClearTerminal,
  onSelectTerminal,
  onToggleCollapse,
  onToggleMaximize,
  onClosePanel,
}) => {
  const hasActiveTerminal = Boolean(activeTerminal);

  return (
    <div className="flex h-9 min-h-9 items-center justify-between border-b border-[#2d2d2d] bg-[#181818] px-2 text-xs text-[#cccccc]">
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex h-6 items-center gap-2 rounded bg-[#252526] px-2 text-[#f0f0f0]">
          <TerminalIcon className="h-3.5 w-3.5 text-[#4ec9b0]" />
          <span className="max-w-44 truncate font-medium">
            {activeTerminal?.title ?? 'No Terminal'}
          </span>
        </div>

        <select
          aria-label="Select terminal"
          value={activeTerminal?.id ?? ''}
          onChange={(event) => onSelectTerminal(event.target.value)}
          disabled={terminals.length === 0}
          className="h-6 max-w-44 rounded border border-[#3c3c3c] bg-[#1e1e1e] px-2 text-[11px] text-[#cccccc] outline-none transition-colors focus:border-[#007acc] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {terminals.length === 0 ? (
            <option value="">No terminals</option>
          ) : (
            terminals.map((terminal) => (
              <option key={terminal.id} value={terminal.id}>
                {terminal.title}
              </option>
            ))
          )}
        </select>
      </div>

      <div className="flex items-center gap-1">
        <ToolbarButton label="New Terminal" onClick={onCreateTerminal}>
          <Plus className="h-3.5 w-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Kill Terminal"
          onClick={() => activeTerminal && onRemoveTerminal(activeTerminal.id)}
          disabled={!hasActiveTerminal}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Clear Terminal"
          onClick={() => activeTerminal && onClearTerminal(activeTerminal.id)}
          disabled={!hasActiveTerminal}
        >
          <Eraser className="h-3.5 w-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label={isMaximized ? 'Restore Terminal' : 'Maximize Terminal'}
          onClick={onToggleMaximize}
          disabled={isCollapsed}
        >
          {isMaximized ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </ToolbarButton>
        <ToolbarButton
          label={isCollapsed ? 'Expand Terminal' : 'Collapse Terminal'}
          onClick={onToggleCollapse}
        >
          {isCollapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </ToolbarButton>
        <ToolbarButton label="Close Terminal Panel" onClick={onClosePanel}>
          <PanelBottomClose className="h-3.5 w-3.5" />
        </ToolbarButton>
      </div>
    </div>
  );
};

interface ToolbarButtonProps {
  label: string;
  disabled?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}

const ToolbarButton: React.FC<ToolbarButtonProps> = ({ label, disabled, onClick, children }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    disabled={disabled}
    onClick={onClick}
    className="flex h-6 w-7 items-center justify-center rounded text-[#c5c5c5] transition-colors hover:bg-[#2a2d2e] hover:text-white focus:outline-none focus:ring-1 focus:ring-[#007acc] disabled:cursor-not-allowed disabled:text-[#5f5f5f] disabled:hover:bg-transparent"
  >
    {children}
  </button>
);
