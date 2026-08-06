import React from 'react';
import { TerminalSession } from '../../types/terminal';
import { EmptyTerminal } from './EmptyTerminal';
import { XTerm } from './XTerm';

interface TerminalContainerProps {
  terminals: TerminalSession[];
  activeTerminal: TerminalSession | null;
  isCollapsed: boolean;
  height: number;
  onCreateTerminal: () => void;
  workspaceFiles?: Array<{ name: string; path: string; content?: string }>;
  recordIdeEntries?: boolean;
}

export const TerminalContainer: React.FC<TerminalContainerProps> = ({
  terminals,
  activeTerminal,
  isCollapsed,
  height,
  onCreateTerminal,
  workspaceFiles,
  recordIdeEntries,
}) => {
  if (terminals.length === 0 || !activeTerminal) {
    return (
      <div className={isCollapsed ? 'hidden' : 'min-h-0 flex-1'}>
        <EmptyTerminal onCreateTerminal={onCreateTerminal} />
      </div>
    );
  }

  return (
    <div
      className={`min-h-0 flex-1 bg-[#1e1e1e] ${isCollapsed ? 'pointer-events-none h-0 overflow-hidden opacity-0' : ''}`}
    >
      <XTerm session={activeTerminal} height={height} workspaceFiles={workspaceFiles} recordIdeEntries={recordIdeEntries} />
    </div>
  );
};
