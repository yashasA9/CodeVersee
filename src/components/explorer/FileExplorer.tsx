import React, { useState } from 'react';
import { FilePlus, FolderPlus, RefreshCw } from 'lucide-react';
import { useIdeStore } from '../../store/ideStore';
import { FileItem } from './FileItem';

export const FileExplorer: React.FC = () => {
  const { files, createFile, resetWorkspace } = useIdeStore();
  const [isCreatingNew, setIsCreatingNew] = useState<'file' | 'folder' | null>(null);
  const [newItemName, setNewItemName] = useState('');

  const handleCreateSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (newItemName.trim() && isCreatingNew) {
      createFile(newItemName.trim(), isCreatingNew, null);
    }
    setIsCreatingNew(null);
    setNewItemName('');
  };

  return (
    <div className="h-full flex flex-col bg-[#121214] text-zinc-300 select-none">
      {/* Header Bar */}
      <div className="h-10 px-3 border-b border-[#252528] flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
          Explorer
        </span>
        <div className="flex items-center gap-1 text-zinc-400">
          <button
            onClick={() => setIsCreatingNew('file')}
            title="New Root File"
            className="p-1.5 hover:text-white hover:bg-[#202023] transition-colors"
          >
            <FilePlus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setIsCreatingNew('folder')}
            title="New Root Folder"
            className="p-1.5 hover:text-white hover:bg-[#202023] transition-colors"
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => resetWorkspace()}
            title="Refresh / Reset Workspace"
            className="p-1.5 hover:text-white hover:bg-[#202023] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Root Input form for new file / folder */}
      {isCreatingNew && (
        <form onSubmit={handleCreateSubmit} className="p-2 border-b border-zinc-800">
          <input
            type="text"
            autoFocus
            placeholder={`New root ${isCreatingNew} name...`}
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            onBlur={() => handleCreateSubmit()}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setIsCreatingNew(null);
            }}
          className="w-full bg-[#0f0f11] border border-blue-500 text-white text-xs px-2 py-1 outline-none"
          />
        </form>
      )}

      {/* Workspace Directory Tree */}
      <div className="flex-1 overflow-y-auto py-1 scrollbar-thin scrollbar-thumb-zinc-700">
        <div className="mb-1 px-3 py-2 text-[9px] font-semibold text-zinc-600 uppercase tracking-[0.16em]">
          <span>Workspace</span>
        </div>

        {files.length === 0 ? (
          <div className="p-4 text-center text-xs text-zinc-500">
            No files in workspace. Click + to create a file.
          </div>
        ) : (
          files.map((node) => <FileItem key={node.id} node={node} depth={0} />)
        )}
      </div>
    </div>
  );
};
