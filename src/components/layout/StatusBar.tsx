import React from 'react';
import {
  Cpu,
  CheckCircle2,
  XCircle,
  Loader2,
  Sparkles,
  Command,
} from 'lucide-react';
import { useIdeStore } from '../../store/ideStore';

export const StatusBar: React.FC = () => {
  const {
    activeFileId,
    files,
    executionResult,
    isExecuting,
    settings,
    toggleCommandPalette,
    toggleAiDrawer,
  } = useIdeStore();

  const activeFile = React.useMemo(() => {
    const findFile = (nodes: any[]): any => {
      for (const n of nodes) {
        if (n.id === activeFileId) return n;
        if (n.children) {
          const found = findFile(n.children);
          if (found) return found;
        }
      }
      return null;
    };
    return activeFileId ? findFile(files) : null;
  }, [activeFileId, files]);

  const ext = activeFile?.name.split('.').pop()?.toLowerCase();
  const langLabel =
    ext === 'py'
      ? 'Python 3.10'
      : ext === 'c'
        ? 'C11 (GCC)'
        : ext === 'js' || ext === 'ts'
          ? 'JavaScript (Node.js)'
          : ext === 'html'
            ? 'HTML5'
            : ext === 'css'
              ? 'CSS3'
              : 'Plain Text';

  return (
    <footer className="h-6 bg-[#101012] border-t border-[#252528] flex items-center justify-between px-2.5 text-[10px] text-zinc-500 select-none z-20">
      {/* Left status items */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => toggleAiDrawer('Explain my code')}
          className="flex items-center gap-1.5 text-blue-400 hover:text-blue-300 transition-colors font-medium"
        >
          <Sparkles className="w-3 h-3" />
          <span>Gemini AI</span>
        </button>

        <div className="h-3 w-[1px] bg-zinc-800" />

        {/* Execution Status Badge */}
        <div className="flex items-center gap-1">
          {isExecuting ? (
            <span className="text-amber-400 flex items-center gap-1 font-semibold">
              <Loader2 className="w-3 h-3 animate-spin" /> Compiling &
              Executing...
            </span>
          ) : executionResult.status === 'success' ? (
            <span className="text-emerald-400 flex items-center gap-1 font-semibold">
              <CheckCircle2 className="w-3 h-3" /> Ready (
              {executionResult.executionTime}ms)
            </span>
          ) : executionResult.status === 'error' ? (
            <span className="text-red-400 flex items-center gap-1 font-semibold">
              <XCircle className="w-3 h-3" /> Exit Code {executionResult.code}
            </span>
          ) : (
            <span className="text-zinc-400">Ready</span>
          )}
        </div>
      </div>

      {/* Right status items */}
      <div className="flex items-center gap-3">
        <button
          onClick={toggleCommandPalette}
          className="flex items-center gap-1 hover:text-white transition-colors"
        >
          <Command className="w-3 h-3 text-zinc-500" />
          <span>Ctrl+Shift+P</span>
        </button>

        <div className="h-3 w-[1px] bg-zinc-800" />

        <span className="flex items-center gap-1 text-zinc-300">
          <Cpu className="w-3 h-3 text-zinc-500" /> {langLabel}
        </span>

        <span className="hidden sm:inline">UTF-8</span>
        <span className="hidden sm:inline">Spaces: {settings.tabSize}</span>
        <span className="hidden sm:inline">LF</span>
      </div>
    </footer>
  );
};
