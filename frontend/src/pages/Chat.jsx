/**
 * ConfigPilot AI — Chat Page
 * Full RAG-powered chat interface with session history,
 * mode picker, streaming messages, and source display.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useChat } from '../hooks/useChat';
import { useDocuments } from '../hooks/useDocuments';
import { useSessions } from '../hooks/useSessions';
import useAppStore from '../store/appStore';
import ReactMarkdown from 'react-markdown';
import {
  HiOutlineChatBubbleLeftRight,
  HiOutlineDocumentText,
  HiOutlinePaperAirplane,
  HiOutlineTrash,
  HiOutlineXMark,
  HiOutlineBolt,
  HiOutlineCommandLine,
  HiOutlineAcademicCap,
  HiOutlineWrenchScrewdriver,
  HiOutlineFunnel,
  HiOutlineSparkles,
  HiOutlineClock,
  HiOutlineDocumentMagnifyingGlass,
  HiOutlinePlus,
  HiOutlineChevronUp,
  HiOutlinePencilSquare,
  HiOutlineEllipsisHorizontal,
  HiOutlineMagnifyingGlass,
  HiOutlineBars3,
} from 'react-icons/hi2';
import UploadModal from '../components/UploadModal';

const MODES = [
  { key: 'standard', label: 'Standard', icon: <HiOutlineChatBubbleLeftRight size={14} /> },
  { key: 'commands_only', label: 'Commands', icon: <HiOutlineCommandLine size={14} /> },
  { key: 'beginner', label: 'Beginner', icon: <HiOutlineAcademicCap size={14} /> },
  { key: 'expert', label: 'Expert', icon: <HiOutlineBolt size={14} /> },
];

const DEVICE_FILTERS = [
  { key: null, label: 'All Devices' },
  { key: 'router', label: 'Router' },
  { key: 'switch', label: 'Switch' },
  { key: 'firewall', label: 'Firewall' },
];

const SUGGESTIONS = [
  'How do I configure OSPF on a Cisco router?',
  'Show me VLAN trunk configuration commands',
  'Explain ACL deny and permit rules',
  'What are the BGP neighbor configuration steps?',
];

export default function Chat() {
  const navigate = useNavigate();
  const { messages, isStreaming, error, sendMessage, clearMessages, setMessages } = useChat();
  const { documents, fetchDocuments } = useDocuments();
  const {
    sessions, fetchSessions, createSession,
    loadSessionMessages, saveMessage, deleteSession,
    renameSession,
  } = useSessions();
  const {
    activeDocId, setActiveDocId,
    activeSessionId, setActiveSessionId,
    chatMode, setChatMode,
    deviceFilter, setDeviceFilter,
    sidebarOpen, toggleSidebar,
  } = useAppStore();

  const [input, setInput] = useState('');
  const [sourceModal, setSourceModal] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showModeDropdown, setShowModeDropdown] = useState(false);
  const [contextMenuId, setContextMenuId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Fetch docs + sessions on mount
  useEffect(() => {
    fetchDocuments();
    fetchSessions();
  }, [fetchDocuments, fetchSessions]);

  // Auto-select first ready doc if none selected
  useEffect(() => {
    if (!activeDocId && documents.length > 0) {
      const readyDoc = documents.find((d) => d.status === 'ready');
      if (readyDoc) setActiveDocId(readyDoc.id);
    }
  }, [documents, activeDocId, setActiveDocId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Auto-save messages to session when streaming finishes
  const wasStreamingRef = useRef(false);
  const pendingSessionRef = useRef(null); // Bridges async session creation → auto-save

  useEffect(() => {
    // Detect streaming transition: was streaming → now done
    if (wasStreamingRef.current && !isStreaming) {
      const sessionId = activeSessionId || pendingSessionRef.current;

      const doSave = async () => {
        let sid = sessionId;

        // If STILL no session (edge case), create one now
        if (!sid && messages.length >= 2) {
          const session = await createSession('New Chat', activeDocId);
          if (session) {
            sid = session.id;
            setActiveSessionId(sid);
          }
        }

        if (sid && messages.length >= 2) {
          const lastTwo = messages.slice(-2);
          if (lastTwo[0]?.role === 'user' && lastTwo[1]?.role === 'assistant' && lastTwo[1].content) {
            saveMessage(sid, lastTwo[0]);
            saveMessage(sid, lastTwo[1]);

            // Auto-rename session from "New Chat" to first query
            const currentSession = sessions.find(s => s.id === sid);
            if (currentSession && (currentSession.title === 'New Chat' || !currentSession.title)) {
              const title = lastTwo[0].content.slice(0, 60) + (lastTwo[0].content.length > 60 ? '...' : '');
              renameSession(sid, title);
            }
          }
        }
        pendingSessionRef.current = null;
      };

      doSave();
    }
    wasStreamingRef.current = isStreaming;
  }, [isStreaming, messages, activeSessionId, activeDocId, sessions, saveMessage, renameSession, createSession, setActiveSessionId]);

  // ── Handlers ──────────────────────────────────────────────

  const handleNewChat = useCallback(async () => {
    const session = await createSession('New Chat', activeDocId);
    if (session) {
      setActiveSessionId(session.id);
      pendingSessionRef.current = session.id;
      clearMessages();
      inputRef.current?.focus();
    }
  }, [createSession, activeDocId, setActiveSessionId, clearMessages]);

  const handleLoadSession = useCallback(async (sessionId) => {
    if (sessionId === activeSessionId) return;
    setActiveSessionId(sessionId);
    pendingSessionRef.current = null;
    wasStreamingRef.current = false; // Reset so loading doesn't trigger a save
    const loaded = await loadSessionMessages(sessionId);
    // Map loaded messages into the chat state
    const mapped = loaded.map((m) => ({
      role: m.role,
      content: m.content,
      mode: m.mode,
      sources: m.sources || [],
      latency_ms: m.latency_ms,
    }));
    setMessages(mapped);
  }, [activeSessionId, setActiveSessionId, loadSessionMessages, setMessages]);

  const handleDeleteSession = useCallback(async (sessionId) => {
    setContextMenuId(null);
    const deleted = await deleteSession(sessionId);
    if (deleted && sessionId === activeSessionId) {
      setActiveSessionId(null);
      pendingSessionRef.current = null;
      clearMessages();
    }
  }, [deleteSession, activeSessionId, setActiveSessionId, clearMessages]);

  /** Ensures a session exists before sending, returns the session ID */
  const ensureSession = useCallback(async () => {
    if (activeSessionId) return activeSessionId;
    const session = await createSession('New Chat', activeDocId);
    if (session) {
      setActiveSessionId(session.id);
      pendingSessionRef.current = session.id;
      return session.id;
    }
    return null;
  }, [activeSessionId, activeDocId, createSession, setActiveSessionId]);

  const handleSend = useCallback(async () => {
    const query = input.trim();
    if (!query || isStreaming) return;

    if (!activeDocId) {
      alert('Please select a document first. Upload one using the + button.');
      return;
    }

    // Auto-create a session if none active
    await ensureSession();

    setInput('');
    // Reset textarea height
    if (inputRef.current) inputRef.current.style.height = 'auto';
    sendMessage(query, activeDocId, chatMode, deviceFilter);
  }, [input, isStreaming, activeDocId, chatMode, deviceFilter, sendMessage, ensureSession]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestion = useCallback(async (text) => {
    if (!activeDocId) {
      alert('Please select a document first.');
      return;
    }

    // Auto-create session for suggestion clicks too
    await ensureSession();

    setInput('');
    sendMessage(text, activeDocId, chatMode, deviceFilter);
  }, [activeDocId, chatMode, deviceFilter, sendMessage, ensureSession]);

  const readyDocs = documents.filter((d) => d.status === 'ready');
  const selectedDoc = documents.find((d) => d.id === activeDocId);

  // ── Group sessions by date ────────────────────────────────
  const groupSessions = (list) => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);

    const groups = { Today: [], Yesterday: [], 'This Week': [], Older: [] };

    list.forEach((s) => {
      const d = new Date(s.created_at);
      if (d.toDateString() === today.toDateString()) groups.Today.push(s);
      else if (d.toDateString() === yesterday.toDateString()) groups.Yesterday.push(s);
      else if (d > weekAgo) groups['This Week'].push(s);
      else groups.Older.push(s);
    });

    return groups;
  };

  const filteredSessions = searchQuery
    ? sessions.filter(s => (s.title || '').toLowerCase().includes(searchQuery.toLowerCase()))
    : sessions;
  const groupedSessions = groupSessions(filteredSessions);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <div className="chat-layout">
        {/* ═══ Sidebar ═══ */}
        <aside className="chat-sidebar" style={{
          width: sidebarOpen ? '260px' : '0px',
          minWidth: sidebarOpen ? '260px' : '0px',
          opacity: sidebarOpen ? 1 : 0,
          overflow: 'hidden',
          transition: 'width 0.3s ease, min-width 0.3s ease, opacity 0.25s ease',
        }}>

          {/* ── Top Icon Strip ── */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '0.7rem 0.75rem', flexShrink: 0,
          }}>
            {/* Sidebar Close Button */}
            <button
              onClick={toggleSidebar}
              title="Close sidebar"
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                width: '34px', height: '34px', borderRadius: '10px',
                background: 'transparent', border: 'none',
                color: 'var(--cp-text-muted)',
                cursor: 'pointer', transition: 'all 0.2s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = 'var(--cp-text-primary)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--cp-text-muted)'; }}
            >
              <HiOutlineBars3 size={22} />
            </button>

            {/* Action Icons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.15rem' }}>
              <button
                onClick={() => setShowSearch(!showSearch)}
                title="Search chats"
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  width: '34px', height: '34px', borderRadius: '10px',
                  background: 'transparent', border: 'none',
                  color: showSearch ? '#00f2fe' : 'var(--cp-text-muted)',
                  cursor: 'pointer', transition: 'all 0.2s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <HiOutlineMagnifyingGlass size={20} />
              </button>
              <button
                onClick={handleNewChat}
                title="New chat"
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  width: '34px', height: '34px', borderRadius: '10px',
                  background: 'transparent', border: 'none',
                  color: 'var(--cp-text-muted)',
                  cursor: 'pointer', transition: 'all 0.2s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = 'var(--cp-text-primary)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--cp-text-muted)'; }}
              >
                <HiOutlinePencilSquare size={20} />
              </button>
            </div>
          </div>

          {/* Search Bar (toggleable) */}
          {showSearch && (
            <div style={{ padding: '0 0.75rem 0.5rem' }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                background: 'rgba(255,255,255,0.04)', border: '1px solid var(--cp-border)',
                borderRadius: '10px', padding: '0.45rem 0.7rem',
              }}>
                <HiOutlineMagnifyingGlass size={15} style={{ color: 'var(--cp-text-muted)', flexShrink: 0 }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search chats..."
                  autoFocus
                  style={{
                    background: 'transparent', border: 'none', outline: 'none',
                    color: 'var(--cp-text-primary)', fontSize: '0.85rem',
                    width: '100%', fontFamily: 'inherit',
                  }}
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    style={{ background: 'none', border: 'none', color: 'var(--cp-text-muted)', cursor: 'pointer', padding: '0', display: 'flex' }}
                  >
                    <HiOutlineXMark size={14} />
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="chat-sidebar-divider" style={{ margin: '0 0.75rem 0.25rem' }} />

          {/* Query History */}
          <div style={{ flex: 1, overflowY: 'auto', paddingBottom: '0.5rem' }}>
            {sessions.length === 0 ? (
              <div style={{
                padding: '2rem 1rem', textAlign: 'center',
                color: 'var(--cp-text-muted)', fontSize: '0.82rem',
              }}>
                <HiOutlineChatBubbleLeftRight size={28} style={{ margin: '0 auto 0.75rem', opacity: 0.3 }} />
                <p>No chat history yet</p>
                <p style={{ fontSize: '0.75rem', marginTop: '0.3rem', opacity: 0.6 }}>
                  Start a conversation to see it here
                </p>
              </div>
            ) : (
              Object.entries(groupedSessions).map(([label, items]) => {
                if (items.length === 0) return null;
                return (
                  <div key={label} className="chat-sidebar-section">
                    <div className="chat-sidebar-label">{label}</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                      {items.map((s) => (
                        <div
                          key={s.id}
                          style={{ position: 'relative' }}
                          onMouseEnter={() => {}}
                          onMouseLeave={() => { if (contextMenuId === s.id) setContextMenuId(null); }}
                        >
                          <button
                            className={`chat-sidebar-item ${activeSessionId === s.id ? 'active' : ''}`}
                            onClick={() => handleLoadSession(s.id)}
                            style={{ width: '100%', paddingRight: '2rem' }}
                            title={s.title}
                          >
                            <span style={{
                              overflow: 'hidden', textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap', flex: 1, textAlign: 'left',
                            }}>
                              {s.title || 'New Chat'}
                            </span>
                          </button>

                          {/* Context Menu Trigger */}
                          <button
                            onClick={(e) => { e.stopPropagation(); setContextMenuId(contextMenuId === s.id ? null : s.id); }}
                            style={{
                              position: 'absolute', right: '4px', top: '50%', transform: 'translateY(-50%)',
                              background: 'none', border: 'none', color: 'var(--cp-text-muted)',
                              cursor: 'pointer', padding: '0.2rem', borderRadius: '4px',
                              opacity: activeSessionId === s.id || contextMenuId === s.id ? 1 : 0,
                              transition: 'opacity 0.15s',
                            }}
                            onMouseEnter={e => e.currentTarget.style.opacity = 1}
                          >
                            <HiOutlineEllipsisHorizontal size={16} />
                          </button>

                          {/* Context Menu */}
                          {contextMenuId === s.id && (
                            <>
                              <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onClick={() => setContextMenuId(null)} />
                              <div style={{
                                position: 'absolute', right: 0, top: '100%', zIndex: 50,
                                background: 'var(--cp-bg-secondary)', border: '1px solid var(--cp-border)',
                                borderRadius: '10px', padding: '0.35rem', minWidth: '130px',
                                boxShadow: '0 8px 24px rgba(0,0,0,0.5)', backdropFilter: 'blur(20px)',
                              }}>
                                <button
                                  onClick={() => handleDeleteSession(s.id)}
                                  style={{
                                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                                    width: '100%', padding: '0.5rem 0.7rem', borderRadius: '6px',
                                    border: 'none', background: 'transparent',
                                    color: 'var(--cp-error)', fontSize: '0.82rem',
                                    cursor: 'pointer', textAlign: 'left',
                                  }}
                                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255, 82, 82, 0.1)'}
                                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                                >
                                  <HiOutlineTrash size={14} />
                                  Delete
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="chat-sidebar-divider" />

          {/* Device Filter */}
          <div className="chat-sidebar-section">
            <div className="chat-sidebar-label">
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <HiOutlineFunnel size={12} /> Filter
              </span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
              {DEVICE_FILTERS.map((df) => (
                <button
                  key={df.key || 'all'}
                  className={`chat-sidebar-item ${deviceFilter === df.key ? 'active' : ''}`}
                  onClick={() => setDeviceFilter(df.key)}
                  style={{ flex: '1 0 45%', fontSize: '0.78rem', padding: '0.35rem 0.5rem', justifyContent: 'center' }}
                >
                  <span>{df.label}</span>
                </button>
              ))}
            </div>
          </div>

        </aside>

        {/* ═══ Main Chat Area ═══ */}
        <div className="chat-main">
          {/* Sidebar open button (shown when sidebar is collapsed) */}
          {!sidebarOpen && (
            <div style={{
              position: 'absolute', top: '0.6rem', left: '0.75rem', zIndex: 10,
              display: 'flex', alignItems: 'center', gap: '0.4rem',
            }}>
              <button
                onClick={toggleSidebar}
                title="Open sidebar"
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  width: '36px', height: '36px', borderRadius: '10px',
                  background: 'rgba(255,255,255,0.04)', border: '1px solid var(--cp-border)',
                  color: 'var(--cp-text-muted)',
                  cursor: 'pointer', transition: 'all 0.2s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = 'var(--cp-text-primary)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = 'var(--cp-text-muted)'; }}
              >
                <HiOutlineBars3 size={20} />
              </button>
              <button
                onClick={handleNewChat}
                title="New chat"
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  width: '36px', height: '36px', borderRadius: '10px',
                  background: 'rgba(255,255,255,0.04)', border: '1px solid var(--cp-border)',
                  color: 'var(--cp-text-muted)',
                  cursor: 'pointer', transition: 'all 0.2s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = 'var(--cp-text-primary)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = 'var(--cp-text-muted)'; }}
              >
                <HiOutlinePencilSquare size={18} />
              </button>
            </div>
          )}
          {/* Messages */}
          {messages.length === 0 ? (
            <div className="chat-empty animate-fade-in-up">
              <div className="chat-empty-icon">
                <HiOutlineSparkles size={36} style={{ color: 'white' }} />
              </div>
              <h2 style={{ fontSize: '1.3rem', fontWeight: '700', color: 'var(--cp-text-primary)' }}>
                Ask ConfigPilot
              </h2>
              <p style={{ color: 'var(--cp-text-muted)', fontSize: '0.9rem', maxWidth: '400px' }}>
                Ask anything about your network configurations, or upload a new document with the + button.
              </p>

              {selectedDoc && (
                <div className="chat-suggestion-grid">
                  {SUGGESTIONS.map((s, i) => (
                    <button
                      key={i}
                      className="chat-suggestion-btn"
                      onClick={() => handleSuggestion(s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="chat-messages">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`chat-message ${msg.role === 'user' ? 'chat-message-user' : 'chat-message-assistant'}`}
                >
                  <div className={`chat-avatar ${msg.role === 'user' ? 'chat-avatar-user' : 'chat-avatar-assistant'}`}>
                    {msg.role === 'user' ? 'U' : 'CP'}
                  </div>
                  <div>
                    <div className={`chat-bubble ${msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-assistant'} ${
                      msg.role === 'assistant' && isStreaming && idx === messages.length - 1 && !msg.content ? 'streaming-cursor' : ''
                    }`}>
                      {msg.role === 'user' ? (
                        <span>{msg.content}</span>
                      ) : (
                        <div className={
                          isStreaming && idx === messages.length - 1 ? 'streaming-cursor' : ''
                        }>
                          {msg.content ? (
                            <ReactMarkdown>{msg.content}</ReactMarkdown>
                          ) : (
                            isStreaming && idx === messages.length - 1 ? (
                              <div className="typing-indicator">
                                <span></span><span></span><span></span>
                              </div>
                            ) : null
                          )}
                        </div>
                      )}
                    </div>

                    {/* Source Chunks */}
                    {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && (
                      <div className="chat-sources">
                        {msg.sources.map((src, si) => (
                          <button
                            key={si}
                            className="source-chip"
                            onClick={() => setSourceModal(src)}
                            title="Click to view source text"
                          >
                            <HiOutlineDocumentMagnifyingGlass size={12} />
                            <span>{src.filename}</span>
                            {src.page_num && <span>p.{src.page_num}</span>}
                            <span className="source-chip-score">
                              {(src.similarity_score * 100).toFixed(0)}%
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Latency */}
                    {msg.role === 'assistant' && msg.latency_ms != null && (
                      <div className="latency-badge">
                        <HiOutlineClock size={10} />
                        <span>{msg.latency_ms}ms</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div style={{
              padding: '0.6rem 1rem',
              margin: '0 1.5rem',
              borderRadius: '10px',
              background: 'rgba(255, 82, 82, 0.1)',
              border: '1px solid rgba(255, 82, 82, 0.3)',
              color: 'var(--cp-error)',
              fontSize: '0.82rem',
            }}>
              {error}
            </div>
          )}

          {/* Input Area */}
          <div className="chat-input-area">
            <div className="chat-input-wrapper" style={{ display: 'flex', alignItems: 'flex-end', gap: '0.25rem', padding: '0.5rem 0.5rem 0.5rem 0.25rem' }}>
              
              {/* Add Document Button */}
              <button
                onClick={() => setShowUploadModal(true)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  width: '42px', height: '42px', borderRadius: '50%',
                  background: 'transparent', border: 'none',
                  color: 'var(--cp-text-muted)', cursor: 'pointer', flexShrink: 0,
                  transition: 'all 0.2s', marginBottom: '3px'
                }}
                onMouseEnter={e => { e.currentTarget.style.color = 'var(--cp-text-primary)'; e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)'; }}
                onMouseLeave={e => { e.currentTarget.style.color = 'var(--cp-text-muted)'; e.currentTarget.style.background = 'transparent'; }}
                title="Add document"
              >
                <HiOutlinePlus size={24} />
              </button>

              <textarea
                ref={inputRef}
                className="chat-input"
                style={{ flex: 1, padding: '0.85rem 0.5rem', fontSize: '1.05rem' }}
                placeholder="Ask anything..."
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 150)}px`;
                }}
                onKeyDown={handleKeyDown}
                rows={1}
                disabled={isStreaming}
              />

              {/* Mode Dropdown & Send */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', position: 'relative', marginBottom: '3px' }}>
                
                <button
                  onClick={() => setShowModeDropdown(!showModeDropdown)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.4rem',
                    background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.05)',
                    color: 'var(--cp-text-secondary)', fontSize: '0.85rem',
                    cursor: 'pointer', padding: '0.45rem 0.8rem',
                    borderRadius: '16px', transition: 'all 0.2s',
                    whiteSpace: 'nowrap'
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = 'var(--cp-text-primary)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)'; e.currentTarget.style.color = 'var(--cp-text-secondary)'; }}
                >
                  {MODES.find(m => m.key === chatMode)?.label}
                  <HiOutlineChevronUp size={14} />
                </button>

                {showModeDropdown && (
                  <>
                    <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onClick={() => setShowModeDropdown(false)} />
                    <div style={{
                      position: 'absolute', bottom: 'calc(100% + 10px)', right: '40px',
                      background: 'var(--cp-bg-secondary)', border: '1px solid var(--cp-border)',
                      borderRadius: '12px', padding: '0.5rem', display: 'flex', flexDirection: 'column',
                      gap: '0.2rem', zIndex: 50, minWidth: '150px',
                      boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
                      backdropFilter: 'blur(24px)'
                    }}>
                      {MODES.map(mode => (
                        <button
                          key={mode.key}
                          onClick={() => { setChatMode(mode.key); setShowModeDropdown(false); }}
                          style={{
                            display: 'flex', alignItems: 'center', gap: '0.5rem',
                            padding: '0.6rem 0.8rem', borderRadius: '8px', border: 'none',
                            background: chatMode === mode.key ? 'rgba(0, 242, 254, 0.15)' : 'transparent',
                            color: chatMode === mode.key ? '#00f2fe' : 'var(--cp-text-primary)',
                            cursor: 'pointer', textAlign: 'left', fontSize: '0.85rem'
                          }}
                          onMouseEnter={e => { if(chatMode !== mode.key) e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}}
                          onMouseLeave={e => { if(chatMode !== mode.key) e.currentTarget.style.background = 'transparent'}}
                        >
                          {mode.icon}
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                <button
                  className="chat-send-btn"
                  onClick={handleSend}
                  disabled={!input.trim() || isStreaming || !activeDocId}
                  title="Send message"
                >
                  <HiOutlinePaperAirplane size={20} />
                </button>
              </div>
            </div>
            <p style={{
              textAlign: 'center',
              fontSize: '0.7rem',
              color: 'var(--cp-text-muted)',
              marginTop: '0.5rem',
            }}>
              ConfigPilot AI answers from your uploaded docs only • {chatMode} mode
            </p>
          </div>
        </div>
      </div>

      {/* ═══ Upload Modal ═══ */}
      <UploadModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        onUploadComplete={() => fetchDocuments()}
      />

      {/* ═══ Source Modal ═══ */}
      {sourceModal && (
        <div
          className="source-modal-overlay"
          onClick={(e) => { if (e.target === e.currentTarget) setSourceModal(null); }}
        >
          <div className="source-modal animate-fade-in-up">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--cp-text-primary)' }}>
                  Source Context
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--cp-text-muted)', marginTop: '0.2rem' }}>
                  {sourceModal.filename}
                  {sourceModal.page_num && ` • Page ${sourceModal.page_num}`}
                  {' • '}
                  Similarity: {(sourceModal.similarity_score * 100).toFixed(1)}%
                </p>
              </div>
              <button
                onClick={() => setSourceModal(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--cp-text-muted)',
                  cursor: 'pointer',
                  padding: '0.25rem',
                }}
              >
                <HiOutlineXMark size={22} />
              </button>
            </div>
            <div className="source-modal-text">
              {sourceModal.text}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
