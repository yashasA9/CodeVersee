import React, { useState, useEffect, useRef } from 'react';
import { RefreshCw, ExternalLink, Smartphone, Tablet, Monitor, X, Play } from 'lucide-react';
import { useIdeStore } from '../../store/ideStore';
import { usePersistentSize } from '../../hooks/usePersistentSize';
import { ResizeHandle } from '../layout/ResizeHandle';
import { flattenFiles } from '../../utils/workspaceFiles';

export const LivePreview: React.FC = () => {
  const { files, isLivePreviewOpen, toggleLivePreview, addWebConsoleLog } = useIdeStore();
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [key, setKey] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const maxWidth = Math.max(320, window.innerWidth - 420);
  const [panelWidth, setPanelWidth] = usePersistentSize('codeverse.previewWidth', 520, 320, maxWidth);

  const workspaceFiles = flattenFiles(files);
  // Search the complete workspace tree for the active HTML file or configured entry point.
  const activeFile = workspaceFiles.find(f => f.id === useIdeStore.getState().activeFileId);
  const htmlFile = (activeFile && activeFile.name.endsWith('.html'))
    ? activeFile
    : workspaceFiles.find(f => f.name === 'index.html') || workspaceFiles.find(f => f.name.endsWith('.html'));

  const cssFiles = workspaceFiles.filter(f => f.name.endsWith('.css'));
  const jsFiles = workspaceFiles.filter(f => f.name.endsWith('.js'));

  const buildHtmlDoc = () => {
    let baseHtml = htmlFile?.content || '<!DOCTYPE html><html><body><h1>No HTML file found in workspace</h1></body></html>';

    const usedCssFiles = new Set<string>();
    const usedJsFiles = new Set<string>();

    // 1. Replace <link ... href="filename.css"> references with inlined <style>
    cssFiles.forEach(f => {
      const cleanName = f.name.replace(/^[./]+/, '');
      const regex = new RegExp(`<link[^>]*href=["'](?:\\./)?${cleanName}["'][^>]*>`, 'gi');
      if (regex.test(baseHtml)) {
        baseHtml = baseHtml.replace(regex, `<style>/* ${f.name} */\n${f.content || ''}</style>`);
        usedCssFiles.add(f.name);
      }
    });

    // 2. Replace <script ... src="filename.js"></script> references with inlined <script>
    jsFiles.forEach(f => {
      const cleanName = f.name.replace(/^[./]+/, '');
      const regex = new RegExp(`<script[^>]*src=["'](?:\\./)?${cleanName}["'][^>]*>\\s*</script>`, 'gi');
      if (regex.test(baseHtml)) {
        baseHtml = baseHtml.replace(regex, `<script>/* ${f.name} */\ntry {\n${f.content || ''}\n} catch(err) { console.error(err.stack || err.message); }\n</script>`);
        usedJsFiles.add(f.name);
      }
    });

    // 3. Collect remaining unlinked CSS styles
    const unlinkedCssStyles = cssFiles
      .filter(f => !usedCssFiles.has(f.name))
      .map(f => `<style>/* ${f.name} */\n${f.content || ''}</style>`)
      .join('\n');

    // 4. Collect remaining unlinked JS scripts (excluding main.js / index.js unless specifically linked)
    const unlinkedJsScripts = jsFiles
      .filter(f => !usedJsFiles.has(f.name) && f.name !== 'index.js' && f.name !== 'main.js')
      .map(f => `<script>/* ${f.name} */\ntry {\n${f.content || ''}\n} catch(err) { console.error(err.stack || err.message); }\n</script>`)
      .join('\n');

    // 5. Console interceptor script
    const consoleInterceptor = `
      <script>
        (function() {
          var _log = console.log;
          var _error = console.error;
          var _warn = console.warn;
          var _info = console.info;

          function sendLog(type, args) {
            var msg = Array.prototype.slice.call(args).map(function(a) {
              return typeof a === 'object' ? JSON.stringify(a) : String(a);
            }).join(' ');
            window.parent.postMessage({ source: 'codeverse-preview', type: type, message: msg }, '*');
          }

          console.log = function() { sendLog('log', arguments); _log.apply(console, arguments); };
          console.error = function() { sendLog('error', arguments); _error.apply(console, arguments); };
          console.warn = function() { sendLog('warn', arguments); _warn.apply(console, arguments); };
          console.info = function() { sendLog('info', arguments); _info.apply(console, arguments); };
        })();
      </script>
    `;

    if (baseHtml.includes('</head>')) {
      baseHtml = baseHtml.replace('</head>', `${consoleInterceptor}\n${unlinkedCssStyles}\n</head>`);
    } else {
      baseHtml = `${consoleInterceptor}\n${unlinkedCssStyles}\n${baseHtml}`;
    }

    if (baseHtml.includes('</body>')) {
      baseHtml = baseHtml.replace('</body>', `${unlinkedJsScripts}\n</body>`);
    } else {
      baseHtml = `${baseHtml}\n${unlinkedJsScripts}`;
    }

    return baseHtml;
  };

  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data && e.data.source === 'codeverse-preview') {
        addWebConsoleLog({
          type: e.data.type || 'log',
          message: e.data.message || '',
        });
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [addWebConsoleLog]);

  if (!isLivePreviewOpen) return null;

  const getViewportWidth = () => {
    switch (viewport) {
      case 'mobile':
        return 'w-[375px]';
      case 'tablet':
        return 'w-[768px]';
      default:
        return 'w-full';
    }
  };

  const handleOpenNewTab = () => {
    const doc = buildHtmlDoc();
    const blob = new Blob([doc], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  return (
    <div style={{ width: panelWidth }} className="relative h-full shrink-0 flex flex-col bg-[#0f0f12] border-l border-[#27272a] select-none z-10">
      <ResizeHandle orientation="vertical" value={panelWidth} min={320} max={maxWidth} onChange={setPanelWidth} direction={-1} label="Resize live preview" className="absolute bottom-0 left-0 top-0 h-full" />
      {/* Header Controls */}
      <div className="h-9 bg-[#18181b] border-b border-[#27272a] flex items-center justify-between px-3 text-xs text-zinc-300">
        <div className="flex items-center gap-2 font-medium">
          <Play className="w-3.5 h-3.5 text-emerald-400 fill-current" />
          <span>Live Web Preview</span>
          <span className="text-[10px] bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded font-mono">
            {htmlFile?.name || 'index.html'}
          </span>
        </div>

        {/* Viewport controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setViewport('desktop')}
            title="Desktop View (100%)"
            className={`p-1 rounded transition-colors ${
              viewport === 'desktop' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setViewport('tablet')}
            title="Tablet View (768px)"
            className={`p-1 rounded transition-colors ${
              viewport === 'tablet' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Tablet className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setViewport('mobile')}
            title="Mobile View (375px)"
            className={`p-1 rounded transition-colors ${
              viewport === 'mobile' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>

          <div className="h-3 w-[1px] bg-zinc-700 my-1 mx-1" />

          <button
            onClick={() => setKey(prev => prev + 1)}
            title="Reload Preview"
            className="p-1 text-zinc-400 hover:text-white rounded transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleOpenNewTab}
            title="Open Preview in New Tab"
            className="p-1 text-zinc-400 hover:text-white rounded transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={toggleLivePreview}
            title="Close Preview"
            className="p-1 text-zinc-400 hover:text-white rounded transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Frame Container */}
      <div className="flex-1 bg-[#121214] flex justify-center items-center p-2 overflow-hidden">
        <iframe
          key={key}
          ref={iframeRef}
          title="CodeVerse Live Web Preview"
          srcDoc={buildHtmlDoc()}
          sandbox="allow-scripts allow-modals allow-forms allow-same-origin"
          className={`h-full ${getViewportWidth()} bg-white rounded-lg shadow-2xl border border-zinc-800 transition-all duration-300`}
        />
      </div>
    </div>
  );
};
