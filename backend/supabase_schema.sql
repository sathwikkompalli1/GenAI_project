-- ============================================================
-- ConfigPilot AI — Supabase Database Schema
-- Run this SQL in your Supabase SQL Editor:
-- https://supabase.com/dashboard → Your Project → SQL Editor
-- ============================================================

-- ── Enable UUID extension ──
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ══════════════════════════════════════════════════════════════
-- 1. USERS TABLE
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS users (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    firebase_uid TEXT UNIQUE NOT NULL,
    email TEXT NOT NULL,
    display_name TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast Firebase UID lookups
CREATE INDEX IF NOT EXISTS idx_users_firebase_uid ON users (firebase_uid);

-- ══════════════════════════════════════════════════════════════
-- 2. DOCUMENTS TABLE
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    filename TEXT NOT NULL,
    file_url TEXT,
    chunk_count INTEGER,
    index_path TEXT,
    device_tags TEXT[] DEFAULT '{}',
    protocol_tags TEXT[] DEFAULT '{}',
    status TEXT DEFAULT 'processing' CHECK (status IN ('processing', 'ready', 'failed')),
    uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for user document queries
CREATE INDEX IF NOT EXISTS idx_documents_user_id ON documents (user_id);
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents (status);

-- ══════════════════════════════════════════════════════════════
-- 3. CHAT SESSIONS TABLE
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS chat_sessions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT DEFAULT 'New Chat',
    doc_id UUID REFERENCES documents(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for user session queries
CREATE INDEX IF NOT EXISTS idx_chat_sessions_user_id ON chat_sessions (user_id);

-- ══════════════════════════════════════════════════════════════
-- 4. CHAT MESSAGES TABLE
-- ══════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS chat_messages (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    mode TEXT DEFAULT 'standard',
    sources JSONB DEFAULT '[]',
    latency_ms INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for session message queries
CREATE INDEX IF NOT EXISTS idx_chat_messages_session_id ON chat_messages (session_id);

-- ══════════════════════════════════════════════════════════════
-- 5. ROW LEVEL SECURITY (RLS)
-- ══════════════════════════════════════════════════════════════
-- NOTE: Since the backend uses the Supabase SERVICE ROLE key,
-- RLS policies are bypassed. These are here for future client-
-- side Supabase usage if needed.

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- Service role bypasses RLS, so no policies needed for backend.
-- Add policies here if you add client-side Supabase access later.
