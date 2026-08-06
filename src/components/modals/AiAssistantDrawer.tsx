import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Code2,
  Copy,
  FileSearch,
  FileText,
  FolderOpen,
  Loader2,
  Paperclip,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import { useIdeStore } from '../../store/ideStore';
import { getAiStatus, requestAiAssistance, type AiAction } from '../../services/executionService';
import { usePersistentSize } from '../../hooks/usePersistentSize';
import { ResizeHandle } from '../layout/ResizeHandle';
import { findFileById, flattenFiles, WORKSPACE_FILE_DRAG_TYPE } from '../../utils/workspaceFiles';

interface Attachment {
  key: string;
  name: string;
  content: string;
  size: number;
  source: 'workspace' | 'computer';
  workspaceFileId?: string;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  model?: string;
  operations?: string[];
}

const languageForFile = (name?: string) => {
  const extension = name?.split('.').pop()?.toLowerCase();
  if (extension === 'py') return 'python';
  if (extension === 'c' || extension === 'h') return 'c';
  if (['js', 'jsx', 'ts', 'tsx'].includes(extension || '')) return 'javascript';
  return extension || 'plaintext';
};

export const AiAssistantDrawer: React.FC = () => {
  const store = useIdeStore();
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [model, setModel] = useState('');
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [maxAttachmentBytes, setMaxAttachmentBytes] = useState(0);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [attachmentError, setAttachmentError] = useState('');
  const [showWorkspacePicker, setShowWorkspacePicker] = useState(false);
  const [workspaceQuery, setWorkspaceQuery] = useState('');
  const [isDraggingAttachment, setIsDraggingAttachment] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: 'Attach workspace or computer files, then describe what to create, fix, or modify. Approved file operations are applied directly to your workspace.' },
  ]);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const maxWidth = Math.max(320, window.innerWidth - 120);
  const [width, setWidth] = usePersistentSize('codeverse.aiDrawerWidth', 440, 320, maxWidth);
  const activeFile = useMemo(() => findFileById(store.files, store.activeFileId), [store.files, store.activeFileId]);
  const workspaceFiles = useMemo(() => flattenFiles(store.files), [store.files]);
  const filteredWorkspaceFiles = useMemo(() => {
    const query = workspaceQuery.trim().toLowerCase();
    return query ? workspaceFiles.filter((file) => file.path.toLowerCase().includes(query)) : workspaceFiles;
  }, [workspaceFiles, workspaceQuery]);

  useEffect(() => {
    if (!store.isAiDrawerOpen) return;
    void getAiStatus().then((status) => {
      setConfigured(status.configured);
      setModel(status.model);
      setMaxAttachmentBytes(status.maxAttachmentBytes);
    }).catch(() => setConfigured(false));
    if (store.aiDrawerInitialPrompt) setPrompt(store.aiDrawerInitialPrompt);
  }, [store.isAiDrawerOpen, store.aiDrawerInitialPrompt]);

  if (!store.isAiDrawerOpen) return null;

  const mergeAttachments = (next: Attachment[]) => {
    setAttachments((current) => [
      ...current.filter((item) => !next.some((file) => file.key === item.key)),
      ...next,
    ]);
  };

  const attachComputerFiles = async (files: File[]) => {
    setAttachmentError('');
    const next: Attachment[] = [];
    for (const file of files) {
      if (maxAttachmentBytes && file.size > maxAttachmentBytes) {
        setAttachmentError(`${file.name} exceeds the ${(maxAttachmentBytes / 1024).toFixed(0)} KB limit.`);
        continue;
      }
      next.push({
        key: `computer:${file.name}`,
        name: file.name,
        content: await file.text(),
        size: file.size,
        source: 'computer',
      });
    }
    mergeAttachments(next);
  };

  const attachFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    await attachComputerFiles(Array.from(event.target.files ?? []));
    event.target.value = '';
  };

  const attachWorkspaceFile = (fileId: string) => {
    setAttachmentError('');
    const file = findFileById(store.files, fileId);
    if (!file) {
      setAttachmentError('That workspace file is no longer available.');
      return;
    }
    const content = file.content ?? '';
    const size = new Blob([content]).size;
    if (maxAttachmentBytes && size > maxAttachmentBytes) {
      setAttachmentError(`${file.path} exceeds the ${(maxAttachmentBytes / 1024).toFixed(0)} KB limit.`);
      return;
    }
    mergeAttachments([{
      key: `workspace:${file.id}`,
      name: file.path.replace(/^\//, ''),
      content,
      size,
      source: 'workspace',
      workspaceFileId: file.id,
    }]);
  };

  const handleAttachmentDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingAttachment(false);
    const workspaceFileId = event.dataTransfer.getData(WORKSPACE_FILE_DRAG_TYPE)
      || event.dataTransfer.getData('text/plain');
    if (workspaceFileId) {
      attachWorkspaceFile(workspaceFileId);
      return;
    }
    if (event.dataTransfer.files.length) {
      await attachComputerFiles(Array.from(event.dataTransfer.files));
    }
  };

  const send = async (action: AiAction = 'chat', customPrompt?: string) => {
    const userText = (customPrompt ?? prompt).trim();
    if (!userText && action === 'chat') return;
    const display = userText || `${action} ${activeFile?.name || 'the workspace'}`;
    const nextMessages = [...messages, { role: 'user' as const, content: display }];
    setMessages(nextMessages);
    if (customPrompt === undefined) setPrompt('');
    setIsLoading(true);
    try {
      const currentAttachments = attachments.map((attachment) => {
        if (!attachment.workspaceFileId) return attachment;
        const currentFile = findFileById(store.files, attachment.workspaceFileId);
        return currentFile ? { ...attachment, content: currentFile.content ?? '' } : attachment;
      });
      const response = await requestAiAssistance({
        prompt: display,
        code: activeFile?.content || '',
        language: languageForFile(activeFile?.name),
        fileName: activeFile?.path,
        action,
        history: messages.slice(1).map(({ role, content }) => ({ role, content })),
        attachments: currentAttachments.map(({ name, content }) => ({ name, content })),
        workspaceFiles: workspaceFiles.map((file) => file.path),
      });
      const applied = response.operations.map((operation) => {
        store.upsertWorkspaceFile(operation.path, operation.content);
        return `${operation.type === 'create' ? 'Created' : 'Updated'} ${operation.path}`;
      });
      setModel(response.modelVersion || response.model);
      setConfigured(true);
      setMessages([...nextMessages, {
        role: 'assistant',
        content: response.reply,
        model: response.modelVersion || response.model,
        operations: applied,
      }]);
      setAttachments([]);
    } catch (error: any) {
      setMessages([...nextMessages, { role: 'assistant', content: `AI request failed: ${error?.message || 'Unknown error'}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  const hasDragFiles = (event: React.DragEvent) => (
    event.dataTransfer.types.includes(WORKSPACE_FILE_DRAG_TYPE)
    || event.dataTransfer.types.includes('Files')
    || event.dataTransfer.types.includes('text/plain')
  );

  return (
    <aside style={{ width }} className="fixed bottom-6 right-0 top-13 z-30 flex select-none flex-col border-l border-[#27272a] bg-[#18181b] shadow-2xl">
      <ResizeHandle orientation="vertical" value={width} min={320} max={maxWidth} onChange={setWidth} direction={-1} label="Resize AI assistant" className="absolute bottom-0 left-0 top-0 h-full" />
      <div className="flex items-center justify-between border-b border-[#27272a] bg-[#121215] p-3">
        <div className="flex min-w-0 items-center gap-2">
          <div className="rounded-lg border border-purple-500/30 bg-purple-600/20 p-1.5 text-purple-400"><Sparkles className="h-4 w-4" /></div>
          <div className="min-w-0"><h3 className="text-xs font-semibold text-white">CodeVerse AI Assistant</h3><p className={`truncate text-[10px] ${configured === false ? 'text-amber-400' : 'text-zinc-400'}`}>{configured === false ? 'Configure GEMINI_API_KEY and GEMINI_MODEL' : `Powered by ${model || 'configured Gemini model'}`}</p></div>
        </div>
        <button onClick={() => store.toggleAiDrawer()} aria-label="Close AI assistant" className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"><X className="h-4 w-4" /></button>
      </div>
      <div className="flex gap-1.5 overflow-x-auto border-b border-zinc-800 bg-zinc-900/50 p-2 text-[10px]">
        <ActionButton icon={<Code2 className="h-3 w-3" />} label="Explain" disabled={isLoading || (!activeFile && !attachments.length)} onClick={() => void send('explain')} />
        <ActionButton icon={<Wrench className="h-3 w-3" />} label="Fix" disabled={isLoading || (!activeFile && !attachments.length)} onClick={() => void send('fix')} />
        <ActionButton icon={<RefreshCw className="h-3 w-3" />} label="Refactor" disabled={isLoading || (!activeFile && !attachments.length)} onClick={() => void send('refactor')} />
        <ActionButton icon={<Wand2 className="h-3 w-3" />} label="Create" disabled={isLoading || !prompt.trim()} onClick={() => void send('generate', prompt)} />
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {messages.map((message, index) => (
          <div key={index} className={`flex flex-col gap-1 text-xs ${message.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className="flex items-center gap-1 text-[10px] text-zinc-500">{message.role === 'assistant' ? <><Bot className="h-3 w-3 text-purple-400" />{message.model || 'Gemini AI'}</> : 'You'}</div>
            <div className={`group relative max-w-[94%] whitespace-pre-wrap rounded-xl p-3 leading-relaxed ${message.role === 'user' ? 'rounded-tr-none bg-indigo-600 text-white' : 'rounded-tl-none border border-zinc-800 bg-zinc-900 text-zinc-200'}`}>{message.content}{message.role === 'assistant' && <button onClick={async () => { await navigator.clipboard.writeText(message.content); setCopiedIdx(index); window.setTimeout(() => setCopiedIdx(null), 1500); }} title="Copy response" className="absolute right-2 top-2 rounded bg-zinc-800 p-1 text-zinc-400 opacity-0 group-hover:opacity-100">{copiedIdx === index ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}</button>}</div>
            {message.operations?.length ? <div className="w-[94%] rounded-lg border border-emerald-700/40 bg-emerald-950/20 p-2 text-[10px] text-emerald-300">{message.operations.map((item) => <div key={item}>✓ {item}</div>)}</div> : null}
          </div>
        ))}
        {isLoading && <div className="flex items-center gap-2 rounded-xl border border-purple-500/30 bg-zinc-900/80 p-3 text-xs text-purple-400"><Loader2 className="h-4 w-4 animate-spin" /> Gemini is preparing workspace changes…</div>}
      </div>
      <div
        onDragEnter={(event) => { if (hasDragFiles(event)) setIsDraggingAttachment(true); }}
        onDragOver={(event) => { if (hasDragFiles(event)) { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; } }}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDraggingAttachment(false); }}
        onDrop={(event) => void handleAttachmentDrop(event)}
        className={`relative border-t bg-[#121215] p-3 transition-colors ${isDraggingAttachment ? 'border-purple-400 bg-purple-950/30' : 'border-[#27272a]'}`}
      >
        {isDraggingAttachment && <div className="pointer-events-none absolute inset-1 z-10 flex items-center justify-center rounded-lg border-2 border-dashed border-purple-400 bg-[#121215]/95 text-xs font-semibold text-purple-200"><FileText className="mr-2 h-4 w-4" />Drop workspace or computer files to attach</div>}
        {showWorkspacePicker && (
          <div className="mb-2 overflow-hidden rounded-lg border border-zinc-700 bg-zinc-900 shadow-xl">
            <div className="flex items-center gap-2 border-b border-zinc-800 p-2"><Search className="h-3.5 w-3.5 text-zinc-500" /><input autoFocus value={workspaceQuery} onChange={(event) => setWorkspaceQuery(event.target.value)} placeholder="Search workspace files" className="min-w-0 flex-1 bg-transparent text-xs text-white outline-none" /><button onClick={() => setShowWorkspacePicker(false)} aria-label="Close workspace file picker" className="text-zinc-500 hover:text-white"><X className="h-3.5 w-3.5" /></button></div>
            <div className="max-h-44 overflow-y-auto p-1">
              {filteredWorkspaceFiles.length ? filteredWorkspaceFiles.map((file) => {
                const attached = attachments.some((item) => item.key === `workspace:${file.id}`);
                return <button key={file.id} onClick={() => attachWorkspaceFile(file.id)} aria-label={`Attach workspace file ${file.path.replace(/^\//, '')}`} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[11px] text-zinc-300 hover:bg-zinc-800"><FileText className="h-3.5 w-3.5 shrink-0 text-indigo-400" /><span className="min-w-0 flex-1 truncate">{file.path.replace(/^\//, '')}</span>{attached && <Check className="h-3.5 w-3.5 text-emerald-400" />}</button>;
              }) : <p className="p-3 text-center text-[11px] text-zinc-500">No matching workspace files.</p>}
            </div>
          </div>
        )}
        {attachments.length > 0 && <div className="mb-2 flex flex-wrap gap-1.5">{attachments.map((file) => <div key={file.key} title={`${file.source === 'workspace' ? 'Workspace' : 'Computer'} file · ${file.size} bytes`} className="flex max-w-full items-center gap-1 rounded border border-indigo-500/30 bg-indigo-950/30 px-2 py-1 text-[10px] text-indigo-200">{file.source === 'workspace' ? <FolderOpen className="h-3 w-3 shrink-0" /> : <FileText className="h-3 w-3 shrink-0" />}<span className="truncate">{file.name}</span><button onClick={() => setAttachments((items) => items.filter((item) => item.key !== file.key))} aria-label={`Remove ${file.name}`}><X className="h-3 w-3" /></button></div>)}</div>}
        {attachmentError && <p className="mb-2 text-[10px] text-red-400">{attachmentError}</p>}
        <div className="mb-2 flex items-center gap-1.5"><button onClick={() => setShowWorkspacePicker((open) => !open)} disabled={isLoading} aria-label="Attach workspace files" className="flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-[10px] text-zinc-300 hover:border-purple-500 hover:text-white"><FileSearch className="h-3.5 w-3.5" />Workspace files</button><span className="text-[10px] text-zinc-600">or drag files here</span></div>
        <div className="flex gap-2">
          <input ref={fileInputRef} type="file" multiple className="hidden" onChange={(event) => void attachFiles(event)} />
          <button onClick={() => fileInputRef.current?.click()} disabled={isLoading} aria-label="Attach files from computer" title="Attach files from computer" className="self-end rounded-lg border border-zinc-700 bg-zinc-900 p-2.5 text-zinc-300 hover:border-purple-500 hover:text-white"><Paperclip className="h-4 w-4" /></button>
          <textarea rows={2} placeholder="Describe files to create or changes to apply…" value={prompt} onChange={(event) => setPrompt(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send(); } }} className="flex-1 resize-none rounded-lg border border-zinc-700 bg-zinc-900 p-2 text-xs text-white outline-none focus:border-purple-500" />
          <button onClick={() => void send()} disabled={isLoading || !prompt.trim()} aria-label="Send to Gemini" className="self-end rounded-lg bg-purple-600 p-2.5 text-white hover:bg-purple-500 disabled:bg-zinc-800"><Send className="h-4 w-4" /></button>
        </div>
      </div>
    </aside>
  );
};

function ActionButton({ icon, label, disabled, onClick }: { icon: React.ReactNode; label: string; disabled: boolean; onClick: () => void }) {
  return <button onClick={onClick} disabled={disabled} className="flex shrink-0 items-center gap-1 rounded border border-purple-500/30 bg-purple-900/30 px-2.5 py-1 text-purple-200 hover:bg-purple-800/50 disabled:opacity-40">{icon}{label}</button>;
}
