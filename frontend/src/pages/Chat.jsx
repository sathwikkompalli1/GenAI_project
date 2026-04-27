/**
 * ConfigPilot AI — Chat Page
 * Full RAG-powered chat interface with document selection,
 * mode picker, streaming messages, and source display.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useChat } from '../hooks/useChat';
import { useDocuments } from '../hooks/useDocuments';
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
} from 'react-icons/hi2';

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
  const { messages, isStreaming, error, sendMessage, clearMessages } = useChat();
  const { documents, fetchDocuments } = useDocuments();
  const {
    activeDocId, setActiveDocId,
    chatMode, setChatMode,
    deviceFilter, setDeviceFilter,
  } = useAppStore();

  const [input, setInput] = useState('');
  const [sourceModal, setSourceModal] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Fetch docs on mount
  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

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

  const handleSend = useCallback(() => {
    const query = input.trim();
    if (!query || isStreaming) return;

    if (!activeDocId) {
      alert('Please select a document first. Upload one from the Documents page if you haven\'t already.');
      return;
    }

    setInput('');
    sendMessage(query, activeDocId, chatMode, deviceFilter);
  }, [input, isStreaming, activeDocId, chatMode, deviceFilter, sendMessage]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestion = (text) => {
    if (!activeDocId) {
      alert('Please select a document first.');
      return;
    }
    setInput('');
    sendMessage(text, activeDocId, chatMode, deviceFilter);
  };

  const readyDocs = documents.filter((d) => d.status === 'ready');
  const selectedDoc = documents.find((d) => d.id === activeDocId);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />

      <div className="chat-layout">
        {/* ═══ Sidebar ═══ */}
        <aside className="chat-sidebar">
          {/* Document Selector */}
          <div className="chat-sidebar-section">
            <div className="chat-sidebar-label">Document</div>
            {readyDocs.length === 0 ? (
              <button
                className="chat-sidebar-item"
                onClick={() => navigate('/documents')}
                style={{ color: 'var(--cp-accent-primary)' }}
              >
                <HiOutlineDocumentText size={16} />
                <span>Upload a document →</span>
              </button>
            ) : (
              readyDocs.map((doc) => (
                <button
                  key={doc.id}
                  className={`chat-sidebar-item ${activeDocId === doc.id ? 'active' : ''}`}
                  onClick={() => setActiveDocId(doc.id)}
                  title={doc.filename}
                >
                  <HiOutlineDocumentText size={16} />
                  <span style={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    flex: 1,
                  }}>
                    {doc.filename}
                  </span>
                </button>
              ))
            )}
          </div>

          <div className="chat-sidebar-divider" />

          {/* Mode Picker */}
          <div className="chat-sidebar-section">
            <div className="chat-sidebar-label">Response Mode</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              {MODES.map((mode) => (
                <button
                  key={mode.key}
                  className={`chat-sidebar-item ${chatMode === mode.key ? 'active' : ''}`}
                  onClick={() => setChatMode(mode.key)}
                >
                  {mode.icon}
                  <span>{mode.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="chat-sidebar-divider" />

          {/* Device Filter */}
          <div className="chat-sidebar-section">
            <div className="chat-sidebar-label">
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <HiOutlineFunnel size={12} /> Device Filter
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              {DEVICE_FILTERS.map((df) => (
                <button
                  key={df.key || 'all'}
                  className={`chat-sidebar-item ${deviceFilter === df.key ? 'active' : ''}`}
                  onClick={() => setDeviceFilter(df.key)}
                >
                  <span>{df.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Spacer */}
          <div style={{ flex: 1 }} />

          {/* Clear Chat */}
          {messages.length > 0 && (
            <div style={{ padding: '1rem' }}>
              <button
                className="chat-sidebar-item"
                onClick={clearMessages}
                style={{ color: 'var(--cp-error)', justifyContent: 'center' }}
              >
                <HiOutlineTrash size={14} />
                <span>Clear Chat</span>
              </button>
            </div>
          )}
        </aside>

        {/* ═══ Main Chat Area ═══ */}
        <div className="chat-main">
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
                {selectedDoc
                  ? `Ask anything about "${selectedDoc.filename}"`
                  : 'Select a document from the sidebar, then ask your question'
                }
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
            <div className="chat-input-wrapper">
              <textarea
                ref={inputRef}
                className="chat-input"
                placeholder={
                  selectedDoc
                    ? `Ask about ${selectedDoc.filename}...`
                    : 'Select a document first...'
                }
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                disabled={isStreaming}
              />
              <button
                className="chat-send-btn"
                onClick={handleSend}
                disabled={!input.trim() || isStreaming || !activeDocId}
                title="Send message"
              >
                <HiOutlinePaperAirplane size={20} />
              </button>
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
