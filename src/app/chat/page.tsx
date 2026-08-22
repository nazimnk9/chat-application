'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import ChatLayout from '@/components/chat-layout';

const ChatPage: React.FC = () => {
  const { user, loading } = useAuth();
  const router = useRouter();

  // Route protection: redirect to login if session resolves to unauthenticated
  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="chat-page-loading">
        <div className="spinner"></div>
        <span>Initializing workspace...</span>
        <style jsx>{`
          .chat-page-loading {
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

  // Prevent flash of unauthenticated content during redirect redirect
  if (!user) {
    return null;
  }

  return <ChatLayout />;
};

export default ChatPage;
