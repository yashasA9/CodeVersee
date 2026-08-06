import React from 'react';
import { Circle, X } from 'lucide-react';
import { TerminalSession } from '../../types/terminal';

interface TerminalTabProps {
  terminal: TerminalSession;
  isActive: boolean;
  onSelect: (terminalId: string) => void;
  onClose: (terminalId: string) => void;
}

export const TerminalTab: React.FC<TerminalTabProps> = ({
  terminal,
  isActive,
  onSelect,
  onClose,
}) => {
  const statusColor =
    terminal.status === 'running'
      ? 'text-amber-400'
      : terminal.status === 'error'
        ? 'text-red-400'
        : 'text-emerald-400';

  return (
    <button
      type="button"
      role="tab"
      aria-selected={isActive}
      aria-label={`Open ${terminal.title}`}
      onClick={() => onSelect(terminal.id)}
      className={`group flex h-8 min-w-32 max-w-52 shrink-0 items-center gap-2 border-r border-[#2d2d2d] px-3 text-left text-xs transition-colors focus:outline-none focus:ring-1 focus:ring-[#007acc] ${
        isActive
          ? 'bg-[#1e1e1e] text-[#f0f0f0]'
          : 'bg-[#181818] text-[#b8b8b8] hover:bg-[#2a2d2e] hover:text-white'
      }`}
    >
      <Circle className={`h-2 w-2 fill-current ${statusColor}`} />
      <span className="min-w-0 flex-1 truncate">{terminal.title}</span>
      <span
        role="button"
        tabIndex={0}
        aria-label={`Close ${terminal.title}`}
        onClick={(event) => {
          event.stopPropagation();
          onClose(terminal.id);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            event.stopPropagation();
            onClose(terminal.id);
          }
        }}
        className={`rounded p-0.5 text-[#858585] transition-colors hover:bg-[#3c3c3c] hover:text-white focus:outline-none focus:ring-1 focus:ring-[#007acc] ${
          isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus:opacity-100'
        }`}
      >
        <X className="h-3 w-3" />
      </span>
    </button>
  );
};
