import React from 'react';
import { ChatMessage as ChatMessageType } from '../../types/collaboration';

interface ChatMessageProps {
  message: ChatMessageType;
}

function formatTime(timestamp: string): string {
  try {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return timestamp;
  }
}

export const ChatMessage: React.FC<ChatMessageProps> = React.memo(({ message }) => {
  if (message.type === 'system') {
    return (
      <div className="flex justify-center py-1">
        <span className="text-[11px] text-zinc-500 bg-zinc-800/60 px-3 py-1 rounded-full italic">
          {message.message}
        </span>
      </div>
    );
  }

  const initial = message.username.charAt(0).toUpperCase();

  return (
    <div className="flex gap-2.5 py-1.5 group">
      <div className="w-7 h-7 rounded-full bg-indigo-600/80 flex items-center justify-center text-[11px] font-bold text-white shrink-0">
        {initial}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="text-xs font-semibold text-indigo-300">{message.username}</span>
          <span className="text-[10px] text-zinc-600">{formatTime(message.timestamp)}</span>
        </div>
        <p className="text-xs text-zinc-300 mt-0.5 whitespace-pre-wrap break-words leading-relaxed">
          {message.message}
        </p>
      </div>
    </div>
  );
});

ChatMessage.displayName = 'ChatMessage';
