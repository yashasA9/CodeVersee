import React from 'react';
import { Settings, Palette, Type, Sliders, ToggleLeft, ToggleRight } from 'lucide-react';
import { useIdeStore } from '../../store/ideStore';
import { THEME_CONFIGS } from '../../utils/themeUtils';
import { ThemeName } from '../../types';

export const SettingsPanel: React.FC = () => {
  const { settings, updateSettings } = useIdeStore();

  return (
    <div className="h-full flex flex-col bg-[#18181b] text-zinc-300 select-none p-3 text-xs overflow-y-auto space-y-4">
      <span className="font-semibold uppercase tracking-wider text-zinc-400">
        IDE Preferences
      </span>

      {/* Theme Section */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3 space-y-2">
        <label className="text-zinc-300 font-medium flex items-center gap-1.5">
          <Palette className="w-3.5 h-3.5 text-indigo-400" /> Color Theme
        </label>
        <select
          value={settings.theme}
          onChange={(e) => updateSettings({ theme: e.target.value as ThemeName })}
          className="w-full bg-zinc-950 border border-zinc-700 rounded p-1.5 text-white outline-none cursor-pointer"
        >
          {Object.entries(THEME_CONFIGS).map(([key, cfg]) => (
            <option key={key} value={key}>
              {cfg.name}
            </option>
          ))}
        </select>
      </div>

      {/* Typography Section */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3 space-y-3">
        <label className="text-zinc-300 font-medium flex items-center gap-1.5">
          <Type className="w-3.5 h-3.5 text-indigo-400" /> Typography
        </label>

        <div>
          <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
            <span>Font Size</span>
            <span className="font-mono text-indigo-300">{settings.fontSize}px</span>
          </div>
          <input
            type="range"
            min={11}
            max={22}
            value={settings.fontSize}
            onChange={(e) => updateSettings({ fontSize: parseInt(e.target.value) })}
            className="w-full accent-indigo-500 cursor-pointer"
          />
        </div>

        <div>
          <div className="text-[11px] text-zinc-400 mb-1">Font Family</div>
          <select
            value={settings.fontFamily}
            onChange={(e) => updateSettings({ fontFamily: e.target.value })}
            className="w-full bg-zinc-950 border border-zinc-700 rounded p-1.5 text-white outline-none cursor-pointer font-mono text-[11px]"
          >
            <option value="'JetBrains Mono', monospace">JetBrains Mono</option>
            <option value="'Fira Code', monospace">Fira Code</option>
            <option value="'Consolas', monospace">Consolas</option>
            <option value="'Source Code Pro', monospace">Source Code Pro</option>
          </select>
        </div>
      </div>

      {/* Editor Toggles */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3 space-y-3">
        <label className="text-zinc-300 font-medium flex items-center gap-1.5">
          <Sliders className="w-3.5 h-3.5 text-indigo-400" /> Editor Features
        </label>

        {/* Word Wrap */}
        <div className="flex items-center justify-between">
          <span className="text-zinc-300">Word Wrap</span>
          <button
            onClick={() => updateSettings({ wordWrap: settings.wordWrap === 'on' ? 'off' : 'on' })}
            className="text-indigo-400 hover:text-indigo-300"
          >
            {settings.wordWrap === 'on' ? (
              <ToggleRight className="w-6 h-6 text-indigo-500" />
            ) : (
              <ToggleLeft className="w-6 h-6 text-zinc-600" />
            )}
          </button>
        </div>

        {/* Minimap */}
        <div className="flex items-center justify-between">
          <span className="text-zinc-300">Minimap Preview</span>
          <button
            onClick={() => updateSettings({ minimap: !settings.minimap })}
            className="text-indigo-400 hover:text-indigo-300"
          >
            {settings.minimap ? (
              <ToggleRight className="w-6 h-6 text-indigo-500" />
            ) : (
              <ToggleLeft className="w-6 h-6 text-zinc-600" />
            )}
          </button>
        </div>

        {/* Tab Size */}
        <div className="flex items-center justify-between">
          <span className="text-zinc-300">Tab Indentation</span>
          <select
            value={settings.tabSize}
            onChange={(e) => updateSettings({ tabSize: parseInt(e.target.value) })}
            className="bg-zinc-950 border border-zinc-700 rounded px-2 py-0.5 text-white outline-none cursor-pointer"
          >
            <option value={2}>2 Spaces</option>
            <option value={4}>4 Spaces</option>
          </select>
        </div>

        {/* Auto Save */}
        <div className="flex items-center justify-between">
          <span className="text-zinc-300">Auto Save</span>
          <select
            value={settings.autoSave}
            onChange={(e) => updateSettings({ autoSave: e.target.value as any })}
            className="bg-zinc-950 border border-zinc-700 rounded px-2 py-0.5 text-white outline-none cursor-pointer"
          >
            <option value="afterDelay">After Delay</option>
            <option value="onFocusChange">On Blur</option>
            <option value="off">Disabled</option>
          </select>
        </div>
      </div>
    </div>
  );
};
