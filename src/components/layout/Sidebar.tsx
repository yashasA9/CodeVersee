import React from 'react';
import { useIdeStore } from '../../store/ideStore';
import { FileExplorer } from '../explorer/FileExplorer';
import { SearchPanel } from '../search/SearchPanel';
import { RunDebugPanel } from '../debug/RunDebugPanel';
import { ExtensionsPanel } from '../extensions/ExtensionsPanel';
import { SettingsPanel } from '../settings/SettingsPanel';
import { usePersistentSize } from '../../hooks/usePersistentSize';
import { ResizeHandle } from './ResizeHandle';

export const Sidebar: React.FC = () => {
  const { activeActivityTab, isSidebarOpen } = useIdeStore();
  const maxWidth = Math.max(180, Math.min(420, window.innerWidth - 360));
  const [width, setWidth] = usePersistentSize('codeverse.sidebarWidthV3', 232, 180, maxWidth);

  if (!isSidebarOpen) return null;

  return (
    <aside style={{ width }} className="relative h-full shrink-0 select-none overflow-hidden bg-[#121214] z-10">
      <div className="h-full overflow-hidden border-r border-[#252528]">
        {activeActivityTab === 'explorer' && <FileExplorer />}
        {activeActivityTab === 'search' && <SearchPanel />}
        {activeActivityTab === 'debug' && <RunDebugPanel />}
        {activeActivityTab === 'extensions' && <ExtensionsPanel />}
        {activeActivityTab === 'settings' && <SettingsPanel />}
      </div>
      <ResizeHandle orientation="vertical" value={width} min={180} max={maxWidth} onChange={setWidth} label="Resize sidebar" className="absolute bottom-0 right-0 top-0 h-full" />
    </aside>
  );
};
