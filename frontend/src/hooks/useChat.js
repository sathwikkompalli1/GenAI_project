/**
 * ConfigPilot AI — Chat Hook
 * SSE streaming + message state management.
 * Messages are stored in the global Zustand store so they
 * persist across page navigation.
 */

import { useState, useCallback, useRef } from 'react';
import { API_BASE_URL } from '../services/api';
import { auth } from '../services/firebase';
import useAppStore from '../store/appStore';

export function useChat() {
  const messages = useAppStore((s) => s.messages);
  const setMessages = useAppStore((s) => s.setMessages);
  const clearMessagesStore = useAppStore((s) => s.clearMessages);

  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const sendMessage = useCallback(async (query, docId, mode = 'standard', deviceFilter = null) => {
    setError(null);
    setIsStreaming(true);

    // Snapshot current messages for conversation history context
    const currentMessages = useAppStore.getState().messages;

    // Add user message immediately
    const userMessage = { role: 'user', content: query, mode };
    setMessages((prev) => [...prev, userMessage]);

    // Placeholder assistant message for streaming
    const assistantMessage = { role: 'assistant', content: '', mode, sources: [] };
    setMessages((prev) => [...prev, assistantMessage]);

    try {
      const token = await auth?.currentUser?.getIdToken();
      const response = await fetch(`${API_BASE_URL}/api/chat/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          query,
          doc_id: docId,
          mode,
          device_filter: deviceFilter,
          conversation_history: currentMessages.slice(-6).map(m => ({ role: m.role, content: m.content })),
        }),
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.type === 'chunk') {
                setMessages((prev) => {
                  const last = prev[prev.length - 1];
                  if (last?.role === 'assistant') {
                    const updatedLast = { ...last, content: last.content + data.content };
                    return [...prev.slice(0, -1), updatedLast];
                  }
                  return prev;
                });
              } else if (data.type === 'sources') {
                setMessages((prev) => {
                  const last = prev[prev.length - 1];
                  if (last?.role === 'assistant') {
                    const updatedLast = { ...last, sources: data.chunks || [] };
                    return [...prev.slice(0, -1), updatedLast];
                  }
                  return prev;
                });
              } else if (data.type === 'done') {
                setMessages((prev) => {
                  const last = prev[prev.length - 1];
                  if (last?.role === 'assistant') {
                    const updatedLast = { ...last, latency_ms: data.latency_ms };
                    return [...prev.slice(0, -1), updatedLast];
                  }
                  return prev;
                });
              } else if (data.type === 'error') {
                setError(data.error);
              }
            } catch (parseError) {
              // Skip malformed SSE data
            }
          }
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to send message.');
    } finally {
      setIsStreaming(false);
    }
  }, [setMessages]);

  const clearMessages = useCallback(() => {
    clearMessagesStore();
    setError(null);
  }, [clearMessagesStore]);

  return {
    messages,
    setMessages,
    isStreaming,
    error,
    sendMessage,
    clearMessages,
  };
}
