/**
 * ConfigPilot AI — About Page
 * Project overview, architecture, and technology stack.
 */

import Navbar from '../components/Navbar';
import {
  HiOutlineCpuChip,
  HiOutlineDocumentMagnifyingGlass,
  HiOutlineShieldCheck,
  HiOutlineBolt,
  HiOutlineCommandLine,
  HiOutlineAcademicCap,
} from 'react-icons/hi2';

export default function About() {
  const features = [
    { icon: <HiOutlineDocumentMagnifyingGlass size={28} />, title: 'Document Intelligence', desc: 'Upload PDF/DOCX config guides and query them with natural language.' },
    { icon: <HiOutlineCpuChip size={28} />, title: 'RAG Pipeline', desc: 'FAISS vector search + Gemini LLM for accurate, grounded responses.' },
    { icon: <HiOutlineCommandLine size={28} />, title: 'CLI Extraction', desc: 'Commands Only mode strips prose and returns just the config commands.' },
    { icon: <HiOutlineShieldCheck size={28} />, title: 'Config Validator', desc: 'Audit configurations for syntax errors, security issues, and best practices.' },
    { icon: <HiOutlineAcademicCap size={28} />, title: 'Adaptive Modes', desc: 'Beginner-friendly explanations or expert-level precision — you choose.' },
    { icon: <HiOutlineBolt size={28} />, title: 'Streaming Responses', desc: 'Real-time SSE streaming for instant, token-by-token answers.' },
  ];

  const techStack = [
    { layer: 'Frontend', tech: 'React 18 + Vite + Tailwind CSS' },
    { layer: 'Backend', tech: 'FastAPI (Python 3.11)' },
    { layer: 'Embeddings', tech: 'all-MiniLM-L6-v2 (384-dim)' },
    { layer: 'Vector Store', tech: 'FAISS (in-process)' },
    { layer: 'LLM', tech: 'Google Gemini 1.5 Flash / Pro' },
    { layer: 'Auth', tech: 'Firebase Authentication' },
    { layer: 'Database', tech: 'Supabase (PostgreSQL)' },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />

      <main style={{ flex: 1, padding: '2rem', maxWidth: '900px', margin: '0 auto', width: '100%' }}>
        {/* Hero */}
        <div className="animate-fade-in-up" style={{ textAlign: 'center', marginBottom: '3rem', paddingTop: '2rem' }}>
          <div style={{
            width: '72px',
            height: '72px',
            borderRadius: '18px',
            background: 'var(--cp-accent-gradient)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.8rem',
            fontWeight: '800',
            color: 'white',
            margin: '0 auto 1.5rem',
          }}>
            CP
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: '800', marginBottom: '0.75rem' }}>
            Config<span className="gradient-text">Pilot</span> AI
          </h1>
          <p style={{
            color: 'var(--cp-text-secondary)',
            fontSize: '1.05rem',
            maxWidth: '600px',
            margin: '0 auto',
            lineHeight: '1.7',
          }}>
            An intelligent network configuration assistant powered by Retrieval-Augmented Generation.
            Transform static PDF/DOCX configuration guides into a live, queryable knowledge base.
          </p>
        </div>

        {/* Features Grid */}
        <h2 style={{
          fontSize: '1.2rem',
          fontWeight: '700',
          color: 'var(--cp-text-primary)',
          marginBottom: '1.25rem',
          textAlign: 'center',
        }}>
          Key Features
        </h2>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '1rem',
          marginBottom: '3rem',
        }}>
          {features.map((f, i) => (
            <div
              key={i}
              className="glass-card glass-card-hover animate-fade-in-up"
              style={{
                padding: '1.5rem',
                animationDelay: `${i * 0.08}s`,
              }}
            >
              <div style={{ color: 'var(--cp-accent-primary)', marginBottom: '0.75rem' }}>{f.icon}</div>
              <h3 style={{ fontWeight: '600', fontSize: '0.95rem', marginBottom: '0.4rem', color: 'var(--cp-text-primary)' }}>
                {f.title}
              </h3>
              <p style={{ color: 'var(--cp-text-muted)', fontSize: '0.85rem', lineHeight: '1.5' }}>
                {f.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Tech Stack */}
        <h2 style={{
          fontSize: '1.2rem',
          fontWeight: '700',
          color: 'var(--cp-text-primary)',
          marginBottom: '1.25rem',
          textAlign: 'center',
        }}>
          Technology Stack
        </h2>
        <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '3rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {techStack.map((item, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.6rem 0',
                  borderBottom: i < techStack.length - 1 ? '1px solid var(--cp-border)' : 'none',
                }}
              >
                <span style={{ color: 'var(--cp-text-muted)', fontSize: '0.85rem', fontWeight: '500' }}>
                  {item.layer}
                </span>
                <span style={{ color: 'var(--cp-accent-primary)', fontSize: '0.85rem', fontWeight: '600' }}>
                  {item.tech}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <p style={{
          textAlign: 'center',
          color: 'var(--cp-text-muted)',
          fontSize: '0.8rem',
          paddingBottom: '2rem',
        }}>
          Built with ❤️ for networking students and engineers • Powered by Google Gemini
        </p>
      </main>
    </div>
  );
}
