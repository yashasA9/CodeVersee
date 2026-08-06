import React from 'react';
import { ChevronRight, FileCode, Folder } from 'lucide-react';
import { useIdeStore } from '../../store/ideStore';

export const Breadcrumbs: React.FC = () => {
  const { activeFileId, files } = useIdeStore();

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

  if (!activeFile) return null;

  const pathSegments = activeFile.path.split('/').filter(Boolean);

  return (
    <div className="h-7 bg-[#171719] border-b border-[#252528] flex items-center px-3 text-[10px] text-zinc-500 select-none overflow-x-auto gap-1">
      <span className="flex items-center gap-1 text-zinc-500 hover:text-zinc-300 cursor-pointer">
        <Folder className="w-3.5 h-3.5 text-zinc-500" /> CodeVerse
      </span>

      {pathSegments.map((segment, idx) => {
        const isLast = idx === pathSegments.length - 1;
        return (
          <React.Fragment key={idx}>
            <ChevronRight className="w-3 h-3 text-zinc-600 shrink-0" />
            <span
              className={`flex items-center gap-1 ${
                isLast ? 'text-zinc-200 font-medium' : 'text-zinc-400 hover:text-zinc-300'
              }`}
            >
              {isLast && <FileCode className="w-3 h-3 text-blue-400 shrink-0" />}
              {segment}
            </span>
          </React.Fragment>
        );
      })}
    </div>
  );
};
