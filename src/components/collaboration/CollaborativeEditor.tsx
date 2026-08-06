import React, { useRef, useEffect, useCallback, useMemo } from 'react';
import Editor, { OnMount } from '@monaco-editor/react';
import type { editor as MonacoEditor } from 'monaco-editor';
import {
  RemoteCursor,
  RoomLanguage,
  LANGUAGE_OPTIONS,
  RoomOutput,
  CollaborationFile,
} from '../../types/collaboration';
import { CheckCircle2, Clock3, GitCommitHorizontal, XCircle, Loader2, Terminal, UserRound } from 'lucide-react';

interface CollaborativeEditorProps {
  file: CollaborationFile;
  code: string;
  language: RoomLanguage;
  output: RoomOutput;
  remoteCursors: RemoteCursor[];
  onCodeChange: (code: string) => void;
  onCursorChange: (cursor: RemoteCursor['cursor']) => void;
  canEdit: boolean;
}

function getMonacoLanguage(lang: RoomLanguage): string {
  return LANGUAGE_OPTIONS.find((l) => l.value === lang)?.monaco ?? 'plaintext';
}

export const CollaborativeEditor: React.FC<CollaborativeEditorProps> = React.memo(
  ({ file, code, language, output, remoteCursors, onCodeChange, onCursorChange, canEdit }) => {
    const editorRef = useRef<MonacoEditor.IStandaloneCodeEditor | null>(null);
    const monacoRef = useRef<typeof import('monaco-editor') | null>(null);
    const decorationsRef = useRef<MonacoEditor.IEditorDecorationsCollection | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const widgetMapRef = useRef<Map<string, MonacoEditor.IContentWidget>>(new Map());
    const cursorPositionsRef = useRef<Map<string, RemoteCursor>>(new Map());

    const handleEditorMount: OnMount = useCallback((editor, monaco) => {
      editorRef.current = editor;
      monacoRef.current = monaco;
      decorationsRef.current = editor.createDecorationsCollection([]);

      editor.onDidChangeCursorSelection(() => {
        const position = editor.getPosition();
        const selection = editor.getSelection();
        if (!position) return;

        onCursorChange({
          lineNumber: position.lineNumber,
          column: position.column,
          selectionStartLineNumber: selection?.startLineNumber,
          selectionStartColumn: selection?.startColumn,
          selectionEndLineNumber: selection?.endLineNumber,
          selectionEndColumn: selection?.endColumn,
        });
      });
    }, [onCursorChange]);

    useEffect(() => {
      const editor = editorRef.current;
      const monaco = monacoRef.current;
      if (!editor || !monaco || !decorationsRef.current) return;

      const newDecorations: MonacoEditor.IModelDeltaDecoration[] = [];

      remoteCursors.forEach((remote) => {
        cursorPositionsRef.current.set(remote.socketId, remote);
        const { cursor, color, username } = remote;

        if (
          cursor.selectionStartLineNumber &&
          cursor.selectionStartColumn &&
          cursor.selectionEndLineNumber &&
          cursor.selectionEndColumn &&
          (cursor.selectionStartLineNumber !== cursor.selectionEndLineNumber ||
            cursor.selectionStartColumn !== cursor.selectionEndColumn)
        ) {
          newDecorations.push({
            range: new monaco.Range(
              cursor.selectionStartLineNumber,
              cursor.selectionStartColumn,
              cursor.selectionEndLineNumber,
              cursor.selectionEndColumn,
            ),
            options: {
              className: 'remote-selection',
              inlineClassName: `remote-selection-${remote.socketId}`,
              overviewRuler: { color, position: monaco.editor.OverviewRulerLane.Full },
            },
          });
        }

        newDecorations.push({
          range: new monaco.Range(cursor.lineNumber, cursor.column, cursor.lineNumber, cursor.column),
          options: {
            beforeContentClassName: 'remote-cursor-line',
            className: `remote-cursor-${remote.socketId}`,
            stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
          },
        });

        const widgetId = `cursor-widget-${remote.socketId}`;
        let widget = widgetMapRef.current.get(remote.socketId);

        if (!widget) {
          const socketId = remote.socketId;
          widget = {
            getId: () => widgetId,
            getDomNode: () => {
              const node = document.createElement('div');
              node.className = 'remote-cursor-label';
              node.style.backgroundColor = color;
              node.style.color = '#fff';
              node.style.fontSize = '11px';
              node.style.padding = '1px 6px';
              node.style.borderRadius = '3px 3px 3px 0';
              node.style.position = 'relative';
              node.style.whiteSpace = 'nowrap';
              node.style.pointerEvents = 'none';
              node.style.zIndex = '10';
              node.textContent = username;
              return node;
            },
            getPosition: () => {
              const current = cursorPositionsRef.current.get(socketId);
              const pos = current?.cursor ?? cursor;
              return {
                position: { lineNumber: pos.lineNumber, column: pos.column },
                preference: [monaco.editor.ContentWidgetPositionPreference.EXACT],
              };
            },
          };
          widgetMapRef.current.set(remote.socketId, widget);
          editor.addContentWidget(widget);
        } else {
          const domNode = widget.getDomNode();
          if (domNode) {
            domNode.textContent = username;
            domNode.style.backgroundColor = color;
          }
          editor.layoutContentWidget(widget);
        }
      });

      const activeSocketIds = new Set(remoteCursors.map((r) => r.socketId));
      widgetMapRef.current.forEach((widget, socketId) => {
        if (!activeSocketIds.has(socketId)) {
          editor.removeContentWidget(widget);
          widgetMapRef.current.delete(socketId);
          cursorPositionsRef.current.delete(socketId);
          document.getElementById(`remote-cursor-style-${socketId}`)?.remove();
        }
      });

      decorationsRef.current.set(newDecorations);

      remoteCursors.forEach((remote) => {
        const styleId = `remote-cursor-style-${remote.socketId}`;
        let styleEl = document.getElementById(styleId);
        if (!styleEl) {
          styleEl = document.createElement('style');
          styleEl.id = styleId;
          document.head.appendChild(styleEl);
        }
        styleEl.textContent = `
          .remote-cursor-${remote.socketId}::before {
            content: '';
            display: inline-block;
            width: 2px;
            height: 18px;
            background-color: ${remote.color};
            margin-left: -1px;
            vertical-align: middle;
          }
          .remote-selection-${remote.socketId} {
            background-color: ${remote.color}33;
          }
        `;
      });
    }, [remoteCursors]);

    useEffect(() => {
      return () => {
        const editor = editorRef.current;
        if (editor) {
          widgetMapRef.current.forEach((widget) => {
            editor.removeContentWidget(widget);
          });
        }
        widgetMapRef.current.clear();
        document.querySelectorAll('[id^="remote-cursor-style-"]').forEach((node) => node.remove());
      };
    }, []);

    const monacoLang = useMemo(() => getMonacoLanguage(language), [language]);

    return (
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex h-8 shrink-0 items-center gap-3 border-b border-[#252528] bg-[#151517] px-3 text-[10px] text-zinc-500">
          <span className="flex min-w-0 items-center gap-1.5 truncate text-zinc-400"><UserRound className="h-3 w-3 text-blue-400" />Last modified by <strong className="font-semibold text-zinc-200">{file.lastModifiedBy || 'Unknown'}</strong></span>
          {file.lastModifiedAt && <span className="flex shrink-0 items-center gap-1" title={new Date(file.lastModifiedAt).toLocaleString()}><Clock3 className="h-3 w-3" />{new Date(file.lastModifiedAt).toLocaleTimeString()}</span>}
          {file.version && <span className="ml-auto flex shrink-0 items-center gap-1 font-mono"><GitCommitHorizontal className="h-3 w-3" />v{file.version}</span>}
          {!canEdit && <span className="rounded border border-amber-800/60 bg-amber-950/40 px-2 py-0.5 font-semibold text-amber-300">READ ONLY</span>}
        </div>
        <div ref={containerRef} className="flex-1 min-h-0 relative bg-[#1b1b1e]">
          <Editor
            height="100%"
            width="100%"
            language={monacoLang}
            theme="vs-dark"
            value={code}
            onChange={(value) => { if (canEdit) onCodeChange(value ?? ''); }}
            onMount={handleEditorMount}
            options={{
              fontSize: 14,
              fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
              tabSize: 2,
              wordWrap: 'on',
              minimap: { enabled: true },
              lineNumbers: 'on',
              automaticLayout: true,
              scrollBeyondLastLine: false,
              smoothScrolling: true,
              padding: { top: 16, bottom: 16 },
              renderLineHighlight: 'line',
              bracketPairColorization: { enabled: true },
              readOnly: !canEdit,
              readOnlyMessage: { value: 'The host has granted you read-only access.' },
            }}
          />
        </div>

        <div className={`${output.status === 'idle' ? 'h-8' : 'h-40'} shrink-0 border-t border-[#27272a] bg-[#121215] flex flex-col transition-[height]`}>
          <div className="h-8 px-3 flex items-center justify-between border-b border-[#27272a] bg-[#18181b]">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-300">
              <Terminal className="w-3.5 h-3.5 text-emerald-400" />
              Output
              {output.runBy && (
                <span className="text-zinc-500 font-normal ml-1">— run by {output.runBy}</span>
              )}
            </div>
            <div className="flex items-center gap-2 text-[10px] text-zinc-500">
              {output.status === 'running' ? (
                <span className="flex items-center gap-1 text-amber-400">
                  <Loader2 className="w-3 h-3 animate-spin" /> Running...
                </span>
              ) : output.status === 'success' ? (
                <span className="flex items-center gap-1 text-emerald-400">
                  <CheckCircle2 className="w-3 h-3" /> Success ({output.executionTime}ms)
                </span>
              ) : output.status === 'error' ? (
                <span className="flex items-center gap-1 text-red-400">
                  <XCircle className="w-3 h-3" /> Error
                </span>
              ) : (
                <span>Ready</span>
              )}
            </div>
          </div>
          {output.status !== 'idle' && <div className="flex-1 overflow-y-auto p-3 font-mono text-xs">
            {output.stdout && (
              <pre className="text-zinc-200 whitespace-pre-wrap leading-relaxed">{output.stdout}</pre>
            )}
            {output.stderr && (
              <pre className="text-red-300 whitespace-pre-wrap leading-relaxed mt-2">{output.stderr}</pre>
            )}
          </div>}
        </div>
      </div>
    );
  },
);

CollaborativeEditor.displayName = 'CollaborativeEditor';
