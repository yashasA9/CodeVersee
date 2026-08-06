import React from 'react';
import { ModernHeader as Header } from './components/layout/ModernHeader';
import { ActivityBar } from './components/layout/ActivityBar';
import { Sidebar } from './components/layout/Sidebar';
import { Breadcrumbs } from './components/explorer/Breadcrumbs';
import { EditorTabs } from './components/editor/EditorTabs';
import { SplitEditor } from './components/editor/SplitEditor';
import { LivePreview } from './components/preview/LivePreview';
import { TerminalPanel } from './components/terminal/TerminalPanel';
import { OutputPanel } from './components/output/OutputPanel';
import { StatusBar } from './components/layout/StatusBar';
import { CommandPalette } from './components/modals/CommandPalette';
import { AiAssistantDrawer } from './components/modals/AiAssistantDrawer';
import { useIdeStore } from './store/ideStore';
import { useTerminalStore } from './store/terminalStore';
import { usePersistentSize } from './hooks/usePersistentSize';
import { ResizeHandle } from './components/layout/ResizeHandle';

export default function App() {
  const { isBottomPanelOpen, bottomPanelTab } = useIdeStore();
  const isTerminalOpen = useTerminalStore((state) => state.isOpen);
  const shouldRenderTerminal = bottomPanelTab === 'terminal' && isTerminalOpen;
  const shouldRenderOutputPanel = bottomPanelTab !== 'terminal' && isBottomPanelOpen;
  const maxBottomHeight = Math.max(180, window.innerHeight - 180);
  const [bottomHeight, setBottomHeight] = usePersistentSize('codeverse.bottomPanelHeight', 256, 160, maxBottomHeight);
  const launchHandled = React.useRef(false);

  React.useEffect(() => {
    if (launchHandled.current) return;
    launchHandled.current = true;
    const panel = new URLSearchParams(window.location.search).get('open');
    const ide = useIdeStore.getState();
    if (panel === 'ai' && !ide.isAiDrawerOpen) ide.toggleAiDrawer();
    if (panel === 'packages') ide.setActiveActivityTab('extensions');
    if (panel === 'terminal') {
      useTerminalStore.getState().open();
      ide.setBottomPanelTab('terminal');
    }
  }, []);

  return (
    <div className="codeverse-workbench h-screen w-screen flex flex-col bg-[#0b0b0d] text-zinc-100 font-sans overflow-hidden select-none">
      {/* Top Header */}
      <Header />

      {/* Center IDE Body */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Activity Bar */}
        <ActivityBar />

        {/* Resizable Sidebar */}
        <Sidebar />

        {/* Center Editor & Output Column */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#18181b]">
          {/* Breadcrumbs Navigation */}
          <Breadcrumbs />

          {/* Editor Tabs Bar */}
          <EditorTabs />

          {/* Editor + Live Preview Container */}
          <div className="flex-1 flex min-h-0 overflow-hidden relative">
            {/* Monaco Editor / Split Editors */}
            <div className="flex-1 min-w-0 h-full relative">
              <SplitEditor />
            </div>

            {/* Live Web Preview Panel */}
            <LivePreview />
          </div>

          {/* Bottom Dock (Terminal / Output Console / Problems) */}
          {shouldRenderTerminal && <TerminalPanel />}
          {shouldRenderOutputPanel && (
            <div style={{ height: bottomHeight }} className="relative border-t border-[#27272a] bg-[#121215] flex flex-col shrink-0 overflow-hidden">
              <ResizeHandle orientation="horizontal" value={bottomHeight} min={160} max={maxBottomHeight} onChange={setBottomHeight} direction={-1} label="Resize output panel" className="absolute left-0 right-0 top-0 w-full" />
              <OutputPanel />
            </div>
          )}
        </main>
      </div>

      {/* Bottom Status Bar */}
      <StatusBar />

      {/* Modals & Overlays */}
      <CommandPalette />
      <AiAssistantDrawer />
    </div>
  );
}
