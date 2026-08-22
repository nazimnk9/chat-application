'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';

const LoginPage: React.FC = () => {
  const { user, loading: sessionLoading, login } = useAuth();
  const router = useRouter();

  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isColdStart, setIsColdStart] = useState(false);

  const coldStartTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-redirect if session is active
  useEffect(() => {
    if (!sessionLoading && user) {
      router.push('/chat');
    }
  }, [user, sessionLoading, router]);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (coldStartTimerRef.current) {
        clearTimeout(coldStartTimerRef.current);
      }
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) {
      setErrorMsg('Phone number is required.');
      return;
    }
    if (!name.trim()) {
      setErrorMsg('Name is required to set up your account.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setIsColdStart(false);

    // Set a timer to detect Render server cold starts
    // If the request doesn't complete in 1.5s, trigger the cold start banner
    coldStartTimerRef.current = setTimeout(() => {
      setIsColdStart(true);
    }, 1500);

    try {
      await login(phone.trim(), name.trim());
      // On success, redirect to chat page
      router.push('/chat');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Authentication failed. Please check network connection.';
      console.error('Login submit error:', err);
      setIsColdStart(false);
      setErrorMsg(errorMessage);
    } finally {
      if (coldStartTimerRef.current) {
        clearTimeout(coldStartTimerRef.current);
      }
      setLoading(false);
    }
  };

  if (sessionLoading) {
    return (
      <div className="login-screen-loader">
        <div className="spinner"></div>
        <span>Restoring your session...</span>
        <style jsx>{`
          .login-screen-loader {
            width: 100vw;
            height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 1.25rem;
            background: var(--bg-darker);
            color: var(--text-secondary);
            font-size: 0.9rem;
          }
          .spinner {
            width: 32px;
            height: 32px;
            border: 3px solid rgba(255, 255, 255, 0.1);
            border-top-color: var(--primary);
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="login-layout">
      {/* Visual background elements */}
      <div className="glow-orb"></div>

      <div className="login-container glass glow-hover">
        <div className="login-header">
          <div className="logo-badge">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <h2>Join Synapse Chat</h2>
          <p>Register a new account or log in instantly using your credentials.</p>
        </div>

        {errorMsg && <div className="error-banner">{errorMsg}</div>}

        {/* Cold Start Banner warning */}
        {isColdStart && (
          <div className="cold-start-banner">
            <div className="cold-start-header">
              <svg className="warning-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              <span>Server Cold Start Detected</span>
            </div>
            <p>Our server is waking up on a free Render hosting tier. This can take up to 45 seconds on initial load. We appreciate your patience!</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="phone">Phone Number</label>
            <input
              type="tel"
              id="phone"
              className="input-field"
              placeholder="e.g. +1 555 123 4567"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setErrorMsg('');
              }}
              disabled={loading}
              autoComplete="tel"
            />
          </div>

          <div className="form-group">
            <label htmlFor="name">Display Name</label>
            <input
              type="text"
              id="name"
              className="input-field"
              placeholder="e.g. Ada Lovelace"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrorMsg('');
              }}
              disabled={loading}
              autoComplete="name"
            />
          </div>

          <button 
            type="submit" 
            className="btn-primary login-submit-btn" 
            disabled={loading || !phone.trim() || !name.trim()}
          >
            {loading ? (
              <span className="loading-btn-content">
                <div className="spinner btn-spinner"></div>
                Authenticating...
              </span>
            ) : (
              'Enter Application'
            )}
          </button>
        </form>
      </div>

      <style jsx>{`
        .login-layout {
          width: 100vw;
          height: 100vh;
          overflow: hidden;
          position: relative;
          background: var(--bg-darker);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .glow-orb {
          position: absolute;
          width: 50vw;
          height: 50vh;
          background: var(--primary);
          filter: blur(120px);
          opacity: 0.12;
          border-radius: 50%;
          pointer-events: none;
          top: 25%;
          left: 25%;
          z-index: 0;
        }

        .login-container {
          width: 90%;
          max-width: 420px;
          border-radius: 24px;
          padding: 2.5rem 2rem;
          z-index: 10;
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
          background: rgba(10, 14, 23, 0.65);
        }

        .login-header {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 0.75rem;
        }

        .logo-badge {
          width: 52px;
          height: 52px;
          border-radius: 16px;
          background: var(--primary-glow);
          color: var(--primary);
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(99, 102, 241, 0.2);
          box-shadow: 0 4px 12px rgba(99, 102, 241, 0.15);
        }

        h2 {
          font-size: 1.35rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        p {
          font-size: 0.85rem;
          color: var(--text-secondary);
          line-height: 1.45;
        }

        .login-form {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        label {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 0.02em;
        }

        .login-submit-btn {
          margin-top: 0.5rem;
          padding: 0.85rem !important;
          font-size: 0.95rem !important;
        }

        .loading-btn-content {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
        }

        .error-banner {
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.2);
          color: var(--error);
          padding: 0.75rem 1rem;
          border-radius: 12px;
          font-size: 0.82rem;
          line-height: 1.4;
        }

        .cold-start-banner {
          background: rgba(245, 158, 11, 0.08);
          border: 1px solid rgba(245, 158, 11, 0.25);
          color: var(--text-primary);
          padding: 0.75rem 1rem;
          border-radius: 12px;
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
        }

        .cold-start-header {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          color: var(--warning);
          font-weight: 700;
          font-size: 0.85rem;
        }

        .cold-start-banner p {
          font-size: 0.78rem;
          color: var(--text-secondary);
          line-height: 1.4;
          text-align: left;
        }

        .warning-icon {
          flex-shrink: 0;
        }

        /* Spinner */
        .spinner {
          width: 20px;
          height: 20px;
          border: 2px solid rgba(255, 255, 255, 0.1);
          border-top-color: var(--primary);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }

        .btn-spinner {
          border-top-color: white;
          width: 16px;
          height: 16px;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default LoginPage;
