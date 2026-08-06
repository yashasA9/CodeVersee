import React from 'react';
import { X, FileCode, Columns } from 'lucide-react';
import { useIdeStore } from '../../store/ideStore';

export const EditorTabs: React.FC = () => {
  const { tabs, activeFileId, openFile, closeTab, isSplitView, toggleSplitView } = useIdeStore();

  if (tabs.length === 0) {
    return (
      <div className="h-9 bg-[#141416] border-b border-[#252528] flex items-center px-3 text-[11px] text-zinc-600">
        No open editors
      </div>
    );
  }

  return (
    <div className="h-9 bg-[#141416] border-b border-[#252528] flex items-center justify-between overflow-x-auto select-none">
      <div className="flex h-full items-center overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const isActive = tab.fileId === activeFileId;
          return (
            <div
              key={tab.id}
              onClick={() => openFile(tab.fileId)}
              className={`group flex h-full items-center gap-2 border-r border-[#252528] px-3 text-[11px] cursor-pointer border-t transition-colors min-w-28 max-w-44 ${
                isActive
                  ? 'bg-[#1b1b1e] text-zinc-100 font-medium border-blue-500'
                  : 'bg-[#141416] text-zinc-500 hover:text-zinc-200 hover:bg-[#18181b] border-transparent'
              }`}
            >
              <FileCode className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span className="truncate flex-1">{tab.title}</span>

              {tab.isDirty && (
                <div className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
              )}

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
                className="opacity-0 group-hover:opacity-100 hover:bg-zinc-700/80 p-0.5 text-zinc-400 hover:text-white transition-opacity"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-1 pl-2">
        <button
          onClick={toggleSplitView}
          title="Toggle Side-by-Side Split Editor"
          className={`mr-1.5 p-1.5 text-xs transition-colors ${
            isSplitView ? 'bg-blue-600 text-white' : 'text-zinc-500 hover:text-white hover:bg-zinc-800'
          }`}
        >
          <Columns className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
