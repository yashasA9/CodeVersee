import React from 'react';
import { Plus, Terminal } from 'lucide-react';

interface EmptyTerminalProps {
  onCreateTerminal: () => void;
}

export const EmptyTerminal: React.FC<EmptyTerminalProps> = ({ onCreateTerminal }) => (
  <div className="flex h-full flex-col items-center justify-center gap-4 bg-[#1e1e1e] text-center text-[#cccccc]">
    <div className="flex h-16 w-16 items-center justify-center rounded border border-[#3c3c3c] bg-[#252526] text-[#4ec9b0] shadow-lg shadow-black/20">
      <Terminal className="h-9 w-9" />
    </div>
    <div>
      <div className="text-sm font-semibold text-white">Create a Terminal</div>
      <div className="mt-1 text-xs text-[#858585]">Start a CodeVerse terminal session.</div>
    </div>
    <button
      type="button"
      onClick={onCreateTerminal}
      className="flex items-center gap-2 rounded border border-[#007acc] bg-[#0e639c] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1177bb] focus:outline-none focus:ring-2 focus:ring-[#007acc]"
    >
      <Plus className="h-3.5 w-3.5" />
      Create Terminal
    </button>
  </div>
);
