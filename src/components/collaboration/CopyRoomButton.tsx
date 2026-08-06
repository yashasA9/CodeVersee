import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CopyRoomButtonProps {
  roomId: string;
  className?: string;
}

export const CopyRoomButton: React.FC<CopyRoomButtonProps> = ({ roomId, className = '' }) => {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(roomId);
      setCopyFailed(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyFailed(true);
    }
  };

  return (
    <button
      onClick={handleCopy}
      title="Copy Room ID"
      className={`inline-flex h-8 w-8 items-center justify-center border text-xs font-medium transition-all ${
        copied
          ? 'bg-emerald-900/40 text-emerald-300 border-emerald-600/50'
          : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-600/60'
      } ${className}`}
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      <span className="sr-only">{copied ? 'Copied!' : copyFailed ? 'Copy failed' : 'Copy ID'}</span>
    </button>
  );
};
