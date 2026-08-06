import React, { useRef } from 'react';
import { useIdeStore } from '../../store/ideStore';
import { MonacoWrapper } from './MonacoWrapper';

export const SplitEditor: React.FC = () => {
  const { activeFileId, activeSplitFileId, isSplitView, files } = useIdeStore();
  const containerRef = useRef<HTMLDivElement>(null);
  const [splitPercent, setSplitPercent] = React.useState(() => {
    const stored = Number(window.localStorage.getItem('codeverse.editorSplit'));
    return Number.isFinite(stored) && stored >= 20 && stored <= 80 ? stored : 50;
  });

  if (!isSplitView) {
    return <MonacoWrapper fileId={activeFileId} />;
  }

  // Select a secondary file when the user has not chosen one yet.
  const secondaryFileId = activeSplitFileId || (files.find(f => f.id !== activeFileId && f.type === 'file')?.id || activeFileId);

  const startResize = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const bounds = containerRef.current?.getBoundingClientRect();
    if (!bounds) return;
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';
    const move = (moveEvent: PointerEvent) => {
      const next = Math.max(20, Math.min(80, ((moveEvent.clientX - bounds.left) / bounds.width) * 100));
      setSplitPercent(next);
      window.localStorage.setItem('codeverse.editorSplit', String(next));
    };
    const stop = () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop, { once: true });
  };

  return (
    <div ref={containerRef} style={{ gridTemplateColumns: `${splitPercent}% 3px minmax(0, 1fr)` }} className="grid h-full w-full bg-[#1b1b1e] overflow-hidden">
      <div className="h-full w-full relative">
        <div className="absolute top-1 right-3 z-10 text-[9px] bg-[#111113] px-2 py-0.5 text-zinc-500 border border-[#303034] font-mono">
          Editor Pane 1
        </div>
        <MonacoWrapper fileId={activeFileId} />
      </div>

      <div role="separator" tabIndex={0} aria-label="Resize split editors" aria-orientation="vertical" onPointerDown={startResize} className="z-20 h-full cursor-ew-resize bg-[#252528] hover:bg-blue-500 focus:bg-blue-500 outline-none" />

      <div className="h-full w-full relative">
        <div className="absolute top-1 right-3 z-10 text-[9px] bg-[#111113] px-2 py-0.5 text-zinc-500 border border-[#303034] font-mono">
          Editor Pane 2
        </div>
        <MonacoWrapper fileId={secondaryFileId} />
      </div>
    </div>
  );
};
