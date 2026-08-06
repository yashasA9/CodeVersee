import React from 'react';
import { TerminalSession } from '../../types/terminal';
import { TerminalTab } from './TerminalTab';

interface TerminalTabsProps {
  terminals: TerminalSession[];
  activeTerminalId: string | null;
  onSelect: (terminalId: string) => void;
  onClose: (terminalId: string) => void;
}

export const TerminalTabs: React.FC<TerminalTabsProps> = ({
  terminals,
  activeTerminalId,
  onSelect,
  onClose,
}) => {
  if (terminals.length === 0) {
    return null;
  }

  return (
    <div
      role="tablist"
      aria-label="Terminal sessions"
      className="flex h-8 min-h-8 overflow-x-auto overflow-y-hidden border-b border-[#2d2d2d] bg-[#181818]"
    >
      {terminals.map((terminal) => (
        <TerminalTab
          key={terminal.id}
          terminal={terminal}
          isActive={terminal.id === activeTerminalId}
          onSelect={onSelect}
          onClose={onClose}
        />
      ))}
    </div>
  );
};
