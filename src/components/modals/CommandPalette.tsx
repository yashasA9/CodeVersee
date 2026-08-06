import React, { useState, useEffect, useRef } from 'react';
import { Search, Play, FilePlus, FolderPlus, Eye, Columns, Sparkles, Palette, RotateCcw, X } from 'lucide-react';
import { useIdeStore } from '../../store/ideStore';
import { executeCode } from '../../services/executionService';
import { THEME_CONFIGS } from '../../utils/themeUtils';
import { ThemeName } from '../../types';
import { executableLanguage, findFileById } from '../../utils/workspaceFiles';

export const CommandPalette: React.FC = () => {
  const {
    isCommandPaletteOpen,
    setCommandPaletteOpen,
    activeFileId,
    files,
    isExecuting,
    setExecuting,
    setExecutionResult,
    setBottomPanelTab,
    toggleSidebar,
    toggleBottomPanel,
    toggleLivePreview,
    toggleSplitView,
    toggleAiDrawer,
    updateSettings,
    createFile,
    resetWorkspace,
    currentStdin,
  } = useIdeStore();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isCommandPaletteOpen) {
      inputRef.current?.focus();
    }
  }, [isCommandPaletteOpen]);

  // Keyboard shortcut listener for Ctrl+Shift+P
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'P' || e.key === 'p')) {
        e.preventDefault();
        setCommandPaletteOpen(!isCommandPaletteOpen);
      }
      if (e.key === 'Escape' && isCommandPaletteOpen) {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCommandPaletteOpen, setCommandPaletteOpen]);

  if (!isCommandPaletteOpen) return null;

  const commands = [
    {
      id: 'cmd-run',
      label: 'Run Current Code File',
      shortcut: 'Ctrl + Enter',
      icon: <Play className="w-4 h-4 text-emerald-400" />,
      action: async () => {
        setCommandPaletteOpen(false);
        const activeFile = findFileById(files, activeFileId);
        if (activeFile) {
          const ext = activeFile.name.split('.').pop()?.toLowerCase();
          if (ext === 'html' || ext === 'css') {
            toggleLivePreview();
            setBottomPanelTab('webConsole');
            return;
          }
          const lang = executableLanguage(activeFile.name);
          if (!lang) {
            setBottomPanelTab('output');
            setExecutionResult({ stdout: '', stderr: `Code execution is not supported for ${activeFile.name}.`, code: 1, executionTime: 0, status: 'error' });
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
        }
      },
    },
    {
      id: 'cmd-ai',
      label: 'Ask Gemini AI Assistant to Fix / Explain Code',
      shortcut: 'AI Assistant',
      icon: <Sparkles className="w-4 h-4 text-purple-400" />,
      action: () => {
        setCommandPaletteOpen(false);
        toggleAiDrawer();
      },
    },
    {
      id: 'cmd-new-file',
      label: 'Create New Workspace File',
      shortcut: 'File > New',
      icon: <FilePlus className="w-4 h-4 text-sky-400" />,
      action: () => {
        setCommandPaletteOpen(false);
        const name = prompt('Enter new file name (e.g. app.py, script.js, index.html):');
        if (name) createFile(name, 'file', null);
      },
    },
    {
      id: 'cmd-new-folder',
      label: 'Create New Folder',
      shortcut: 'Folder > New',
      icon: <FolderPlus className="w-4 h-4 text-amber-400" />,
      action: () => {
        setCommandPaletteOpen(false);
        const name = prompt('Enter new folder name:');
        if (name) createFile(name, 'folder', null);
      },
    },
    {
      id: 'cmd-preview',
      label: 'Toggle Live Web HTML/CSS Preview',
      shortcut: 'View > Preview',
      icon: <Eye className="w-4 h-4 text-indigo-400" />,
      action: () => {
        setCommandPaletteOpen(false);
        toggleLivePreview();
      },
    },
    {
      id: 'cmd-split',
      label: 'Toggle Side-by-Side Split Editor',
      shortcut: 'View > Split',
      icon: <Columns className="w-4 h-4 text-cyan-400" />,
      action: () => {
        setCommandPaletteOpen(false);
        toggleSplitView();
      },
    },
    {
      id: 'cmd-reset',
      label: 'Reset Workspace to Default Code Samples',
      shortcut: 'Workspace > Reset',
      icon: <RotateCcw className="w-4 h-4 text-red-400" />,
      action: () => {
        setCommandPaletteOpen(false);
        if (confirm('Reset workspace files to default?')) {
          resetWorkspace();
        }
      },
    },
    ...Object.entries(THEME_CONFIGS).map(([key, cfg]) => ({
      id: `theme-${key}`,
      label: `Switch Theme: ${cfg.name}`,
      shortcut: 'Theme',
      icon: <Palette className="w-4 h-4 text-pink-400" />,
      action: () => {
        setCommandPaletteOpen(false);
        updateSettings({ theme: key as ThemeName });
      },
    })),
  ];

  const filtered = commands.filter(c => c.label.toLowerCase().includes(query.toLowerCase()));

  const handleKeyDownList = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[selectedIndex]) {
        filtered[selectedIndex].action();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-start justify-center pt-20"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        className="bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl w-full max-w-xl overflow-hidden select-none"
        onClick={e => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="p-3 border-b border-zinc-800 flex items-center gap-2">
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or search actions..."
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDownList}
            className="w-full bg-transparent border-none text-white text-sm outline-none placeholder:text-zinc-500 font-mono"
          />
          <button
            onClick={() => setCommandPaletteOpen(false)}
            className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Command list */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="p-4 text-center text-xs text-zinc-500">No matching commands found.</div>
          ) : (
            filtered.map((cmd, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={cmd.id}
                  onClick={cmd.action}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer text-xs transition-all ${
                    isSelected ? 'bg-indigo-600 text-white font-medium' : 'text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {cmd.icon}
                    <span>{cmd.label}</span>
                  </div>
                  {cmd.shortcut && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                        isSelected ? 'bg-indigo-700 text-indigo-100' : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {cmd.shortcut}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
