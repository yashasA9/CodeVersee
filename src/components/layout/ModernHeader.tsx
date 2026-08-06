import React from 'react';
import {
  ChevronDown, Code2, Columns, Command, Eye, Home, Loader2, PanelLeft,
  Play, Plus, RotateCcw, Search, Settings, Sparkles, Terminal, Users,
} from 'lucide-react';
import { useIdeStore } from '../../store/ideStore';
import { useTerminalStore } from '../../store/terminalStore';
import { executeCode } from '../../services/executionService';
import { collaborationLanguageForPath } from '../../types/collaboration';
import { executableLanguage, findFileById, flattenFiles } from '../../utils/workspaceFiles';

export const ModernHeader: React.FC = () => {
  const store = useIdeStore();
  const isTerminalOpen = useTerminalStore((state) => state.isOpen);
  const activeFile = React.useMemo(() => findFileById(store.files, store.activeFileId), [store.files, store.activeFileId]);

  const handleRun = React.useCallback(async () => {
    if (store.isExecuting) return;
    if (!activeFile) {
      store.setExecutionResult({ stdout: '', stderr: 'Open a code file before running.', code: 1, executionTime: 0, status: 'error' });
      store.setBottomPanelTab('output');
      return;
    }
    const extension = activeFile.name.split('.').pop()?.toLowerCase();
    if (extension === 'html' || extension === 'css') {
      if (!store.isLivePreviewOpen) store.toggleLivePreview();
      store.setBottomPanelTab('webConsole');
      return;
    }
    const language = executableLanguage(activeFile.name);
    if (!language) {
      store.setExecutionResult({ stdout: '', stderr: `.${extension || 'unknown'} is not directly executable.`, code: 1, executionTime: 0, status: 'error' });
      store.setBottomPanelTab('output');
      return;
    }
    store.setExecuting(true);
    store.setBottomPanelTab('output');
    store.setExecutionResult({ stdout: 'Compiling and executing...', stderr: '', code: 0, executionTime: 0, status: 'running' });
    const files = flattenFiles(store.files).map((file) => ({ name: file.name, path: file.path, content: file.content || '' }));
    const result = await executeCode({ language, code: activeFile.content || '', fileName: activeFile.path, stdin: store.currentStdin, files });
    store.setExecutionResult(result);
    store.setExecuting(false);
  }, [activeFile, store]);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        void handleRun();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRun]);

  const toggleTerminal = () => {
    const terminal = useTerminalStore.getState();
    if (store.bottomPanelTab === 'terminal' && terminal.isOpen) terminal.close();
    else { terminal.open(); store.setBottomPanelTab('terminal'); }
  };

  const openCollaboration = () => {
    const files = flattenFiles(store.files).map((file) => ({
      path: file.path,
      name: file.name,
      content: file.content || '',
      language: collaborationLanguageForPath(file.path),
    }));
    sessionStorage.setItem('codeverse-collaboration-draft', JSON.stringify({ files }));
    window.history.pushState(null, '', '/collaborate');
    window.location.reload();
  };

  const controlClass = 'flex h-8 w-8 shrink-0 items-center justify-center border border-transparent text-zinc-500 transition-colors duration-150 hover:bg-[#202023] hover:text-zinc-100';
  const activeClass = 'border-[#34343a] bg-[#202023] text-zinc-100';

  return <header className="flex h-11 shrink-0 items-center justify-between border-b border-[#252528] bg-[#101012] px-1.5 text-zinc-300 select-none z-20">
    <div className="flex h-full min-w-0 items-center gap-1.5">
      <button onClick={() => { window.history.pushState(null, '', '/'); window.location.reload(); }} title="Home" className={controlClass}><Home className="h-4 w-4" /></button>
      <div className="mx-1 h-4 w-px bg-[#2a2a2d]" />
      <div className="flex h-8 min-w-0 items-center gap-2 border border-[#2a2a2e] bg-[#161618] px-2.5 text-[11px] font-medium text-zinc-300">
        <Code2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
        <span className="hidden truncate sm:inline">CodeVerse</span><ChevronDown className="h-3 w-3 shrink-0 text-zinc-600" />
      </div>
      <button onClick={() => store.createFile(`untitled-${Date.now()}.txt`, 'file')} title="New file" className={controlClass}><Plus className="h-4 w-4" /></button>
    </div>

    <div className="flex min-w-0 items-center gap-1">
      <button onClick={openCollaboration} title="Open collaboration" className="mr-1 flex h-8 shrink-0 items-center gap-1.5 border border-blue-500 bg-blue-600 px-3 text-[10px] font-semibold text-white hover:bg-blue-500"><Users className="h-3.5 w-3.5" /><span className="hidden md:inline">Collaboration</span></button>
      <button onClick={store.toggleSidebar} title="Toggle sidebar" className={`${controlClass} ${store.isSidebarOpen ? activeClass : ''}`}><PanelLeft className="h-4 w-4" /></button>
      <button onClick={store.toggleSplitView} title="Split editor" className={`${controlClass} ${store.isSplitView ? activeClass : ''}`}><Columns className="h-4 w-4" /></button>
      <button onClick={toggleTerminal} title="Integrated terminal" className={`${controlClass} ${store.bottomPanelTab === 'terminal' && isTerminalOpen ? activeClass : ''}`}><Terminal className="h-4 w-4" /></button>
      <div className="mx-1 hidden h-4 w-px bg-[#2a2a2d] sm:block" />
      <button onClick={() => store.toggleAiDrawer()} title="Gemini AI assistant" className={controlClass}><Sparkles className="h-4 w-4" /></button>
      <button onClick={() => store.setActiveActivityTab('search')} title="Search workspace" className={controlClass}><Search className="h-4 w-4" /></button>
      <button onClick={store.toggleCommandPalette} title="Command palette" className={`${controlClass} hidden sm:flex`}><Command className="h-4 w-4" /></button>
      <button onClick={store.toggleLivePreview} title="Live preview" className={`${controlClass} ${store.isLivePreviewOpen ? activeClass : ''}`}><Eye className="h-4 w-4" /></button>
      <button onClick={() => void handleRun()} disabled={store.isExecuting} title="Run code (Ctrl+Enter)" className={`${controlClass} disabled:cursor-wait`}>{store.isExecuting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}</button>
      <button onClick={() => store.setActiveActivityTab('settings')} title="Settings" className={controlClass}><Settings className="h-4 w-4" /></button>
      <button onClick={() => { if (confirm('Reset workspace to default sample files?')) store.resetWorkspace(); }} title="Reset workspace" className={`${controlClass} hidden hover:text-red-300 lg:flex`}><RotateCcw className="h-4 w-4" /></button>
    </div>
  </header>;
};
