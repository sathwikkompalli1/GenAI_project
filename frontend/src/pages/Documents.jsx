/**
 * ConfigPilot AI — Documents Page
 * Upload, manage, and view document processing status.
 */

import { useState, useEffect } from 'react';
import { useDocuments } from '../hooks/useDocuments';
import Navbar from '../components/Navbar';
import UploadModal from '../components/UploadModal';
import {
  HiOutlineDocumentArrowUp,
  HiOutlineTrash,
  HiOutlineDocumentText,
  HiOutlineArrowPath,
} from 'react-icons/hi2';

export default function Documents() {
  const { documents, loading, uploading, error, fetchDocuments, uploadDocument, deleteDocument } = useDocuments();
  const [showUpload, setShowUpload] = useState(false);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  // Poll for processing documents
  useEffect(() => {
    const processingDocs = documents.filter((d) => d.status === 'processing');
    if (processingDocs.length === 0) return;

    const interval = setInterval(() => {
      fetchDocuments();
    }, 5000);

    return () => clearInterval(interval);
  }, [documents, fetchDocuments]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />

      <main style={{ flex: 1, padding: '2rem', maxWidth: '1000px', margin: '0 auto', width: '100%' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--cp-text-primary)' }}>Documents</h1>
            <p style={{ color: 'var(--cp-text-muted)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
              Upload and manage your network configuration guides
            </p>
          </div>
          <button className="btn-primary" onClick={() => setShowUpload(true)}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <HiOutlineDocumentArrowUp size={18} />
              Upload Document
            </span>
          </button>
        </div>

        {/* Error Banner */}
        {error && (
          <div style={{
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            background: 'rgba(255, 82, 82, 0.1)',
            border: '1px solid rgba(255, 82, 82, 0.3)',
            color: 'var(--cp-error)',
            fontSize: '0.85rem',
            marginBottom: '1.5rem',
          }}>
            {error}
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && documents.length === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton" style={{ height: '80px', width: '100%' }} />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && documents.length === 0 && (
          <div
            className="glass-card animate-fade-in-up"
            style={{
              textAlign: 'center',
              padding: '4rem 2rem',
            }}
          >
            <HiOutlineDocumentText size={64} style={{ color: 'var(--cp-text-muted)', margin: '0 auto 1rem' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: '600', color: 'var(--cp-text-primary)', marginBottom: '0.5rem' }}>
              No documents yet
            </h3>
            <p style={{ color: 'var(--cp-text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              Upload a PDF or DOCX network configuration guide to get started
            </p>
            <button className="btn-primary" onClick={() => setShowUpload(true)}>
              Upload Your First Document
            </button>
          </div>
        )}

        {/* Document List */}
        {documents.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {documents.map((doc, idx) => (
              <div
                key={doc.id}
                className="glass-card glass-card-hover animate-fade-in-up"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1.25rem 1.5rem',
                  animationDelay: `${idx * 0.05}s`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1 }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: 'rgba(0, 212, 255, 0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    <HiOutlineDocumentText size={20} style={{ color: 'var(--cp-accent-primary)' }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{
                      fontWeight: '600',
                      fontSize: '0.95rem',
                      color: 'var(--cp-text-primary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}>
                      {doc.filename}
                    </p>
                    <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.3rem', flexWrap: 'wrap' }}>
                      {doc.chunk_count && (
                        <span style={{ fontSize: '0.78rem', color: 'var(--cp-text-muted)' }}>
                          {doc.chunk_count} chunks
                        </span>
                      )}
                      {doc.device_tags?.map((tag) => (
                        <span key={tag} style={{
                          fontSize: '0.72rem',
                          padding: '0.15rem 0.5rem',
                          borderRadius: '6px',
                          background: 'rgba(0, 212, 255, 0.1)',
                          color: 'var(--cp-accent-primary)',
                        }}>
                          {tag}
                        </span>
                      ))}
                      {doc.protocol_tags?.map((tag) => (
                        <span key={tag} style={{
                          fontSize: '0.72rem',
                          padding: '0.15rem 0.5rem',
                          borderRadius: '6px',
                          background: 'rgba(123, 47, 247, 0.1)',
                          color: 'var(--cp-accent-secondary)',
                        }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  {/* Status badge */}
                  <span className={`badge badge-${doc.status}`}>
                    {doc.status === 'processing' && (
                      <HiOutlineArrowPath size={12} style={{ marginRight: '0.3rem', display: 'inline' }} />
                    )}
                    {doc.status}
                  </span>

                  {/* Delete button */}
                  <button
                    onClick={() => deleteDocument(doc.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--cp-text-muted)',
                      cursor: 'pointer',
                      padding: '0.4rem',
                      borderRadius: '8px',
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = 'var(--cp-error)';
                      e.currentTarget.style.background = 'rgba(255, 82, 82, 0.1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = 'var(--cp-text-muted)';
                      e.currentTarget.style.background = 'none';
                    }}
                    title="Delete document"
                  >
                    <HiOutlineTrash size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Upload Modal */}
      <UploadModal
        isOpen={showUpload}
        onClose={() => setShowUpload(false)}
        onUpload={uploadDocument}
      />
    </div>
  );
}
