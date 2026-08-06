import { create } from 'zustand';
import {
  ActivityTab,
  EditorSettings,
  ExecutionResult,
  FileNode,
  SupportedLanguage,
  TabItem,
  TerminalEntry,
  WebConsoleLog,
} from '../types';
import { initialWorkspaceFiles } from '../data/initialWorkspace';

interface IdeState {
  // Workspace & Files
  files: FileNode[];
  activeFileId: string | null;
  activeSplitFileId: string | null;
  isSplitView: boolean;
  tabs: TabItem[];
  
  // UI Panels
  activeActivityTab: ActivityTab;
  isSidebarOpen: boolean;
  isBottomPanelOpen: boolean;
  bottomPanelTab: 'terminal' | 'output' | 'problems' | 'webConsole';
  isLivePreviewOpen: boolean;
  isCommandPaletteOpen: boolean;
  isAiDrawerOpen: boolean;
  aiDrawerInitialPrompt?: string;

  // Execution & Stdin
  executionResult: ExecutionResult;
  executionHistory: ExecutionResult[];
  currentStdin: string;
  isExecuting: boolean;

  // Terminal & Web Console
  terminalEntries: TerminalEntry[];
  webConsoleLogs: WebConsoleLog[];

  // Search & Replace
  searchQuery: string;
  replaceQuery: string;
  searchCaseSensitive: boolean;
  searchRegex: boolean;

  // Settings
  settings: EditorSettings;

  // Actions - File operations
  openFile: (fileId: string, split?: boolean) => void;
  closeTab: (tabId: string) => void;
  updateFileContent: (fileId: string, content: string) => void;
  createFile: (name: string, type: 'file' | 'folder', parentId?: string | null) => FileNode;
  upsertWorkspaceFile: (path: string, content: string) => FileNode;
  deleteFileNode: (id: string) => void;
  renameFileNode: (id: string, newName: string) => void;
  duplicateFileNode: (id: string) => void;
  toggleFolder: (id: string) => void;
  moveFileNode: (sourceId: string, targetFolderId: string | null) => void;

  // Actions - Layout & Navigation
  setActiveActivityTab: (tab: ActivityTab) => void;
  toggleSidebar: () => void;
  toggleBottomPanel: () => void;
  setBottomPanelTab: (tab: 'terminal' | 'output' | 'problems' | 'webConsole') => void;
  toggleLivePreview: () => void;
  toggleSplitView: () => void;
  toggleCommandPalette: () => void;
  setCommandPaletteOpen: (open: boolean) => void;
  toggleAiDrawer: (initialPrompt?: string) => void;

  // Actions - Execution & Terminal
  setExecuting: (executing: boolean) => void;
  setExecutionResult: (result: ExecutionResult) => void;
  setCurrentStdin: (stdin: string) => void;
  addTerminalEntry: (entry: Omit<TerminalEntry, 'id' | 'timestamp'>) => void;
  clearTerminal: () => void;
  addWebConsoleLog: (log: Omit<WebConsoleLog, 'id' | 'timestamp'>) => void;
  clearWebConsole: () => void;

  // Actions - Search & Settings
  setSearchQuery: (query: string) => void;
  setReplaceQuery: (query: string) => void;
  setSearchCaseSensitive: (val: boolean) => void;
  setSearchRegex: (val: boolean) => void;
  updateSettings: (newSettings: Partial<EditorSettings>) => void;
  resetWorkspace: () => void;
}

function detectLanguage(fileName: string): SupportedLanguage {
  const ext = fileName.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'py':
      return 'python';
    case 'js':
    case 'ts':
    case 'jsx':
    case 'tsx':
      return 'javascript';
    case 'c':
    case 'h':
      return 'c';
    case 'cpp':
    case 'cc':
    case 'cxx':
    case 'hpp':
      return 'cpp';
    case 'java':
      return 'java';
    case 'go':
      return 'go';
    case 'rs':
      return 'rust';
    case 'html':
    case 'htm':
      return 'html';
    case 'css':
      return 'css';
    case 'json':
      return 'json';
    case 'md':
      return 'markdown';
    default:
      return 'plaintext';
  }
}

