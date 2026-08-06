import React from 'react';
import { Files, Search, PlaySquare, Blocks, Settings } from 'lucide-react';
import { ActivityTab } from '../../types';
import { useIdeStore } from '../../store/ideStore';

export const ActivityBar: React.FC = () => {
  const { activeActivityTab, setActiveActivityTab, isSidebarOpen, toggleSidebar } = useIdeStore();

  const handleTabClick = (tab: ActivityTab) => {
    if (activeActivityTab === tab) {
      toggleSidebar();
    } else {
      setActiveActivityTab(tab);
    }
  };

  const navItems: { id: ActivityTab; label: string; icon: React.ReactNode; shortcut: string }[] = [
    { id: 'explorer', label: 'Explorer', icon: <Files className="w-5 h-5" />, shortcut: 'Ctrl+Shift+E' },
    { id: 'search', label: 'Search & Replace', icon: <Search className="w-5 h-5" />, shortcut: 'Ctrl+Shift+F' },
    { id: 'debug', label: 'Run & Debug', icon: <PlaySquare className="w-5 h-5" />, shortcut: 'Ctrl+Shift+D' },
    { id: 'extensions', label: 'Runtime Packages', icon: <Blocks className="w-5 h-5" />, shortcut: 'Ctrl+Shift+X' },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" />, shortcut: 'Ctrl+,' },
  ];

  return (
    <aside className="w-11 bg-[#0d0d0f] border-r border-[#242427] flex flex-col justify-between items-center py-1.5 select-none z-10">
      <div className="flex flex-col items-center gap-1 w-full">
        {navItems.map((item) => {
          const isActive = activeActivityTab === item.id && isSidebarOpen;
          return (
            <button
              key={item.id}
              onClick={() => handleTabClick(item.id)}
              title={`${item.label} (${item.shortcut})`}
              className={`relative w-9 h-9 flex items-center justify-center transition-colors duration-150 ${
                isActive
                  ? 'bg-[#1b1b1e] text-blue-400'
                  : 'text-zinc-600 hover:text-zinc-200 hover:bg-[#171719]'
              }`}
            >
              {item.icon}
              {isActive && (
                <div className="absolute left-0 top-1.5 bottom-1.5 w-px bg-blue-500" />
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
};
