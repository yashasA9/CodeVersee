import { useCallback, useEffect, useRef, useState } from 'react';
import { useSocket } from './useSocket';
import {
  ChatMessage,
  SOCKET_EVENTS,
} from '../types/collaboration';
import { debounce } from '../utils/debounce';

interface UseChatOptions {
  roomId: string | null;
  username: string;
  maxLength: number;
  initialMessages?: ChatMessage[];
}

export function useChat({ roomId, username, maxLength, initialMessages = [] }: UseChatOptions) {
  const { emit, on } = useSocket();
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const cleanups: Array<() => void> = [];

    cleanups.push(
      on(SOCKET_EVENTS.CHAT_HISTORY, (data: unknown) => {
        const { messages: history } = data as { messages: ChatMessage[] };
        setMessages(Array.from(new Map((history || []).map((message) => [message.id, message])).values()));
      }),
    );

    cleanups.push(
      on(SOCKET_EVENTS.CHAT_MESSAGE, (data: unknown) => {
        const { message } = data as { message: ChatMessage };
        setMessages((prev) => prev.some((item) => item.id === message.id) ? prev : [...prev, message]);
      }),
    );

    cleanups.push(
      on(SOCKET_EVENTS.TYPING, (data: unknown) => {
        const { username: typingUser, socketId } = data as { username: string; socketId: string };
        setTypingUsers((prev) => {
          if (prev.includes(typingUser)) return prev;
          return [...prev, typingUser];
        });
        void socketId;
      }),
    );

    cleanups.push(
      on(SOCKET_EVENTS.STOP_TYPING, (data: unknown) => {
        const { username: typingUser } = data as { username: string };
        setTypingUsers((prev) => prev.filter((u) => u !== typingUser));
      }),
    );

    cleanups.push(
      on(SOCKET_EVENTS.USER_LEFT, (data: unknown) => {
        const { username: departedUser } = data as { username?: string };
        if (departedUser) setTypingUsers((prev) => prev.filter((user) => user !== departedUser));
      }),
    );

    return () => cleanups.forEach((fn) => fn());
  }, [on]);

  useEffect(() => {
    setMessages(Array.from(new Map(initialMessages.map((message) => [message.id, message])).values()));
  }, [roomId, initialMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  const sendMessage = useCallback(
    (text: string) => {
      if (!roomId) return false;
      const trimmed = text.trim();
      if (!trimmed || trimmed.length > maxLength) return false;

      emit(SOCKET_EVENTS.CHAT_MESSAGE, { roomId, message: trimmed });
      emit(SOCKET_EVENTS.STOP_TYPING, { roomId, username });
      return true;
    },
    [roomId, username, maxLength, emit],
  );

  const debouncedTyping = useRef(
    debounce((rid: string, user: string) => {
      emit(SOCKET_EVENTS.TYPING, { roomId: rid, username: user });
    }, 400),
  ).current;

  const notifyTyping = useCallback(() => {
    if (!roomId) return;
    debouncedTyping(roomId, username);
  }, [roomId, username, debouncedTyping]);

  const stopTyping = useCallback(() => {
    if (!roomId) return;
    emit(SOCKET_EVENTS.STOP_TYPING, { roomId, username });
  }, [roomId, username, emit]);

  const clearMessages = useCallback(() => setMessages([]), []);

  return {
    messages,
    typingUsers,
    messagesEndRef,
    sendMessage,
    notifyTyping,
    stopTyping,
    clearMessages,
  };
}
