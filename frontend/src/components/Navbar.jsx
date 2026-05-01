/**
 * ConfigPilot AI — Navbar Component
 * Top navigation bar with logo, nav links, user info, and logout.
 */

import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { HiOutlineChatBubbleLeftRight, HiOutlineDocumentText, HiOutlineInformationCircle } from 'react-icons/hi2';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const navLinks = [
    { to: '/chat', label: 'Chat', icon: <HiOutlineChatBubbleLeftRight size={18} /> },
    { to: '/documents', label: 'Documents', icon: <HiOutlineDocumentText size={18} /> },
  ];

  return (
    <nav style={{
      position: 'sticky',
      top: 0,
      zIndex: 50,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0.75rem 1.5rem',
      background: 'rgba(3, 3, 5, 0.6)',
      backdropFilter: 'blur(24px)',
      borderBottom: '1px solid var(--cp-border)',
    }}>
      {/* Left Section: Logo & About Icon */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <Link to="/chat" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            background: 'var(--cp-accent-gradient)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.1rem',
            fontWeight: '800',
            color: 'white',
          }}>
            CP
          </div>
          <span style={{
            fontSize: '1.1rem',
            fontWeight: '700',
            color: 'var(--cp-text-primary)',
            letterSpacing: '-0.02em',
          }}>
            Config<span className="gradient-text">Pilot</span>
          </span>
        </Link>
        <Link 
          to="/about" 
          title="About ConfigPilot"
          style={{
            display: 'flex',
            alignItems: 'center',
            color: 'var(--cp-text-muted)',
            transition: 'all 0.2s ease',
            padding: '0.25rem',
            borderRadius: '50%',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = 'var(--cp-accent-primary)';
            e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = 'var(--cp-text-muted)';
            e.currentTarget.style.background = 'transparent';
          }}
        >
          <HiOutlineInformationCircle size={20} />
        </Link>
      </div>

      {/* Nav Links */}
      <div style={{ display: 'flex', gap: '0.25rem' }}>
        {navLinks.map((link) => {
          const isActive = location.pathname === link.to;
          return (
            <Link
              key={link.to}
              to={link.to}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.5rem 1rem',
                borderRadius: '10px',
                textDecoration: 'none',
                fontSize: '0.875rem',
                fontWeight: isActive ? '600' : '500',
                color: isActive ? 'var(--cp-accent-primary)' : 'var(--cp-text-secondary)',
                background: isActive ? 'rgba(0, 212, 255, 0.1)' : 'transparent',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                  e.currentTarget.style.color = 'var(--cp-text-primary)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = 'var(--cp-text-secondary)';
                }
              }}
            >
              {link.icon}
              {link.label}
            </Link>
          );
        })}
      </div>

      {/* Right Section: User Info */}
      <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.75rem' }}>
        {user && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt="avatar"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    border: '2px solid var(--cp-border)',
                  }}
                />
              ) : (
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'var(--cp-accent-gradient)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.75rem',
                  fontWeight: '700',
                  color: 'white',
                }}>
                  {(user.displayName || user.email || '?')[0].toUpperCase()}
                </div>
              )}
              <span style={{
                fontSize: '0.85rem',
                color: 'var(--cp-text-secondary)',
                maxWidth: '120px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}>
                {user.displayName || user.email}
              </span>
            </div>
            <button
              onClick={logout}
              style={{
                padding: '0.4rem 0.8rem',
                borderRadius: '8px',
                background: 'transparent',
                border: '1px solid var(--cp-border)',
                color: 'var(--cp-text-muted)',
                fontSize: '0.8rem',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--cp-error)';
                e.currentTarget.style.color = 'var(--cp-error)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--cp-border)';
                e.currentTarget.style.color = 'var(--cp-text-muted)';
              }}
            >
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
