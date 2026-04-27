/**
 * ConfigPilot AI — Documents Hook
 * Handles document upload, listing, and deletion via API.
 */

import { useState, useCallback } from 'react';
import api from '../services/api';

export function useDocuments() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/api/documents');
      setDocuments(response.data.documents || []);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to fetch documents.');
    } finally {
      setLoading(false);
    }
  }, []);

  const uploadDocument = useCallback(async (file) => {
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await api.post('/api/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      // Refresh document list after upload
      await fetchDocuments();
      return response.data;
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to upload document.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setUploading(false);
    }
  }, [fetchDocuments]);

  const deleteDocument = useCallback(async (docId) => {
    setError(null);
    try {
      await api.delete(`/api/documents/${docId}`);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to delete document.');
    }
  }, []);

  return {
    documents,
    loading,
    uploading,
    error,
    fetchDocuments,
    uploadDocument,
    deleteDocument,
  };
}
