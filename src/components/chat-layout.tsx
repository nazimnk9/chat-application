'use client';

import React from 'react';
import { useChat } from '@/contexts/chat-context';
import Sidebar from './sidebar';
import ChatPanel from './chat-panel';

const ChatLayout: React.FC = () => {
  const { activeConversation } = useChat();

  return (
    <div className="chat-container">
      {/* Sidebar section */}
      <div className={`chat-sidebar-section ${activeConversation ? 'mobile-hidden' : 'mobile-active'}`}>
        <Sidebar />
      </div>

      {/* Main chat panel section */}
      <div className={`chat-panel-section ${activeConversation ? 'mobile-active' : 'mobile-hidden'}`}>
        <ChatPanel />
      </div>

      <style jsx global>{`
        .chat-container {
          display: flex;
          width: 100vw;
          height: 100vh;
          background-color: var(--bg-darker);
          overflow: hidden;
          position: relative;
        }

        .chat-sidebar-section {
          width: var(--sidebar-width);
          height: 100%;
          border-right: 1px solid var(--border-light);
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          background-color: rgba(10, 14, 23, 0.4);
        }

        .chat-panel-section {
          flex: 1;
          height: 100%;
          display: flex;
          flex-direction: column;
          background-color: var(--bg-darker);
          position: relative;
        }

        @media (max-width: 768px) {
          .chat-sidebar-section {
            width: 100%;
          }
          
          .mobile-hidden {
            display: none !important;
          }
          
          .mobile-active {
            display: flex !important;
            width: 100% !important;
            height: 100% !important;
          }
        }
      `}</style>
    </div>
  );
};

export default ChatLayout;
