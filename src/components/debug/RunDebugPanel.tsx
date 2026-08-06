import React from 'react';
import { Play, Cpu, History, Clock, CheckCircle2, XCircle, Terminal } from 'lucide-react';
import { useIdeStore } from '../../store/ideStore';
import { executeCode } from '../../services/executionService';
import { executableLanguage } from '../../utils/workspaceFiles';

export const RunDebugPanel: React.FC = () => {
  const {
    activeFileId,
    files,
    isExecuting,
    setExecuting,
    setExecutionResult,
    executionHistory,
    currentStdin,
    setCurrentStdin,
    setBottomPanelTab,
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

  const handleRunFromDebug = async () => {
    if (isExecuting || !activeFile) return;

    const lang = executableLanguage(activeFile.name);
    if (!lang) {
      setBottomPanelTab('output');
      setExecutionResult({
        stdout: '',
        stderr: `Code execution is not supported for ${activeFile.name}.`,
        code: 1,
        executionTime: 0,
        status: 'error',
      });
      return;
    }

    setExecuting(true);
    setBottomPanelTab('output');
    setExecutionResult({
      stdout: 'Executing program...',
      stderr: '',
      code: 0,
      executionTime: 0,
      status: 'running',
    });

    const res = await executeCode({
      language: lang,
      code: activeFile.content || '',
      fileName: activeFile.name,
      stdin: currentStdin,
    });

    setExecutionResult(res);
    setExecuting(false);
  };

  return (
    <div className="h-full flex flex-col bg-[#18181b] text-zinc-300 select-none p-3 text-xs overflow-y-auto space-y-4">
      <span className="font-semibold uppercase tracking-wider text-zinc-400">
        Run & Debug
      </span>

      {/* Target Active File Banner */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3">
        <div className="text-zinc-400 text-[11px] mb-1">Target Script:</div>
        <div className="font-semibold text-white flex items-center gap-2">
          <Cpu className="w-4 h-4 text-indigo-400" />
          <span>{activeFile ? activeFile.name : 'No active file selected'}</span>
        </div>
      </div>

      {/* Stdin Area for interactive programs */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3 space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-medium text-zinc-300 flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5 text-amber-400" /> Program Stdin Input
          </span>
          <span className="text-[10px] text-zinc-500">For input() / scanf()</span>
        </div>
        <textarea
          rows={3}
          placeholder="Provide standard input lines here (e.g. 42 \n Hello)..."
          value={currentStdin}
          onChange={(e) => setCurrentStdin(e.target.value)}
          className="w-full bg-zinc-950 border border-zinc-700 focus:border-indigo-500 rounded p-2 text-xs text-zinc-200 font-mono outline-none resize-none"
        />
      </div>

      {/* Execution Trigger */}
      <button
        onClick={handleRunFromDebug}
        disabled={isExecuting || !activeFile}
        className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 text-white font-semibold rounded-lg flex items-center justify-center gap-2 transition-all shadow-md"
      >
        <Play className="w-4 h-4 fill-current" />
        <span>Run Script with Stdin</span>
      </button>

      {/* History */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-zinc-400 font-medium text-[11px] uppercase tracking-wider">
          <History className="w-3.5 h-3.5 text-indigo-400" />
          <span>Execution History ({executionHistory.length})</span>
        </div>

        {executionHistory.length === 0 ? (
          <div className="text-zinc-500 text-center py-4">No recent executions.</div>
        ) : (
          <div className="space-y-2">
            {executionHistory.map((h, idx) => (
              <div key={idx} className="bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-zinc-200 flex items-center gap-1">
                    {h.status === 'success' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-red-400" />
                    )}
                    {h.language || 'script'}
                  </span>
                  <span className="text-zinc-500 flex items-center gap-1 text-[10px]">
                    <Clock className="w-3 h-3" /> {h.executionTime}ms
                  </span>
                </div>
                <div className="text-[10px] text-zinc-400 truncate font-mono">
                  {h.stdout ? h.stdout.substring(0, 60) : h.stderr.substring(0, 60) || 'No output'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
