/**
 * ConfigPilot AI — Sessions Hook
 * Manages chat sessions: list, create, load, delete, save messages.
 */

import { useState, useCallback } from 'react';
import api from '../services/api';

export function useSessions() {
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [sessionError, setSessionError] = useState(null);

  /** Fetch all sessions for the current user */
  const fetchSessions = useCallback(async () => {
    setLoadingSessions(true);
    setSessionError(null);
    try {
      const res = await api.get('/api/sessions');
      setSessions(res.data.sessions || []);
    } catch (err) {
      console.error('Failed to fetch sessions:', err);
      setSessionError('Failed to load chat history.');
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  /** Create a new session and return it */
  const createSession = useCallback(async (title = 'New Chat', docId = null) => {
    setSessionError(null);
    try {
      const body = { title };
      if (docId) body.doc_id = docId;
      const res = await api.post('/api/sessions', body);
      const newSession = res.data;
      setSessions((prev) => [newSession, ...prev]);
      return newSession;
    } catch (err) {
      console.error('Failed to create session:', err);
      setSessionError('Failed to create chat session.');
      return null;
    }
  }, []);

  /** Load messages for a session */
  const loadSessionMessages = useCallback(async (sessionId) => {
    try {
      const res = await api.get(`/api/sessions/${sessionId}/messages`);
      return res.data.messages || [];
    } catch (err) {
      console.error('Failed to load session messages:', err);
      return [];
    }
  }, []);

  /** Save a single message to a session */
  const saveMessage = useCallback(async (sessionId, message) => {
    try {
      await api.post(`/api/sessions/${sessionId}/messages`, {
        role: message.role,
        content: message.content,
        mode: message.mode || 'standard',
        sources: message.sources || [],
        latency_ms: message.latency_ms || null,
      });
    } catch (err) {
      console.error('Failed to save message:', err);
    }
  }, []);

  /** Rename a session */
  const renameSession = useCallback(async (sessionId, title) => {
    try {
      await api.patch(`/api/sessions/${sessionId}`, { title });
      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? { ...s, title } : s))
      );
    } catch (err) {
      console.error('Failed to rename session:', err);
    }
  }, []);

  /** Delete a session */
  const deleteSession = useCallback(async (sessionId) => {
    try {
      await api.delete(`/api/sessions/${sessionId}`);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      return true;
    } catch (err) {
      console.error('Failed to delete session:', err);
      return false;
    }
  }, []);

  return {
    sessions,
    loadingSessions,
    sessionError,
    fetchSessions,
    createSession,
    loadSessionMessages,
    saveMessage,
    renameSession,
    deleteSession,
  };
}
