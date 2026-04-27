/**
 * ConfigPilot AI — Login Page
 * Google OAuth + Email/Password with premium dark UI.
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { HiOutlineCommandLine, HiOutlineShieldCheck, HiOutlineBolt } from 'react-icons/hi2';
import { FcGoogle } from 'react-icons/fc';

export default function Login() {
  const { loginWithGoogle, loginWithEmail, signupWithEmail, error } = useAuth();
  const navigate = useNavigate();
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setLocalError('');
    try {
      await loginWithGoogle();
      navigate('/chat');
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setLocalError('Please fill in all fields.');
      return;
    }
    setLoading(true);
    setLocalError('');
    try {
      if (isSignup) {
        await signupWithEmail(email, password);
      } else {
        await loginWithEmail(email, password);
      }
      navigate('/chat');
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: <HiOutlineCommandLine size={24} />, title: 'Smart CLI Extraction', desc: 'Get precise commands from your config guides' },
    { icon: <HiOutlineShieldCheck size={24} />, title: 'Config Validation', desc: 'Audit configs for syntax, logic & security issues' },
    { icon: <HiOutlineBolt size={24} />, title: 'Instant Answers', desc: 'RAG-powered responses from your own documents' },
  ];

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      background: 'var(--cp-bg-primary)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Background orbs */}
      <div style={{
        position: 'absolute',
        width: '400px',
        height: '400px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(0, 212, 255, 0.08) 0%, transparent 70%)',
        top: '-100px',
        right: '-100px',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute',
        width: '300px',
        height: '300px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(123, 47, 247, 0.08) 0%, transparent 70%)',
        bottom: '-50px',
        left: '-50px',
        pointerEvents: 'none',
      }} />

      {/* Left Panel — Features */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '3rem',
        maxWidth: '50%',
      }}>
        <div style={{ maxWidth: '480px', margin: '0 auto' }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2.5rem' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              background: 'var(--cp-accent-gradient)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.3rem',
              fontWeight: '800',
              color: 'white',
            }}>
              CP
            </div>
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: '800', lineHeight: '1.2' }}>
                Config<span className="gradient-text">Pilot</span> AI
              </h1>
              <p style={{ fontSize: '0.8rem', color: 'var(--cp-text-muted)' }}>
                Network Configuration Intelligence
              </p>
            </div>
          </div>

          <h2 style={{
            fontSize: '2rem',
            fontWeight: '800',
            lineHeight: '1.2',
            marginBottom: '1rem',
            color: 'var(--cp-text-primary)',
          }}>
            Your config guides,<br />
            <span className="gradient-text">now intelligent.</span>
          </h2>

          <p style={{
            color: 'var(--cp-text-secondary)',
            fontSize: '1rem',
            lineHeight: '1.7',
            marginBottom: '2.5rem',
          }}>
            Upload PDF/DOCX networking docs. Ask questions in natural language. 
            Get precise CLI commands and step-by-step instructions instantly.
          </p>

          {/* Feature cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {features.map((f, i) => (
              <div
                key={i}
                className="glass-card animate-fade-in-up"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  padding: '1rem 1.25rem',
                  animationDelay: `${i * 0.1}s`,
                }}
              >
                <div style={{ color: 'var(--cp-accent-primary)', flexShrink: 0 }}>{f.icon}</div>
                <div>
                  <p style={{ fontWeight: '600', fontSize: '0.9rem', color: 'var(--cp-text-primary)' }}>{f.title}</p>
                  <p style={{ fontSize: '0.8rem', color: 'var(--cp-text-muted)' }}>{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel — Auth Form */}
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '3rem',
      }}>
        <div
          className="glass-card animate-fade-in-up"
          style={{
            padding: '2.5rem',
            width: '100%',
            maxWidth: '420px',
          }}
        >
          <h3 style={{
            fontSize: '1.25rem',
            fontWeight: '700',
            marginBottom: '0.5rem',
            color: 'var(--cp-text-primary)',
          }}>
            {isSignup ? 'Create Account' : 'Welcome Back'}
          </h3>
          <p style={{
            color: 'var(--cp-text-muted)',
            fontSize: '0.85rem',
            marginBottom: '1.5rem',
          }}>
            {isSignup ? 'Sign up to start using ConfigPilot AI' : 'Sign in to continue to ConfigPilot AI'}
          </p>

          {/* Error display */}
          {(localError || error) && (
            <div style={{
              padding: '0.75rem 1rem',
              borderRadius: '10px',
              background: 'rgba(255, 82, 82, 0.1)',
              border: '1px solid rgba(255, 82, 82, 0.3)',
              color: 'var(--cp-error)',
              fontSize: '0.85rem',
              marginBottom: '1rem',
            }}>
              {localError || error}
            </div>
          )}

          {/* Google Button */}
          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.75rem',
              padding: '0.8rem',
              borderRadius: '12px',
              border: '1px solid var(--cp-border)',
              background: 'rgba(255, 255, 255, 0.03)',
              color: 'var(--cp-text-primary)',
              fontSize: '0.9rem',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s ease',
              opacity: loading ? 0.6 : 1,
              marginBottom: '1.5rem',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.07)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)'; }}
          >
            <FcGoogle size={20} />
            Continue with Google
          </button>

          {/* Divider */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            marginBottom: '1.5rem',
          }}>
            <div style={{ flex: 1, height: '1px', background: 'var(--cp-border)' }} />
            <span style={{ color: 'var(--cp-text-muted)', fontSize: '0.8rem' }}>or</span>
            <div style={{ flex: 1, height: '1px', background: 'var(--cp-border)' }} />
          </div>

          {/* Email Form */}
          <form onSubmit={handleEmailAuth}>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', color: 'var(--cp-text-secondary)', fontSize: '0.85rem', marginBottom: '0.4rem', fontWeight: '500' }}>
                Email
              </label>
              <input
                type="email"
                className="input-field"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', color: 'var(--cp-text-secondary)', fontSize: '0.85rem', marginBottom: '0.4rem', fontWeight: '500' }}>
                Password
              </label>
              <input
                type="password"
                className="input-field"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
              style={{ width: '100%' }}
            >
              {loading ? 'Please wait...' : (isSignup ? 'Create Account' : 'Sign In')}
            </button>
          </form>

          {/* Toggle */}
          <p style={{
            textAlign: 'center',
            marginTop: '1.5rem',
            color: 'var(--cp-text-muted)',
            fontSize: '0.85rem',
          }}>
            {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              onClick={() => { setIsSignup(!isSignup); setLocalError(''); }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--cp-accent-primary)',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '0.85rem',
              }}
            >
              {isSignup ? 'Sign In' : 'Sign Up'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
