/**
 * ConfigPilot AI — Upload Modal Component
 * Drag-and-drop file upload with progress indicator.
 */

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { HiOutlineDocumentArrowUp, HiOutlineXMark, HiOutlineCheckCircle, HiOutlineExclamationCircle } from 'react-icons/hi2';

export default function UploadModal({ isOpen, onClose, onUpload }) {
  const [uploadState, setUploadState] = useState('idle'); // idle | uploading | success | error
  const [errorMsg, setErrorMsg] = useState('');
  const [fileName, setFileName] = useState('');

  const onDrop = useCallback(async (acceptedFiles, rejectedFiles) => {
    if (rejectedFiles.length > 0) {
      setUploadState('error');
      setErrorMsg('Invalid file type. Only PDF and DOCX files are accepted.');
      return;
    }

    if (acceptedFiles.length === 0) return;

    const file = acceptedFiles[0];
    setFileName(file.name);
    setUploadState('uploading');
    setErrorMsg('');

    try {
      await onUpload(file);
      setUploadState('success');
      setTimeout(() => {
        handleClose();
      }, 1500);
    } catch (err) {
      setUploadState('error');
      setErrorMsg(err.message || 'Upload failed.');
    }
  }, [onUpload]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    maxFiles: 1,
    maxSize: 25 * 1024 * 1024, // 25MB
  });

  const handleClose = () => {
    setUploadState('idle');
    setErrorMsg('');
    setFileName('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(8px)',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
    >
      <div
        className="animate-fade-in-up"
        style={{
          background: 'var(--cp-bg-secondary)',
          border: '1px solid var(--cp-border)',
          borderRadius: '20px',
          padding: '2rem',
          width: '90%',
          maxWidth: '520px',
          position: 'relative',
        }}
      >
        {/* Close button */}
        <button
          onClick={handleClose}
          style={{
            position: 'absolute',
            top: '1rem',
            right: '1rem',
            background: 'none',
            border: 'none',
            color: 'var(--cp-text-muted)',
            cursor: 'pointer',
            padding: '0.25rem',
          }}
        >
          <HiOutlineXMark size={24} />
        </button>

        <h2 style={{
          fontSize: '1.25rem',
          fontWeight: '700',
          marginBottom: '0.5rem',
          color: 'var(--cp-text-primary)',
        }}>
          Upload Document
        </h2>
        <p style={{
          fontSize: '0.85rem',
          color: 'var(--cp-text-muted)',
          marginBottom: '1.5rem',
        }}>
          Upload a PDF or DOCX network configuration guide to get started.
        </p>

        {/* Drop Zone */}
        {uploadState === 'idle' && (
          <div
            {...getRootProps()}
            style={{
              border: `2px dashed ${isDragActive ? 'var(--cp-accent-primary)' : 'var(--cp-border)'}`,
              borderRadius: '16px',
              padding: '3rem 2rem',
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              background: isDragActive ? 'rgba(0, 212, 255, 0.05)' : 'transparent',
            }}
          >
            <input {...getInputProps()} />
            <HiOutlineDocumentArrowUp
              size={48}
              style={{ color: 'var(--cp-accent-primary)', margin: '0 auto 1rem' }}
            />
            <p style={{ color: 'var(--cp-text-primary)', fontWeight: '600', marginBottom: '0.5rem' }}>
              {isDragActive ? 'Drop your file here...' : 'Drag & drop your file here'}
            </p>
            <p style={{ color: 'var(--cp-text-muted)', fontSize: '0.85rem' }}>
              or click to browse • PDF, DOCX • Max 25MB
            </p>
          </div>
        )}

        {/* Uploading State */}
        {uploadState === 'uploading' && (
          <div style={{ textAlign: 'center', padding: '2rem 0' }}>
            <div className="typing-indicator" style={{ justifyContent: 'center', marginBottom: '1rem' }}>
              <span></span><span></span><span></span>
            </div>
            <p style={{ color: 'var(--cp-text-primary)', fontWeight: '600' }}>Processing {fileName}...</p>
            <p style={{ color: 'var(--cp-text-muted)', fontSize: '0.85rem', marginTop: '0.5rem' }}>
              Extracting text, chunking, and building vector index
            </p>
          </div>
        )}

        {/* Success State */}
        {uploadState === 'success' && (
          <div style={{ textAlign: 'center', padding: '2rem 0' }}>
            <HiOutlineCheckCircle size={48} style={{ color: 'var(--cp-success)', margin: '0 auto 1rem' }} />
            <p style={{ color: 'var(--cp-success)', fontWeight: '600' }}>Upload Successful!</p>
            <p style={{ color: 'var(--cp-text-muted)', fontSize: '0.85rem', marginTop: '0.5rem' }}>
              {fileName} is being processed
            </p>
          </div>
        )}

        {/* Error State */}
        {uploadState === 'error' && (
          <div style={{ textAlign: 'center', padding: '2rem 0' }}>
            <HiOutlineExclamationCircle size={48} style={{ color: 'var(--cp-error)', margin: '0 auto 1rem' }} />
            <p style={{ color: 'var(--cp-error)', fontWeight: '600' }}>Upload Failed</p>
            <p style={{ color: 'var(--cp-text-muted)', fontSize: '0.85rem', marginTop: '0.5rem' }}>
              {errorMsg}
            </p>
            <button
              className="btn-secondary"
              onClick={() => setUploadState('idle')}
              style={{ marginTop: '1rem' }}
            >
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
