import React, { useMemo, useState } from 'react';
import { ExternalLink, Globe2, RefreshCw, X } from 'lucide-react';
import type { CollaborationFile } from '../../types/collaboration';

interface CollaborationWebPreviewProps {
  files: CollaborationFile[];
  activePath?: string;
  width: number;
  onClose: () => void;
}

export const CollaborationWebPreview: React.FC<CollaborationWebPreviewProps> = ({ files, activePath, width, onClose }) => {
  const [refreshKey, setRefreshKey] = useState(0);
  const htmlFile = files.find((file) => file.path === activePath && file.language === 'html')
    || files.find((file) => file.path.toLowerCase() === '/index.html')
    || files.find((file) => file.language === 'html');
  const documentHtml = useMemo(() => buildPreviewDocument(htmlFile?.content, files), [htmlFile?.content, files, refreshKey]);

  const openInNewTab = () => {
    const url = URL.createObjectURL(new Blob([documentHtml], { type: 'text/html' }));
    window.open(url, '_blank', 'noopener,noreferrer');
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  return <aside style={{ width }} className="flex shrink-0 flex-col border-l border-zinc-800 bg-[#121215]">
    <div className="flex h-9 items-center gap-2 border-b border-zinc-800 bg-[#18181b] px-2 text-xs text-zinc-300">
      <Globe2 className="h-3.5 w-3.5 text-sky-400" />
      <span className="min-w-0 flex-1 truncate font-semibold">Live Preview · {htmlFile?.path || 'No HTML file'}</span>
      <button onClick={() => setRefreshKey((value) => value + 1)} title="Reload preview" className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-white"><RefreshCw className="h-3.5 w-3.5" /></button>
      <button onClick={openInNewTab} title="Open preview in new tab" className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-white"><ExternalLink className="h-3.5 w-3.5" /></button>
      <button onClick={onClose} title="Close preview" className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-white"><X className="h-3.5 w-3.5" /></button>
    </div>
    <iframe key={refreshKey} title="Collaboration web preview" srcDoc={documentHtml} sandbox="allow-scripts allow-forms allow-modals" className="min-h-0 flex-1 bg-white" />
  </aside>;
};

function buildPreviewDocument(html: string | undefined, files: CollaborationFile[]): string {
  let documentHtml = html || '<!doctype html><html><body><h1>No HTML file in this room</h1><p>Create an HTML file to use web preview.</p></body></html>';
  const findAsset = (reference: string) => {
    const normalized = `/${reference.split(/[?#]/)[0].replace(/^\.\//, '').replace(/^\//, '')}`;
    return files.find((file) => file.path === normalized || file.name === normalized.split('/').pop());
  };
  documentHtml = documentHtml.replace(/<link\b([^>]*?)href=["']([^"']+\.css(?:[?#][^"']*)?)["']([^>]*)>/gi, (_match, before, href, after) => {
    const asset = findAsset(href);
    return asset ? `<style data-codeverse-source="${escapeAttribute(asset.path)}">${asset.content}</style>` : `<link${before}href="${escapeAttribute(href)}"${after}>`;
  });
  documentHtml = documentHtml.replace(/<script\b([^>]*?)src=["']([^"']+\.js(?:[?#][^"']*)?)["']([^>]*)><\/script>/gi, (_match, before, src, after) => {
    const asset = findAsset(src);
    return asset ? `<script${before}${after} data-codeverse-source="${escapeAttribute(asset.path)}">${asset.content}<\/script>` : `<script${before}src="${escapeAttribute(src)}"${after}><\/script>`;
  });
  return documentHtml;
}

function escapeAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}
