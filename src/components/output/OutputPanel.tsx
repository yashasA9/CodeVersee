import React from 'react';
import {
  Terminal,
  AlertTriangle,
  Globe,
  Clock,
  HardDrive,
  CheckCircle2,
  XCircle,
  Trash2,
  Copy,
} from 'lucide-react';
import { useIdeStore } from '../../store/ideStore';
import { useTerminalStore } from '../../store/terminalStore';

export const OutputPanel: React.FC = () => {
  const {
    bottomPanelTab,
    setBottomPanelTab,
    executionResult,
    webConsoleLogs,
    clearWebConsole,
  } = useIdeStore();
  const openTerminal = useTerminalStore((state) => state.open);

  const copyStdout = () => {
    navigator.clipboard.writeText(executionResult.stdout || executionResult.stderr || '');
  };

  return (
    <div className="h-full flex flex-col bg-[#121215] text-zinc-300 font-mono text-xs select-none">
      {/* Tab Header */}
      <div className="h-8 bg-[#18181b] border-b border-[#27272a] flex items-center justify-between px-3 text-[11px]">
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              openTerminal();
              setBottomPanelTab('terminal');
            }}
            className="px-3 py-1 rounded-t border-b-2 flex items-center gap-1.5 font-semibold transition-colors text-zinc-400 hover:text-zinc-200 border-transparent"
          >
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
            <span>Terminal</span>
          </button>

          <button
            onClick={() => setBottomPanelTab('output')}
            className={`px-3 py-1 rounded-t border-b-2 flex items-center gap-1.5 font-semibold transition-colors ${
              bottomPanelTab === 'output'
                ? 'bg-[#121215] text-white border-indigo-500'
                : 'text-zinc-400 hover:text-zinc-200 border-transparent'
            }`}
          >
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
            <span>Output Console</span>
          </button>

          <button
            onClick={() => setBottomPanelTab('webConsole')}
            className={`px-3 py-1 rounded-t border-b-2 flex items-center gap-1.5 font-semibold transition-colors ${
              bottomPanelTab === 'webConsole'
                ? 'bg-[#121215] text-white border-indigo-500'
                : 'text-zinc-400 hover:text-zinc-200 border-transparent'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-sky-400" />
            <span>Web Console ({webConsoleLogs.length})</span>
          </button>

          <button
            onClick={() => setBottomPanelTab('problems')}
            className={`px-3 py-1 rounded-t border-b-2 flex items-center gap-1.5 font-semibold transition-colors ${
              bottomPanelTab === 'problems'
                ? 'bg-[#121215] text-white border-indigo-500'
                : 'text-zinc-400 hover:text-zinc-200 border-transparent'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span>Problems ({executionResult.code !== 0 ? 1 : 0})</span>
          </button>
        </div>

        {/* Status badges */}
        <div className="flex items-center gap-3 text-[10px] text-zinc-400">
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-indigo-400" /> {executionResult.executionTime}ms
          </span>
          {executionResult.memory && (
            <span className="flex items-center gap-1">
              <HardDrive className="w-3 h-3 text-purple-400" /> {executionResult.memory}
            </span>
          )}
          <button
            onClick={copyStdout}
            title="Copy Output"
            className="p-1 hover:text-white rounded hover:bg-zinc-800 transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Tab Content Body */}
      <div className="flex-1 overflow-y-auto p-3">
        {bottomPanelTab === 'output' && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 pb-2 border-b border-zinc-800 text-[11px]">
              <span className="text-zinc-400">Status:</span>
              <span className="flex items-center gap-1 font-semibold">
                {executionResult.status === 'success' ? (
                  <span className="text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Exit Code 0 (Success)
                  </span>
                ) : executionResult.status === 'error' ? (
                  <span className="text-red-400 flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> Exit Code {executionResult.code} (Error)
                  </span>
                ) : (
                  <span className="text-amber-400">Ready for execution</span>
                )}
              </span>
            </div>

            {/* stdout */}
            {executionResult.stdout && (
              <div className="space-y-1">
                <div className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">stdout:</div>
                <pre className="text-zinc-200 bg-zinc-900/60 p-3 rounded-lg border border-zinc-800/80 whitespace-pre-wrap leading-relaxed">
                  {executionResult.stdout}
                </pre>
              </div>
            )}

            {/* stderr */}
            {executionResult.stderr && (
              <div className="space-y-1">
                <div className="text-[10px] uppercase font-bold text-red-400 tracking-wider">stderr / compilation errors:</div>
                <pre className="text-red-300 bg-red-950/20 p-3 rounded-lg border border-red-900/40 whitespace-pre-wrap leading-relaxed">
                  {executionResult.stderr}
                </pre>
              </div>
            )}
          </div>
        )}

        {bottomPanelTab === 'webConsole' && (
          <div className="space-y-2">
            <div className="flex justify-between items-center pb-2 border-b border-zinc-800 text-[11px]">
              <span className="text-zinc-400">Captured Live Web Preview Logs ({webConsoleLogs.length})</span>
              <button
                onClick={clearWebConsole}
                className="flex items-center gap-1 text-zinc-400 hover:text-white p-1 rounded"
              >
                <Trash2 className="w-3 h-3" /> Clear
              </button>
            </div>

            {webConsoleLogs.length === 0 ? (
              <div className="text-zinc-500 py-4 text-center">No logs recorded from Live Preview yet.</div>
            ) : (
              <div className="space-y-1">
                {webConsoleLogs.map((log) => (
                  <div
                    key={log.id}
                    className={`p-1.5 rounded font-mono text-[11px] border-l-2 ${
                      log.type === 'error'
                        ? 'bg-red-950/30 text-red-300 border-red-500'
                        : log.type === 'warn'
                        ? 'bg-amber-950/30 text-amber-300 border-amber-500'
                        : 'bg-zinc-900 text-zinc-200 border-indigo-500'
                    }`}
                  >
                    <span className="text-zinc-500 mr-2">[{log.timestamp}]</span>
                    <span>{log.message}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {bottomPanelTab === 'problems' && (
          <div>
            {executionResult.code !== 0 && executionResult.stderr ? (
              <div className="bg-red-950/20 border border-red-900/50 rounded-lg p-3 text-red-300 font-mono text-[11px]">
                <div className="font-bold flex items-center gap-1.5 mb-1 text-red-400">
                  <AlertTriangle className="w-4 h-4" /> Runtime / Compilation Diagnostic
                </div>
                <div>{executionResult.stderr}</div>
              </div>
            ) : (
              <div className="text-zinc-500 text-center py-6">
                No problems detected in current workspace. Code builds cleanly!
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