export const useIdeStore = create<IdeState>((set, get) => {
  // Create initial tabs for main files
  const defaultFile = initialWorkspaceFiles.find(f => f.name === 'main.py') || initialWorkspaceFiles[0];
  const initialTabs: TabItem[] = [
    {
      id: `tab-${defaultFile.id}`,
      fileId: defaultFile.id,
      title: defaultFile.name,
      path: defaultFile.path,
      language: detectLanguage(defaultFile.name),
    }
  ];

  return {
    files: initialWorkspaceFiles,
    activeFileId: defaultFile.id,
    activeSplitFileId: null,
    isSplitView: false,
    tabs: initialTabs,

    activeActivityTab: 'explorer',
    isSidebarOpen: true,
    isBottomPanelOpen: true,
    bottomPanelTab: 'terminal',
    isLivePreviewOpen: false,
    isCommandPaletteOpen: false,
    isAiDrawerOpen: false,
    aiDrawerInitialPrompt: undefined,

    executionResult: {
      stdout: 'Click "Run" or press Ctrl+Enter to compile and execute your code.',
      stderr: '',
      code: 0,
      executionTime: 0,
      status: 'idle',
    },
    executionHistory: [],
    currentStdin: '',
    isExecuting: false,

    terminalEntries: [
      {
        id: 'term-welcome',
        command: '',
        output: 'CodeVerse Cloud Terminal [Version 1.0.0]\nType "help" to see available CLI commands.',
        type: 'system',
        timestamp: new Date().toLocaleTimeString(),
      }
    ],
    webConsoleLogs: [],

    searchQuery: '',
    replaceQuery: '',
    searchCaseSensitive: false,
    searchRegex: false,

    settings: {
      theme: 'vs-dark',
      fontSize: 14,
      fontFamily: "'JetBrains Mono', 'Fira Code', 'Consolas', monospace",
      tabSize: 2,
      wordWrap: 'on',
      autoSave: 'afterDelay',
      minimap: true,
      lineNumbers: 'on',
      cursorBlinking: 'blink',
    },

    openFile: (fileId: string, split = false) => {
      const { files, tabs, activeFileId } = get();
      const findFile = (items: FileNode[]): FileNode | null => {
        for (const item of items) {
          if (item.id === fileId) return item;
          if (item.children) {
            const res = findFile(item.children);
            if (res) return res;
          }
        }
        return null;
      };

      const targetFile = findFile(files);
      if (!targetFile || targetFile.type === 'folder') return;

      if (split) {
        set({ activeSplitFileId: fileId, isSplitView: true });
        return;
      }

      const existingTab = tabs.find(t => t.fileId === fileId);
      if (existingTab) {
        set({ activeFileId: fileId });
      } else {
        const newTab: TabItem = {
          id: `tab-${fileId}`,
          fileId: targetFile.id,
          title: targetFile.name,
          path: targetFile.path,
          language: detectLanguage(targetFile.name),
        };
        set({
          tabs: [...tabs, newTab],
          activeFileId: fileId,
        });
      }
    },

    closeTab: (tabId: string) => {
      const { tabs, activeFileId, activeSplitFileId } = get();
      const targetTab = tabs.find(t => t.id === tabId);
      if (!targetTab) return;

      const updatedTabs = tabs.filter(t => t.id !== tabId);
      let nextActiveId = activeFileId;

      if (activeFileId === targetTab.fileId) {
        if (updatedTabs.length > 0) {
          nextActiveId = updatedTabs[updatedTabs.length - 1].fileId;
        } else {
          nextActiveId = null;
        }
      }

      let nextSplitId = activeSplitFileId;
      if (activeSplitFileId === targetTab.fileId) {
        nextSplitId = null;
      }

      set({
        tabs: updatedTabs,
        activeFileId: nextActiveId,
        activeSplitFileId: nextSplitId,
        isSplitView: nextSplitId ? get().isSplitView : false,
      });
    },

    updateFileContent: (fileId: string, content: string) => {
      const updateNodes = (nodes: FileNode[]): FileNode[] => {
        return nodes.map(node => {
          if (node.id === fileId) {
            return { ...node, content };
          }
          if (node.children) {
            return { ...node, children: updateNodes(node.children) };
          }
          return node;
        });
      };

      set(state => ({
        files: updateNodes(state.files),
        tabs: state.tabs.map(t => t.fileId === fileId ? { ...t, isDirty: true } : t),
      }));
    },

    createFile: (name: string, type: 'file' | 'folder', parentId: string | null = null) => {
      const newId = `node-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const ext = name.split('.').pop()?.toLowerCase();
      const findParent = (nodes: FileNode[]): FileNode | null => {
        for (const node of nodes) {
          if (node.id === parentId) return node;
          const found = node.children ? findParent(node.children) : null;
          if (found) return found;
        }
        return null;
      };
      const parent = parentId ? findParent(get().files) : null;
      const newPath = parent ? `${parent.path.replace(/\/$/, '')}/${name}` : `/${name}`;

      const newNode: FileNode = {
        id: newId,
        name,
        path: newPath,
        type,
        content: type === 'file' ? (ext === 'py' ? '# New Python File\n' : ext === 'c' ? '// New C File\n#include <stdio.h>\n' : ext === 'js' ? '// New JS File\n' : ext === 'html' ? '<!DOCTYPE html>\n<html>\n<body>\n</body>\n</html>' : '') : undefined,
        parentId,
        children: type === 'folder' ? [] : undefined,
        isExpanded: type === 'folder' ? true : undefined,
      };

      if (!parentId) {
        set(state => ({ files: [...state.files, newNode] }));
      } else {
        const addToParent = (nodes: FileNode[]): FileNode[] => {
          return nodes.map(node => {
            if (node.id === parentId && node.type === 'folder') {
              return {
                ...node,
                isExpanded: true,
                children: [...(node.children || []), newNode],
              };
            }
            if (node.children) {
              return { ...node, children: addToParent(node.children) };
            }
            return node;
          });
        };
        set(state => ({ files: addToParent(state.files) }));
      }

      if (type === 'file') {
        get().openFile(newId);
      }

      return newNode;
    },

    upsertWorkspaceFile: (requestedPath: string, content: string) => {
      const normalizedPath = `/${requestedPath.replace(/\\/g, '/').replace(/^\/+/, '')}`;
      const findNode = (nodes: FileNode[], predicate: (node: FileNode) => boolean): FileNode | null => {
        for (const node of nodes) {
          if (predicate(node)) return node;
          const found = node.children ? findNode(node.children, predicate) : null;
          if (found) return found;
        }
        return null;
      };
      const existing = findNode(get().files, (node) => node.type === 'file' && node.path.toLowerCase() === normalizedPath.toLowerCase());
      if (existing) {
        get().updateFileContent(existing.id, content);
        get().openFile(existing.id);
        return existing;
      }

      const segments = normalizedPath.split('/').filter(Boolean);
      const fileName = segments.pop() || 'untitled.txt';
      let parentId: string | null = null;
      let currentPath = '';
      for (const segment of segments) {
        currentPath += `/${segment}`;
        const folder = findNode(get().files, (node) => node.type === 'folder' && node.path.toLowerCase() === currentPath.toLowerCase());
        parentId = folder?.id ?? get().createFile(segment, 'folder', parentId).id;
      }
      const created = get().createFile(fileName, 'file', parentId);
      get().updateFileContent(created.id, content);
      get().openFile(created.id);
      return created;
    },

    deleteFileNode: (id: string) => {
      const deleteRecursive = (nodes: FileNode[]): FileNode[] => {
        return nodes
          .filter(n => n.id !== id)
          .map(n => n.children ? { ...n, children: deleteRecursive(n.children) } : n);
      };

      const { tabs, activeFileId } = get();
      const newTabs = tabs.filter(t => t.fileId !== id);
      const nextActiveId = activeFileId === id ? (newTabs.length > 0 ? newTabs[0].fileId : null) : activeFileId;

      set(state => ({
        files: deleteRecursive(state.files),
        tabs: newTabs,
        activeFileId: nextActiveId,
      }));
    },

    renameFileNode: (id: string, newName: string) => {
      const renameRecursive = (nodes: FileNode[]): FileNode[] => {
        return nodes.map(node => {
          if (node.id === id) {
            return {
              ...node,
              name: newName,
              path: node.path.substring(0, node.path.lastIndexOf('/')) + '/' + newName,
            };
          }
          if (node.children) {
            return { ...node, children: renameRecursive(node.children) };
          }
          return node;
        });
      };

      set(state => ({
        files: renameRecursive(state.files),
        tabs: state.tabs.map(t => t.fileId === id ? { ...t, title: newName, language: detectLanguage(newName) } : t),
      }));
    },

    duplicateFileNode: (id: string) => {
      const { files, createFile } = get();
      const findNode = (nodes: FileNode[]): FileNode | null => {
        for (const n of nodes) {
          if (n.id === id) return n;
          if (n.children) {
            const res = findNode(n.children);
            if (res) return res;
          }
        }
        return null;
      };

      const source = findNode(files);
      if (!source || source.type === 'folder') return;

      const dupName = `copy_${source.name}`;
      const created = createFile(dupName, 'file', source.parentId);
      if (source.content) {
        get().updateFileContent(created.id, source.content);
      }
    },

    toggleFolder: (id: string) => {
      const toggleRecursive = (nodes: FileNode[]): FileNode[] => {
        return nodes.map(node => {
          if (node.id === id) {
            return { ...node, isExpanded: !node.isExpanded };
          }
          if (node.children) {
            return { ...node, children: toggleRecursive(node.children) };
          }
          return node;
        });
      };
      set(state => ({ files: toggleRecursive(state.files) }));
    },

    moveFileNode: (sourceId: string, targetFolderId: string | null) => {
      const { files } = get();
      let movedNode: FileNode | null = null;

      const removeNode = (nodes: FileNode[]): FileNode[] => {
        return nodes.filter(n => {
          if (n.id === sourceId) {
            movedNode = n;
            return false;
          }
          if (n.children) {
            n.children = removeNode(n.children);
          }
          return true;
        });
      };

      const updatedFiles = removeNode(JSON.parse(JSON.stringify(files)));
      if (!movedNode) return;

      movedNode.parentId = targetFolderId;

      if (!targetFolderId) {
        updatedFiles.push(movedNode);
        set({ files: updatedFiles });
      } else {
        const insertNode = (nodes: FileNode[]): FileNode[] => {
          return nodes.map(n => {
            if (n.id === targetFolderId && n.type === 'folder') {
              return {
                ...n,
                isExpanded: true,
                children: [...(n.children || []), movedNode!],
              };
            }
            if (n.children) {
              return { ...n, children: insertNode(n.children) };
            }
            return n;
          });
        };
        const filesWithMovedNode = insertNode(updatedFiles);
        set({ files: filesWithMovedNode });
      }
    },

    setActiveActivityTab: (tab: ActivityTab) => set({ activeActivityTab: tab, isSidebarOpen: true }),
    toggleSidebar: () => set(state => ({ isSidebarOpen: !state.isSidebarOpen })),
    toggleBottomPanel: () => set(state => ({ isBottomPanelOpen: !state.isBottomPanelOpen })),
    setBottomPanelTab: (tab) => set({ bottomPanelTab: tab, isBottomPanelOpen: true }),
    toggleLivePreview: () => set(state => ({ isLivePreviewOpen: !state.isLivePreviewOpen })),
    toggleSplitView: () => set(state => ({ isSplitView: !state.isSplitView })),
    toggleCommandPalette: () => set(state => ({ isCommandPaletteOpen: !state.isCommandPaletteOpen })),
    setCommandPaletteOpen: (open) => set({ isCommandPaletteOpen: open }),
    toggleAiDrawer: (initialPrompt) => set(state => ({ isAiDrawerOpen: !state.isAiDrawerOpen, aiDrawerInitialPrompt: initialPrompt })),

    setExecuting: (executing) => set({ isExecuting: executing }),
    setExecutionResult: (result) => set(state => ({
      executionResult: result,
      executionHistory: [result, ...state.executionHistory.slice(0, 19)],
    })),
    setCurrentStdin: (stdin) => set({ currentStdin: stdin }),

    addTerminalEntry: (entry) => set(state => ({
      terminalEntries: [
        ...state.terminalEntries,
        {
          ...entry,
          id: `term-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          timestamp: new Date().toLocaleTimeString(),
        },
      ],
    })),
    clearTerminal: () => set({ terminalEntries: [] }),

    addWebConsoleLog: (log) => set(state => ({
      webConsoleLogs: [
        ...state.webConsoleLogs,
        {
          ...log,
          id: `web-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          timestamp: new Date().toLocaleTimeString(),
        },
      ],
    })),
    clearWebConsole: () => set({ webConsoleLogs: [] }),

    setSearchQuery: (query) => set({ searchQuery: query }),
    setReplaceQuery: (query) => set({ replaceQuery: query }),
    setSearchCaseSensitive: (val) => set({ searchCaseSensitive: val }),
    setSearchRegex: (val) => set({ searchRegex: val }),

    updateSettings: (newSettings) => set(state => ({
      settings: { ...state.settings, ...newSettings },
    })),

    resetWorkspace: () => {
      set({
        files: initialWorkspaceFiles,
        activeFileId: initialWorkspaceFiles[0].id,
        tabs: [{
          id: `tab-${initialWorkspaceFiles[0].id}`,
          fileId: initialWorkspaceFiles[0].id,
          title: initialWorkspaceFiles[0].name,
          path: initialWorkspaceFiles[0].path,
          language: detectLanguage(initialWorkspaceFiles[0].name),
        }],
      });
    },
  };
});
