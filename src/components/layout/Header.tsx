import React from 'react';
import {
  Play,
  Loader2,
  Columns,
  Eye,
  Terminal,
  PanelLeft,
  Command,
  Sparkles,
  Settings,
  RotateCcw,
  Code2,
  Users,
} from 'lucide-react';
import { useIdeStore } from '../../store/ideStore';
import { useTerminalStore } from '../../store/terminalStore';
import { executeCode } from '../../services/executionService';
import { THEME_CONFIGS } from '../../utils/themeUtils';
import { executableLanguage, flattenFiles } from '../../utils/workspaceFiles';
import { collaborationLanguageForPath } from '../../types/collaboration';

export const Header: React.FC = () => {
  const {
    activeFileId,
    files,
    isExecuting,
    setExecuting,
    setExecutionResult,
    setBottomPanelTab,
    bottomPanelTab,
    isSidebarOpen,
    toggleSidebar,
    isSplitView,
    toggleSplitView,
    isLivePreviewOpen,
    toggleLivePreview,
    toggleCommandPalette,
    toggleAiDrawer,
    currentStdin,
    settings,
    updateSettings,
    resetWorkspace,
  } = useIdeStore();
  const isTerminalOpen = useTerminalStore((state) => state.isOpen);
  const openTerminal = useTerminalStore((state) => state.open);
  const closeTerminal = useTerminalStore((state) => state.close);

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

  // Extract all files with contents for multi-file execution
  const getAllFiles = React.useCallback(() => {
    const fileList: { name: string; path: string; content: string }[] = [];
    const traverse = (nodes: any[]) => {
      for (const n of nodes) {
        if (n.type === 'file' && n.content !== undefined) {
          fileList.push({ name: n.name, path: n.path, content: n.content });
        }
        if (n.children) traverse(n.children);
      }
    };
    traverse(files);
    return fileList;
  }, [files]);

  const handleRun = async () => {
    if (isExecuting) return;

    if (!activeFile || activeFile.type !== 'file') {
      setExecutionResult({
        stdout: '',
        stderr: 'Please open a code file (e.g. main.py, index.js, main.c) to run.',
        code: 1,
        executionTime: 0,
        status: 'error',
      });
      setBottomPanelTab('output');
      return;
    }

    const ext = activeFile.name.split('.').pop()?.toLowerCase();
    if (ext === 'html' || ext === 'css') {
      if (!isLivePreviewOpen) {
        toggleLivePreview();
      }
      setBottomPanelTab('webConsole');
      return;
    }

    const lang = executableLanguage(activeFile.name);
    if (!lang) {
      setExecutionResult({
        stdout: '',
        stderr: `.${ext || 'unknown'} is not directly executable. Supported runtimes: Python, JavaScript, C, C++, Java, Go, and Rust. Use Preview for HTML/CSS; JSON, Markdown, and text are data/document files.`,
        code: 1,
        executionTime: 0,
        status: 'error',
      });
      setBottomPanelTab('output');
      return;
    }

    setExecuting(true);
    setBottomPanelTab('output');
    setExecutionResult({
      stdout: 'Compiling and executing code on server container...',
      stderr: '',
      code: 0,
      executionTime: 0,
      status: 'running',
    });

    const allWorkspaceFiles = getAllFiles();

    const res = await executeCode({
      language: lang,
      code: activeFile.content || '',
      fileName: activeFile.path || activeFile.name,
      stdin: currentStdin,
      files: allWorkspaceFiles,
    });

    setExecutionResult(res);
    setExecuting(false);
  };

  const handleTerminalToggle = () => {
    if (bottomPanelTab === 'terminal' && isTerminalOpen) {
      closeTerminal();
      return;
    }

    openTerminal();
    setBottomPanelTab('terminal');
  };

  // Listen to Ctrl+Enter keyboard shortcut for Run
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleRun();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleRun]);

  return (
    <header className="h-13 bg-[#18181b] border-b border-[#27272a] flex items-center justify-between px-3 text-slate-200 select-none z-20">
      {/* Brand & Tagline */}
      <div className="flex items-center gap-3">
        <button onClick={() => { window.history.pushState(null, '', '/'); window.location.reload(); }} title="CodeVerse home" className="flex items-center gap-2 font-bold text-base tracking-wide text-white">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Code2 className="w-5 h-5 text-white" />
          </div>
          <span className="bg-gradient-to-r from-white via-slate-200 to-indigo-300 bg-clip-text text-transparent">
            CodeVerse
          </span>
        </button>
        <div className="hidden md:block h-4 w-[1px] bg-zinc-800" />
        <span className="hidden lg:inline-block text-xs font-medium text-zinc-400 tracking-normal">
          Build Together. Code Smarter.
        </span>
      </div>

      {/* Primary Action: Run Button */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => {
            const collaborationFiles = flattenFiles(files).map((file) => ({
              path: file.path,
              name: file.name,
              content: file.content || '',
              language: collaborationLanguageForPath(file.path),
            }));
            sessionStorage.setItem('codeverse-collaboration-draft', JSON.stringify({ files: collaborationFiles }));
            window.history.pushState(null, '', '/collaborate');
            window.location.reload();
          }}
          title="Open Real-Time Collaboration Room"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 border-indigo-500/40"
        >
          <Users className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Collaborate</span>
        </button>

        <button
          onClick={handleRun}
          disabled={isExecuting}
          title="Run Code (Ctrl + Enter)"
          className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-semibold shadow-md transition-all ${
            isExecuting
              ? 'bg-zinc-800 text-zinc-400 cursor-not-allowed border border-zinc-700'
              : 'bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white border border-emerald-500/50 shadow-emerald-950/40'
          }`}
        >
          {isExecuting ? (
            <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
          ) : (
            <Play className="w-4 h-4 fill-current text-white" />
          )}
          <span>{isExecuting ? 'Running...' : 'Run Code'}</span>
          <kbd className="hidden sm:inline-block text-[10px] bg-black/30 px-1.5 py-0.5 rounded text-emerald-200 font-mono border border-emerald-400/30">
            Ctrl+↵
          </kbd>
        </button>

        {/* Live Preview Toggle */}
        <button
          onClick={toggleLivePreview}
          title="Toggle Live HTML/CSS Web Preview"
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
            isLivePreviewOpen
              ? 'bg-indigo-600/30 text-indigo-300 border-indigo-500/50'
              : 'bg-zinc-800/80 hover:bg-zinc-700/80 text-zinc-300 border-zinc-700/60'
          }`}
        >
          <Eye className="w-3.5 h-3.5 text-indigo-400" />
          <span className="hidden sm:inline">Preview</span>
        </button>
      </div>

      {/* Right Toolbar & Settings */}
      <div className="flex items-center gap-1.5">
        {/* AI Assistant */}
        <button
          onClick={() => toggleAiDrawer()}
          title="Open Gemini AI Code Assistant"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-gradient-to-r from-purple-900/40 to-indigo-900/40 hover:from-purple-800/50 hover:to-indigo-800/50 text-purple-200 border border-purple-500/40 transition-all shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5 text-purple-300 animate-pulse" />
          <span className="hidden md:inline">AI Assistant</span>
        </button>

        {/* Command Palette */}
        <button
          onClick={toggleCommandPalette}
          title="Command Palette (Ctrl + Shift + P)"
          className="p-2 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 border border-zinc-700/60 transition-all"
        >
          <Command className="w-3.5 h-3.5" />
        </button>

        {/* Split View Toggle */}
        <button
          onClick={toggleSplitView}
          title="Toggle Split Editor"
          className={`p-2 rounded-lg border transition-all ${
            isSplitView
              ? 'bg-indigo-600/30 text-indigo-300 border-indigo-500/50'
              : 'bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 border-zinc-700/60'
          }`}
        >
          <Columns className="w-3.5 h-3.5" />
        </button>

        {/* Bottom Panel Toggle */}
        <button
          onClick={handleTerminalToggle}
          title="Toggle Integrated Terminal"
          className={`p-2 rounded-lg border transition-all ${
            bottomPanelTab === 'terminal' && isTerminalOpen
              ? 'bg-indigo-600/30 text-indigo-300 border-indigo-500/50'
              : 'bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 border-zinc-700/60'
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
        </button>

        {/* Sidebar Toggle */}
        <button
          onClick={toggleSidebar}
          title="Toggle Left Sidebar"
          className={`p-2 rounded-lg border transition-all ${
            isSidebarOpen
              ? 'bg-indigo-600/30 text-indigo-300 border-indigo-500/50'
              : 'bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 border-zinc-700/60'
          }`}
        >
          <PanelLeft className="w-3.5 h-3.5" />
        </button>

        {/* Theme Quick Selector */}
        <select
          value={settings.theme}
          onChange={(e) => updateSettings({ theme: e.target.value as any })}
          className="hidden sm:inline-block bg-zinc-900 border border-zinc-700 text-zinc-300 text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:border-indigo-500 cursor-pointer"
        >
          {Object.entries(THEME_CONFIGS).map(([key, cfg]) => (
            <option key={key} value={key}>
              {cfg.name}
            </option>
          ))}
        </select>

        {/* Reset Workspace */}
        <button
          onClick={() => {
            if (confirm('Reset workspace to default sample files?')) {
              resetWorkspace();
            }
          }}
          title="Reset Workspace Files"
          className="p-2 rounded-lg bg-zinc-800/80 hover:bg-red-900/30 text-zinc-400 hover:text-red-300 border border-zinc-700/60 transition-all"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
