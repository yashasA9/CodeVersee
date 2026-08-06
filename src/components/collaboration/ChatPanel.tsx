import React, { useState, useCallback, useRef } from 'react';
import { Send, MessageSquare } from 'lucide-react';
import { ChatMessage } from './ChatMessage';
import { TypingIndicator } from './TypingIndicator';
import { useChat } from '../../hooks/useChat';
import type { ChatMessage as CollaborationChatMessage } from '../../types/collaboration';

interface ChatPanelProps {
  roomId: string;
  username: string;
  currentSocketId?: string;
  maxLength: number;
  width: number;
  initialMessages: CollaborationChatMessage[];
}

export const ChatPanel: React.FC<ChatPanelProps> = ({ roomId, username, maxLength, width, initialMessages }) => {
  const { messages, typingUsers, messagesEndRef, sendMessage, notifyTyping, stopTyping } = useChat({
    roomId,
    username,
    maxLength,
    initialMessages,
  });
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const filteredTypingUsers = typingUsers.filter(
    (u) => u.toLowerCase() !== username.toLowerCase(),
  );

  const handleSend = useCallback(() => {
    if (sendMessage(input)) {
      setInput('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  }, [input, sendMessage]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    if (value.length <= maxLength) {
      setInput(value);
      if (value.trim()) {
        notifyTyping();
      } else {
        stopTyping();
      }
    }
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  };

  return (
    <aside style={{ width }} className="shrink-0 flex flex-col bg-[#101012] overflow-hidden">
      <div className="h-10 px-3 border-b border-[#252528] flex items-center gap-2">
        <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
        <span className="text-[9px] font-semibold text-zinc-400 uppercase tracking-[0.13em]">Chat</span>
        <span className="ml-auto text-[10px] text-zinc-500">{messages.length} messages</span>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5">
        {messages.length === 0 ? (
          <div className="text-center py-8 text-xs text-zinc-500">
            No messages yet. Say hello to your collaborators!
          </div>
        ) : (
          messages.map((msg) => <ChatMessage key={msg.id} message={msg} />)
        )}
        <TypingIndicator typingUsers={filteredTypingUsers} />
        <div ref={messagesEndRef} />
      </div>

      <div className="p-3 border-t border-[#252528] bg-[#0f0f11]">
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onBlur={stopTyping}
            placeholder="Type a message... (Enter to send)"
            rows={1}
            className="w-full bg-[#151517] border border-[#333338] focus:border-blue-500 px-3 py-2 pr-10 text-xs text-zinc-200 placeholder-zinc-600 outline-none resize-none max-h-[120px] leading-relaxed"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim()}
            title="Send message"
            className="absolute right-2 bottom-2 p-1.5 text-blue-400 hover:text-blue-300 hover:bg-[#222226] disabled:text-zinc-700 disabled:hover:bg-transparent transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <div className="flex justify-between mt-1.5 text-[10px] text-zinc-600">
          <span>Shift+Enter for newline</span>
          <span className={input.length > maxLength * 0.9 ? 'text-amber-400' : ''}>
            {input.length}/{maxLength}
          </span>
        </div>
      </div>
    </aside>
  );
};
