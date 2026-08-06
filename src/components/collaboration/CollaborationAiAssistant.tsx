import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot, Check, Code2, Copy, FileSearch, FileText, FolderOpen, Loader2,
  Paperclip, RefreshCw, Search, Send, Sparkles, Wand2, Wrench, X,
} from 'lucide-react';
import { getAiStatus, requestAiAssistance, type AiAction } from '../../services/executionService';
import type { CollaborationFile } from '../../types/collaboration';
import { usePersistentSize } from '../../hooks/usePersistentSize';
import { ResizeHandle } from '../layout/ResizeHandle';
import { WORKSPACE_FILE_DRAG_TYPE } from '../../utils/workspaceFiles';

interface Attachment {
  key: string;
  name: string;
  content: string;
  size: number;
  source: 'workspace' | 'computer';
  workspacePath?: string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  model?: string;
  operations?: string[];
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  files: CollaborationFile[];
  activeFile: CollaborationFile | null;
  canEdit: boolean;
  onCreateFile: (file: CollaborationFile) => Promise<boolean>;
  onUpdateFile: (path: string, content: string) => void;
  onSelectFile: (path: string) => void;
}

export const CollaborationAiAssistant: React.FC<Props> = ({
  isOpen, onClose, files, activeFile, canEdit, onCreateFile, onUpdateFile, onSelectFile,
}) => {
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [model, setModel] = useState('');
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [maxAttachmentBytes, setMaxAttachmentBytes] = useState(0);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [attachmentError, setAttachmentError] = useState('');
  const [showWorkspacePicker, setShowWorkspacePicker] = useState(false);
  const [workspaceQuery, setWorkspaceQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'Attach shared-room or computer files, then ask Gemini to explain, fix, refactor, or create code. AI file changes are synchronized to every collaborator.' },
  ]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const maxWidth = Math.max(360, window.innerWidth - 160);
  const [width, setWidth] = usePersistentSize('codeverse.collaborationAiWidth', 460, 360, maxWidth);
  const filteredFiles = useMemo(() => {
    const query = workspaceQuery.trim().toLowerCase();
    return query ? files.filter((file) => file.path.toLowerCase().includes(query)) : files;
  }, [files, workspaceQuery]);

  useEffect(() => {
    if (!isOpen) return;
    void getAiStatus().then((status) => {
      setConfigured(status.configured);
      setModel(status.model);
      setMaxAttachmentBytes(status.maxAttachmentBytes);
    }).catch(() => setConfigured(false));
  }, [isOpen]);

  if (!isOpen) return null;

  const mergeAttachments = (next: Attachment[]) => {
    setAttachments((current) => [...current.filter((item) => !next.some((file) => file.key === item.key)), ...next]);
  };

  const attachWorkspaceFile = (path: string) => {
    setAttachmentError('');
    const file = files.find((item) => item.path === path);
    if (!file) return setAttachmentError('That shared file is no longer available.');
    const size = new Blob([file.content]).size;
    if (maxAttachmentBytes && size > maxAttachmentBytes) return setAttachmentError(`${file.name} exceeds the ${(maxAttachmentBytes / 1024).toFixed(0)} KB limit.`);
    mergeAttachments([{ key: `workspace:${file.path}`, name: file.path.replace(/^\//, ''), content: file.content, size, source: 'workspace', workspacePath: file.path }]);
  };

  const attachComputerFiles = async (input: File[]) => {
    setAttachmentError('');
    const next: Attachment[] = [];
    for (const file of input) {
      if (maxAttachmentBytes && file.size > maxAttachmentBytes) {
        setAttachmentError(`${file.name} exceeds the ${(maxAttachmentBytes / 1024).toFixed(0)} KB limit.`);
        continue;
      }
      next.push({ key: `computer:${file.name}:${file.size}`, name: file.name, content: await file.text(), size: file.size, source: 'computer' });
    }
    mergeAttachments(next);
  };

  const send = async (action: AiAction = 'chat', customPrompt?: string) => {
    const userText = (customPrompt ?? prompt).trim();
    if (!userText && action === 'chat') return;
    const display = userText || `${action} ${activeFile?.path || 'the shared workspace'}`;
    const nextMessages = [...messages, { role: 'user' as const, content: display }];
    setMessages(nextMessages);
    if (customPrompt === undefined) setPrompt('');
    setIsLoading(true);
    try {
      const currentAttachments = attachments.map((attachment) => {
        if (!attachment.workspacePath) return attachment;
        const current = files.find((file) => file.path === attachment.workspacePath);
        return current ? { ...attachment, content: current.content } : attachment;
      });
      const response = await requestAiAssistance({
        prompt: display,
        code: activeFile?.content || '',
        language: activeFile?.language || 'plaintext',
        fileName: activeFile?.path,
        action,
        history: messages.slice(1).map(({ role, content }) => ({ role, content })),
        attachments: currentAttachments.map(({ name, content }) => ({ name, content })),
        workspaceFiles: files.map((file) => file.path),
      });
      const applied: string[] = [];
      for (const operation of response.operations) {
        const path = normalizePath(operation.path);
        if (!path) {
          applied.push('Skipped an operation with an invalid path');
          continue;
        }
        if (!canEdit) {
          applied.push(`Suggested ${operation.type} ${path} (not applied: read-only access)`);
          continue;
        }
        if (operation.type === 'update') {
          if (!files.some((file) => file.path === path)) {
            applied.push(`Could not update missing file ${path}`);
            continue;
          }
          onUpdateFile(path, operation.content);
          onSelectFile(path);
          applied.push(`Updated ${path}`);
        } else {
          if (files.some((file) => file.path === path)) {
            applied.push(`Could not create ${path}: file already exists`);
            continue;
          }
          const created = await onCreateFile({
            path,
            name: path.split('/').pop() || path,
            content: operation.content,
            language: languageForPath(path),
          });
          if (created) {
            onSelectFile(path);
            applied.push(`Created ${path}`);
          } else applied.push(`Could not create ${path}`);
        }
      }
      setModel(response.modelVersion || response.model);
      setConfigured(true);
      setMessages([...nextMessages, { role: 'assistant', content: response.reply, model: response.modelVersion || response.model, operations: applied }]);
      setAttachments([]);
    } catch (error: any) {
      setMessages([...nextMessages, { role: 'assistant', content: `AI request failed: ${error?.message || 'Unknown error'}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  const acceptsDrop = (event: React.DragEvent) => event.dataTransfer.types.includes(WORKSPACE_FILE_DRAG_TYPE) || event.dataTransfer.types.includes('Files') || event.dataTransfer.types.includes('text/plain');

  return <aside style={{ width }} className="fixed bottom-0 right-0 top-11 z-40 flex select-none flex-col border-l border-[#303034] bg-[#141416] shadow-2xl">
    <ResizeHandle orientation="vertical" value={width} min={360} max={maxWidth} onChange={setWidth} direction={-1} label="Resize collaboration AI assistant" className="absolute bottom-0 left-0 top-0 h-full" />
    <div className="flex items-center justify-between border-b border-zinc-800 bg-[#121215] p-3">
      <div className="flex min-w-0 items-center gap-2"><div className="rounded-lg border border-purple-500/30 bg-purple-600/20 p-1.5 text-purple-400"><Sparkles className="h-4 w-4" /></div><div className="min-w-0"><h3 className="text-xs font-semibold text-white">Collaboration AI Assistant</h3><p className={`truncate text-[10px] ${configured === false ? 'text-amber-400' : 'text-zinc-400'}`}>{configured === false ? 'Configure GEMINI_API_KEY and GEMINI_MODEL' : `Powered by ${model || 'Gemini'}`}</p></div></div>
      <button onClick={onClose} aria-label="Close AI assistant" className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"><X className="h-4 w-4" /></button>
    </div>
    {!canEdit && <div className="border-b border-amber-800/50 bg-amber-950/30 px-3 py-2 text-[10px] text-amber-300">You can ask and attach files, but AI file operations require Edit access.</div>}
    <div className="flex gap-1.5 overflow-x-auto border-b border-zinc-800 bg-zinc-900/50 p-2 text-[10px]">
      <Action icon={<Code2 className="h-3 w-3" />} label="Explain" disabled={isLoading || (!activeFile && !attachments.length)} onClick={() => void send('explain')} />
      <Action icon={<Wrench className="h-3 w-3" />} label="Fix" disabled={isLoading || (!activeFile && !attachments.length)} onClick={() => void send('fix')} />
      <Action icon={<RefreshCw className="h-3 w-3" />} label="Refactor" disabled={isLoading || (!activeFile && !attachments.length)} onClick={() => void send('refactor')} />
      <Action icon={<Wand2 className="h-3 w-3" />} label="Create" disabled={isLoading || !prompt.trim()} onClick={() => void send('generate', prompt)} />
    </div>
    <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
      {messages.map((message, index) => <div key={index} className={`flex flex-col gap-1 text-xs ${message.role === 'user' ? 'items-end' : 'items-start'}`}>
        <div className="flex items-center gap-1 text-[10px] text-zinc-500">{message.role === 'assistant' ? <><Bot className="h-3 w-3 text-purple-400" />{message.model || 'Gemini AI'}</> : 'You'}</div>
        <div className={`group relative max-w-[94%] whitespace-pre-wrap rounded-xl p-3 leading-relaxed ${message.role === 'user' ? 'rounded-tr-none bg-indigo-600 text-white' : 'rounded-tl-none border border-zinc-800 bg-zinc-900 text-zinc-200'}`}>{message.content}{message.role === 'assistant' && <button onClick={async () => { await navigator.clipboard.writeText(message.content); setCopiedIndex(index); window.setTimeout(() => setCopiedIndex(null), 1500); }} title="Copy response" className="absolute right-2 top-2 rounded bg-zinc-800 p-1 text-zinc-400 opacity-0 group-hover:opacity-100">{copiedIndex === index ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}</button>}</div>
        {message.operations?.length ? <div className="w-[94%] rounded-lg border border-emerald-700/40 bg-emerald-950/20 p-2 text-[10px] text-emerald-300">{message.operations.map((item) => <div key={item}>✓ {item}</div>)}</div> : null}
      </div>)}
      {isLoading && <div className="flex items-center gap-2 rounded-xl border border-purple-500/30 bg-zinc-900/80 p-3 text-xs text-purple-400"><Loader2 className="h-4 w-4 animate-spin" />Gemini is working with the shared files...</div>}
    </div>
    <div
      onDragEnter={(event) => { if (acceptsDrop(event)) setIsDragging(true); }}
      onDragOver={(event) => { if (acceptsDrop(event)) { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; } }}
      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false); }}
      onDrop={(event) => { event.preventDefault(); event.stopPropagation(); setIsDragging(false); const path = event.dataTransfer.getData(WORKSPACE_FILE_DRAG_TYPE) || event.dataTransfer.getData('text/plain'); if (path && files.some((file) => file.path === path)) attachWorkspaceFile(path); else if (event.dataTransfer.files.length) void attachComputerFiles(Array.from(event.dataTransfer.files)); }}
      className={`relative border-t bg-[#121215] p-3 ${isDragging ? 'border-purple-400 bg-purple-950/30' : 'border-zinc-800'}`}
    >
      {isDragging && <div className="pointer-events-none absolute inset-1 z-10 flex items-center justify-center rounded-lg border-2 border-dashed border-purple-400 bg-[#121215]/95 text-xs font-semibold text-purple-200"><FileText className="mr-2 h-4 w-4" />Drop shared-room or computer files</div>}
      {showWorkspacePicker && <div className="mb-2 overflow-hidden rounded-lg border border-zinc-700 bg-zinc-900 shadow-xl"><div className="flex items-center gap-2 border-b border-zinc-800 p-2"><Search className="h-3.5 w-3.5 text-zinc-500" /><input autoFocus value={workspaceQuery} onChange={(event) => setWorkspaceQuery(event.target.value)} placeholder="Search shared files" className="min-w-0 flex-1 bg-transparent text-xs text-white outline-none" /><button onClick={() => setShowWorkspacePicker(false)} aria-label="Close shared file picker" className="text-zinc-500 hover:text-white"><X className="h-3.5 w-3.5" /></button></div><div className="max-h-40 overflow-y-auto p-1">{filteredFiles.length ? filteredFiles.map((file) => { const attached = attachments.some((item) => item.workspacePath === file.path); return <button key={file.path} onClick={() => attachWorkspaceFile(file.path)} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[11px] text-zinc-300 hover:bg-zinc-800"><FileText className="h-3.5 w-3.5 shrink-0 text-indigo-400" /><span className="min-w-0 flex-1 truncate">{file.path.replace(/^\//, '')}</span>{attached && <Check className="h-3.5 w-3.5 text-emerald-400" />}</button>; }) : <p className="p-3 text-center text-[11px] text-zinc-500">No matching shared files.</p>}</div></div>}
      {attachments.length > 0 && <div className="mb-2 flex flex-wrap gap-1.5">{attachments.map((file) => <div key={file.key} className="flex max-w-full items-center gap-1 rounded border border-indigo-500/30 bg-indigo-950/30 px-2 py-1 text-[10px] text-indigo-200">{file.source === 'workspace' ? <FolderOpen className="h-3 w-3" /> : <FileText className="h-3 w-3" />}<span className="truncate">{file.name}</span><button onClick={() => setAttachments((items) => items.filter((item) => item.key !== file.key))} aria-label={`Remove ${file.name}`}><X className="h-3 w-3" /></button></div>)}</div>}
      {attachmentError && <p className="mb-2 text-[10px] text-red-400">{attachmentError}</p>}
      <div className="mb-2 flex items-center gap-1.5"><button onClick={() => setShowWorkspacePicker((value) => !value)} disabled={isLoading} className="flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-[10px] text-zinc-300 hover:border-purple-500"><FileSearch className="h-3.5 w-3.5" />Shared files</button><span className="text-[10px] text-zinc-600">or drag here</span></div>
      <div className="flex gap-2"><input ref={fileInputRef} type="file" multiple className="hidden" onChange={(event) => { void attachComputerFiles(Array.from(event.target.files || [])); event.target.value = ''; }} /><button onClick={() => fileInputRef.current?.click()} title="Attach files from computer" className="self-end rounded-lg border border-zinc-700 bg-zinc-900 p-2.5 text-zinc-300 hover:border-purple-500"><Paperclip className="h-4 w-4" /></button><textarea rows={2} placeholder="Describe code to create or change..." value={prompt} onChange={(event) => setPrompt(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send(); } }} className="flex-1 resize-none rounded-lg border border-zinc-700 bg-zinc-900 p-2 text-xs text-white outline-none focus:border-purple-500" /><button onClick={() => void send()} disabled={isLoading || !prompt.trim()} aria-label="Send to Gemini" className="self-end rounded-lg bg-purple-600 p-2.5 text-white hover:bg-purple-500 disabled:bg-zinc-800"><Send className="h-4 w-4" /></button></div>
    </div>
  </aside>;
};

function Action({ icon, label, disabled, onClick }: { icon: React.ReactNode; label: string; disabled: boolean; onClick: () => void }) {
  return <button onClick={onClick} disabled={disabled} className="flex shrink-0 items-center gap-1 rounded border border-purple-500/30 bg-purple-900/30 px-2.5 py-1 text-purple-200 hover:bg-purple-800/50 disabled:opacity-40">{icon}{label}</button>;
}

function normalizePath(input: string): string | null {
  const parts = input.replace(/\\/g, '/').split('/').filter((part) => part && part !== '.');
  if (!parts.length || parts.some((part) => part === '..')) return null;
  return `/${parts.join('/')}`;
}

function languageForPath(path: string): CollaborationFile['language'] {
  const extension = path.split('.').pop()?.toLowerCase();
  if (extension === 'py') return 'python';
  if (['js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs'].includes(extension || '')) return 'javascript';
  if (['c', 'h'].includes(extension || '')) return 'c';
  if (['cpp', 'cc', 'cxx', 'hpp'].includes(extension || '')) return 'cpp';
  if (extension === 'java') return 'java';
  if (extension === 'go') return 'go';
  if (extension === 'rs') return 'rust';
  if (['html', 'htm'].includes(extension || '')) return 'html';
  if (extension === 'css') return 'css';
  if (extension === 'json') return 'json';
  if (extension === 'md') return 'markdown';
  return 'plaintext';
}
