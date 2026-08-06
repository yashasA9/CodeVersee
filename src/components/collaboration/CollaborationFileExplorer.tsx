import React, { useMemo, useState } from 'react';
import { Clock3, File, FilePenLine, FilePlus2, Files, History, Trash2, X } from 'lucide-react';
import type { CollaborationActivity, CollaborationFile } from '../../types/collaboration';
import { WORKSPACE_FILE_DRAG_TYPE } from '../../utils/workspaceFiles';

interface Props {
  files: CollaborationFile[];
  activity: CollaborationActivity[];
  activePath: string | null;
  onSelect: (path: string) => void;
  onCreate: (path: string) => Promise<boolean>;
  onDelete: (path: string) => Promise<boolean>;
  onRename: (path: string, newPath: string) => Promise<boolean>;
  width: number;
  canEdit: boolean;
}

export const CollaborationFileExplorer: React.FC<Props> = ({
  files,
  activity,
  activePath,
  onSelect,
  onCreate,
  onDelete,
  onRename,
  width,
  canEdit,
}) => {
  const [view, setView] = useState<'files' | 'activity'>('files');
  const [isCreating, setIsCreating] = useState(false);
  const [path, setPath] = useState('');
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const recentActivity = useMemo(() => [...activity].reverse(), [activity]);

  const submitCreate = async () => {
    const nextPath = path.trim();
    if (!nextPath) return;
    if (await onCreate(nextPath)) {
      setPath('');
      setIsCreating(false);
    }
  };

  const submitRename = async () => {
    if (!renamingPath || !renameValue.trim()) return;
    if (await onRename(renamingPath, renameValue.trim())) {
      setRenamingPath(null);
      setRenameValue('');
    }
  };

  return (
    <aside style={{ width }} className="flex shrink-0 flex-col bg-[#121214] text-xs text-zinc-300">
      <div className="flex h-10 items-center border-b border-[#252528] px-1">
        <button onClick={() => setView('files')} className={`flex h-full flex-1 items-center justify-center gap-1 border-b text-[9px] font-semibold uppercase tracking-[0.13em] ${view === 'files' ? 'border-blue-500 text-zinc-200' : 'border-transparent text-zinc-600 hover:text-zinc-300'}`}><Files className="h-3.5 w-3.5" />Files</button>
        <button onClick={() => setView('activity')} className={`relative flex h-full flex-1 items-center justify-center gap-1 border-b text-[9px] font-semibold uppercase tracking-[0.13em] ${view === 'activity' ? 'border-blue-500 text-zinc-200' : 'border-transparent text-zinc-600 hover:text-zinc-300'}`}><History className="h-3.5 w-3.5" />Activity{activity.length > 0 && <span className="bg-[#29292d] px-1.5 text-[9px] text-zinc-400">{activity.length}</span>}</button>
        {view === 'files' && canEdit && <button onClick={() => setIsCreating(true)} title="Create shared file" className="ml-1 p-1.5 text-zinc-500 hover:bg-[#202023] hover:text-zinc-200"><FilePlus2 className="h-3.5 w-3.5" /></button>}
      </div>

      {view === 'files' ? <>
        {!canEdit && <div className="border-b border-amber-900/40 bg-amber-950/20 px-2 py-1.5 text-[10px] text-amber-300">Read-only access</div>}
        {isCreating && canEdit && <form onSubmit={(event) => { event.preventDefault(); void submitCreate(); }} className="border-b border-[#252528] p-2"><input autoFocus value={path} onChange={(event) => setPath(event.target.value)} placeholder="folder/file.ext" className="w-full border border-blue-500 bg-[#0f0f11] px-2 py-1.5 text-white outline-none" /><div className="mt-1 flex gap-1"><button className="bg-blue-600 px-2 py-1 text-[10px] text-white">Create</button><button type="button" onClick={() => { setIsCreating(false); setPath(''); }} className="px-2 py-1 text-[10px] text-zinc-500">Cancel</button></div></form>}
        <div className="min-h-0 flex-1 overflow-y-auto p-1">
          {files.length === 0 ? <p className="p-4 text-center text-zinc-500">No shared files yet. Create one to start collaborating.</p> : files.map((file) => (
            <div
              key={file.path}
              draggable
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = 'copy';
                event.dataTransfer.setData(WORKSPACE_FILE_DRAG_TYPE, file.path);
                event.dataTransfer.setData('text/plain', file.path);
              }}
              className={`group border-l px-2 py-1.5 ${activePath === file.path ? 'border-blue-500 bg-[#242429] text-zinc-100' : 'border-transparent text-zinc-400 hover:bg-[#1b1b1e]'}`}
            >
              {renamingPath === file.path ? <form onSubmit={(event) => { event.preventDefault(); void submitRename(); }} className="flex items-center gap-1"><input autoFocus value={renameValue} onChange={(event) => setRenameValue(event.target.value)} onKeyDown={(event) => { if (event.key === 'Escape') setRenamingPath(null); }} className="min-w-0 flex-1 border border-blue-500 bg-[#0f0f11] px-1.5 py-1 text-[11px] text-white outline-none" /><button title="Cancel rename" type="button" onClick={() => setRenamingPath(null)} className="p-1 text-zinc-500"><X className="h-3 w-3" /></button></form> : <>
                <div className="flex items-center gap-1">
                  <button onClick={() => onSelect(file.path)} className="flex min-w-0 flex-1 items-center gap-1.5 text-left"><File className="h-3.5 w-3.5 shrink-0 text-blue-400" /><span className="truncate" title={file.path}>{file.path.replace(/^\//, '')}</span></button>
                  {canEdit && <button onClick={() => { setRenamingPath(file.path); setRenameValue(file.path.replace(/^\//, '')); }} title={`Rename ${file.name}`} className="rounded p-1 text-zinc-600 opacity-0 hover:bg-zinc-700 hover:text-zinc-200 group-hover:opacity-100"><FilePenLine className="h-3 w-3" /></button>}
                  {canEdit && <button onClick={() => void onDelete(file.path)} title={`Delete ${file.name}`} className="rounded p-1 text-zinc-600 opacity-0 hover:bg-red-950 hover:text-red-300 group-hover:opacity-100"><Trash2 className="h-3 w-3" /></button>}
                </div>
                <button onClick={() => onSelect(file.path)} className="mt-0.5 block w-full truncate pl-5 text-left text-[9px] text-zinc-500" title={file.lastModifiedAt ? new Date(file.lastModifiedAt).toLocaleString() : undefined}>{file.lastModifiedBy ? `Modified by ${file.lastModifiedBy}` : 'Shared file'}{file.version ? ` · v${file.version}` : ''}</button>
              </>}
            </div>
          ))}
        </div>
      </> : <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {recentActivity.length === 0 ? <p className="p-4 text-center text-zinc-500">Code and file changes will appear here.</p> : <div className="space-y-2">{recentActivity.map((item) => (
          <button key={item.id} onClick={() => item.type !== 'file-delete' && onSelect(item.path)} className="block w-full border border-[#2a2a2e] bg-[#161618] p-2 text-left hover:border-[#3b3b40]">
            <div className="flex items-center justify-between gap-2"><span className="truncate font-semibold text-zinc-200">{item.username}</span><span className="shrink-0 text-[9px] text-zinc-600">{formatActivityTime(item.timestamp)}</span></div>
            <p className="mt-1 text-[10px] leading-relaxed text-zinc-400">{item.summary}</p>
            {item.type === 'code-change' && (item.beforeSnippet || item.afterSnippet) && <div className="mt-1.5 space-y-1 overflow-hidden rounded border border-zinc-800 bg-[#121215] font-mono text-[9px] leading-relaxed">{item.beforeSnippet && <pre className="max-h-16 overflow-auto whitespace-pre-wrap border-l-2 border-red-500/70 bg-red-950/20 px-1.5 py-1 text-red-300">- {item.beforeSnippet}</pre>}{item.afterSnippet && <pre className="max-h-16 overflow-auto whitespace-pre-wrap border-l-2 border-emerald-500/70 bg-emerald-950/20 px-1.5 py-1 text-emerald-300">+ {item.afterSnippet}</pre>}</div>}
            <div className="mt-1 flex items-center gap-1 truncate font-mono text-[9px] text-indigo-400"><Clock3 className="h-2.5 w-2.5 shrink-0" />{item.path}{item.version ? ` · v${item.version}` : ''}</div>
          </button>
        ))}</div>}
      </div>}
    </aside>
  );
};

function formatActivityTime(timestamp: string): string {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
