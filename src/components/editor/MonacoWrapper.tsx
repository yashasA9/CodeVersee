import React, { useRef, useEffect } from 'react';
import Editor, { OnMount } from '@monaco-editor/react';
import { useIdeStore } from '../../store/ideStore';
import { THEME_CONFIGS, defineMonacoThemes } from '../../utils/themeUtils';
import { SupportedLanguage } from '../../types';

interface MonacoWrapperProps {
  fileId: string | null;
  readOnly?: boolean;
}

export const MonacoWrapper: React.FC<MonacoWrapperProps> = ({ fileId, readOnly = false }) => {
  const { files, updateFileContent, settings } = useIdeStore();
  const editorRef = useRef<any>(null);

  const activeFile = React.useMemo(() => {
    const findFile = (nodes: any[]): any => {
      for (const n of nodes) {
        if (n.id === fileId) return n;
        if (n.children) {
          const found = findFile(n.children);
          if (found) return found;
        }
      }
      return null;
    };
    return fileId ? findFile(files) : null;
  }, [fileId, files]);

  const getMonacoLanguage = (lang?: SupportedLanguage, name?: string): string => {
    if (name) {
      const ext = name.split('.').pop()?.toLowerCase();
      if (ext === 'py') return 'python';
      if (ext === 'js' || ext === 'ts') return 'javascript';
      if (ext === 'c' || ext === 'h') return 'c';
      if (ext === 'html') return 'html';
      if (ext === 'css') return 'css';
      if (ext === 'json') return 'json';
      if (ext === 'md') return 'markdown';
    }
    return lang === 'c' ? 'c' : lang || 'plaintext';
  };

  const handleEditorDidMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    defineMonacoThemes(monaco);

    // Apply active theme
    const themeCfg = THEME_CONFIGS[settings.theme];
    if (themeCfg) {
      monaco.editor.setTheme(themeCfg.monacoTheme);
    }
  };

  // Handle content change with debounce for auto-save
  const handleContentChange = (value: string | undefined) => {
    if (fileId && value !== undefined) {
      updateFileContent(fileId, value);
    }
  };

  if (!activeFile) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-[#1b1b1e] text-zinc-500 select-none p-6 text-center">
        <h3 className="text-sm font-medium text-zinc-300 mb-1">No editor selected</h3>
        <p className="text-xs text-zinc-500 max-w-sm mb-4">
          Select or create a file in the Explorer on the left to start editing and executing code.
        </p>
        <kbd className="text-[10px] bg-[#151517] border border-[#303034] text-zinc-500 px-2 py-1 font-mono">
          Ctrl + Shift + P for Command Palette
        </kbd>
      </div>
    );
  }

  const monacoLang = getMonacoLanguage(undefined, activeFile.name);
  const themeCfg = THEME_CONFIGS[settings.theme] || THEME_CONFIGS['vs-dark'];

  return (
    <div className="h-full w-full relative bg-[#1b1b1e]">
      <Editor
        height="100%"
        width="100%"
        language={monacoLang}
        theme={themeCfg.monacoTheme}
        value={activeFile.content || ''}
        onChange={handleContentChange}
        onMount={handleEditorDidMount}
        options={{
          readOnly,
          fontSize: settings.fontSize,
          fontFamily: settings.fontFamily,
          tabSize: settings.tabSize,
          wordWrap: settings.wordWrap,
          minimap: { enabled: settings.minimap },
          lineNumbers: settings.lineNumbers as any,
          cursorBlinking: settings.cursorBlinking,
          automaticLayout: true,
          scrollBeyondLastLine: false,
          smoothScrolling: true,
          padding: { top: 16, bottom: 16 },
          suggestOnTriggerCharacters: true,
          renderLineHighlight: 'line',
          bracketPairColorization: { enabled: true },
        }}
      />
    </div>
  );
};
