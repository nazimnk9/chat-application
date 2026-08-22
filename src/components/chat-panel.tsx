'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { useChat } from '@/contexts/chat-context';
import GroupInfoModal from './group-info-modal';

const ChatPanel: React.FC = () => {
  const { user } = useAuth();
  const {
    activeConversation,
    messages,
    hasMoreMessages,
    loadingMessages,
    drafts,
    sendMessage,
    setDraft,
    loadMoreMessages,
    selectConversation
  } = useChat();

  const [inputText, setInputText] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  const [sending, setSending] = useState(false);
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [showScrollDownBtn, setShowScrollDownBtn] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const messageEndRef = useRef<HTMLDivElement>(null);
  
  const activeConversationId = activeConversation?._id;
  const chatMessages = React.useMemo(() => {
    return activeConversationId ? (messages[activeConversationId] || []) : [];
  }, [activeConversationId, messages]);
  const hasMore = activeConversationId ? !!hasMoreMessages[activeConversationId] : false;

  // Restore draft when active conversation changes
  useEffect(() => {
    if (activeConversationId) {
      const draftText = drafts[activeConversationId] || '';
      Promise.resolve().then(() => {
        setInputText(draftText);
        setShowGroupInfo(false);
      });
    }
  }, [activeConversationId, drafts]);

  // Handle draft saving on input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputText(val);
    if (activeConversationId) {
      setDraft(activeConversationId, val);
    }
  };

  // Helper: check scroll positions
  const checkScrollPosition = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    // Show floating scroll button if user has scrolled up by more than 300px
    const isScrolledUp = container.scrollHeight - container.scrollTop - container.clientHeight > 300;
    setShowScrollDownBtn(isScrolledUp);
  }, []);

  // Helper: Scroll container to bottom
  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    messageEndRef.current?.scrollIntoView({ behavior });
  }, []);

  // Monitor scroll for infinite loading and floating scroll-down button
  const handleScroll = async (e: React.UIEvent<HTMLDivElement>) => {
    const container = e.currentTarget;
    checkScrollPosition();

    // If scrolled near top (< 50px), fetch older messages
    if (container.scrollTop < 50 && hasMore && !loadingMore && !loadingMessages && activeConversationId) {
      setLoadingMore(true);
      
      const oldScrollHeight = container.scrollHeight;
      const oldScrollTop = container.scrollTop;

      try {
        await loadMoreMessages(activeConversationId);
        
        // Retain scroll position so layout doesn't jump
        setTimeout(() => {
          if (scrollContainerRef.current) {
            const newScrollHeight = scrollContainerRef.current.scrollHeight;
            scrollContainerRef.current.scrollTop = newScrollHeight - oldScrollHeight + oldScrollTop;
          }
          setLoadingMore(false);
        }, 100);
      } catch (err) {
        console.error('Failed to paginate older history:', err);
        setLoadingMore(false);
      }
    }
  };

  // Auto scroll to bottom under specific circumstances
  useEffect(() => {
    if (chatMessages.length === 0) return;

    const container = scrollContainerRef.current;
    if (!container) return;

    // Auto-scroll logic:
    // 1. Initial page load (cached messages or first page fetch)
    // 2. User has sent a message (checked by sender id matching logged-in user)
    // 3. User is already close to the bottom (within 150px)
    const isInitialLoad = container.scrollTop === 0 && chatMessages.length <= 20;
    const lastMsg = chatMessages[0]; // first item is latest message in list
    const wasSentByMe = lastMsg?.sender === user?._id;
    const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 150;

    if (isInitialLoad || wasSentByMe || isNearBottom) {
      // Use microtask timeout to let DOM render completely
      setTimeout(() => {
        scrollToBottom(isInitialLoad ? 'auto' : 'smooth');
      }, 50);
    }
  }, [chatMessages, user, scrollToBottom]);

  // Handle message sending form submit
  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || sending || !activeConversation) return;

    setSending(true);
    try {
      await sendMessage(inputText.trim());
      setInputText('');
    } catch (error) {
      console.error('Failed to send message:', error);
      alert('Failed to send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  const formatMessageTime = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getChatName = () => {
    if (!activeConversation) return '';
    if (activeConversation.type === 'group') return activeConversation.name || 'Unnamed Group';
    const otherUser = activeConversation.participant || activeConversation.participants.find((p) => p._id !== user?._id);
    return otherUser?.name || 'Unknown User';
  };

  const getChatDetails = () => {
    if (!activeConversation) return '';
    if (activeConversation.type === 'group') {
      return `${activeConversation.participants.length} members`;
    }
    const otherUser = activeConversation.participant || activeConversation.participants.find((p) => p._id !== user?._id);
    return otherUser?.phone || '';
  };

  // Resolve participant details locally (names for group bubbles)
  const getSenderName = (senderId: string) => {
    if (senderId === user?._id) return 'You';
    const sender = activeConversation?.participants.find((p) => p._id === senderId);
    return sender?.name || 'Unknown User';
  };

  // If no conversation is selected, display empty state
  if (!activeConversation) {
    return (
      <div className="empty-panel glass">
        <div className="empty-center">
          <div className="logo-badge">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <h2>No Conversation Selected</h2>
          <p>Choose an existing conversation from the sidebar, or search for other users globally to start a new chat.</p>
        </div>
        <style jsx>{`
          .empty-panel {
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100%;
            border: none;
            padding: 2rem;
            text-align: center;
          }
          .empty-center {
            max-width: 420px;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 1.25rem;
          }
          .logo-badge {
            width: 80px;
            height: 80px;
            border-radius: 24px;
            background: var(--primary-glow);
            color: var(--primary);
            display: flex;
            align-items: center;
            justify-content: center;
            border: 1px solid rgba(99, 102, 241, 0.2);
          }
          h2 {
            font-size: 1.5rem;
            font-weight: 700;
            color: var(--text-primary);
          }
          p {
            font-size: 0.9rem;
            color: var(--text-secondary);
            line-height: 1.5;
          }
        `}</style>
      </div>
    );
  }

  // Reverse list to display chronologically (oldest at top, newest at bottom)
  const chronologicalMessages = [...chatMessages].reverse();

  return (
    <div className="chat-panel-container">
      {/* Header */}
      <div className="chat-header glass">
        <button 
          className="back-btn mobile-only" 
          onClick={() => selectConversation(null)}
          title="Back to Chats"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
        </button>

        <div 
          className={`chat-header-info ${activeConversation.type === 'group' ? 'header-clickable' : ''}`}
          onClick={() => activeConversation.type === 'group' && setShowGroupInfo(true)}
        >
          <div className="avatar">
            {activeConversation.type === 'group' ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            ) : (
              getInitials(getChatName())
            )}
          </div>
          <div className="header-text">
            <h3 className="chat-title">{getChatName()}</h3>
            <span className="chat-subtitle">{getChatDetails()}</span>
          </div>
        </div>

        {activeConversation.type === 'group' && (
          <button 
            className="info-btn"
            onClick={() => setShowGroupInfo(true)}
            title="Group Info"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          </button>
        )}
      </div>

      {/* Messages area */}
      <div 
        className="messages-viewport scrollbar" 
        ref={scrollContainerRef}
        onScroll={handleScroll}
      >
        {loadingMessages && chronologicalMessages.length === 0 ? (
          <div className="loader-center">
            <div className="spinner"></div>
            <span>Loading messages...</span>
          </div>
        ) : (
          <div className="messages-flow-padding">
            {hasMore && (
              <div className="history-paginator">
                {loadingMore ? 'Loading older messages...' : 'Scroll up to load older messages'}
              </div>
            )}

            {chronologicalMessages.length === 0 ? (
              <div className="empty-chat-state">
                <p>No messages in this chat yet.</p>
                <p className="sub">Type a message below to start the conversation!</p>
              </div>
            ) : (
              chronologicalMessages.map((msg, index) => {
                const isMe = msg.sender === user?._id;
                const isGroup = activeConversation.type === 'group';
                
                // Show sender name if it's group chat, is not me, AND is either first message or previous message was from a different sender
                const showSenderName = isGroup && !isMe && (
                  index === 0 || chronologicalMessages[index - 1].sender !== msg.sender
                );

                return (
                  <div 
                    key={msg._id} 
                    className={`message-row ${isMe ? 'msg-sent' : 'msg-received'}`}
                  >
                    {!isMe && showSenderName && (
                      <span className="sender-label">{getSenderName(msg.sender)}</span>
                    )}
                    <div className="bubble-wrapper">
                      <div className="msg-bubble">
                        <div className="msg-text">{msg.text}</div>
                        <span className="msg-time">{formatMessageTime(msg.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messageEndRef} />
          </div>
        )}
      </div>

      {/* Floating Scroll Down button */}
      {showScrollDownBtn && (
        <button 
          className="scroll-down-btn" 
          onClick={() => scrollToBottom('smooth')}
          title="Scroll to bottom"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19" />
            <polyline points="19 12 12 19 5 12" />
          </svg>
        </button>
      )}

      {/* Form Input */}
      <form className="input-form glass" onSubmit={handleSend}>
        <input
          type="text"
          className="chat-input"
          placeholder="Type your message here..."
          value={inputText}
          onChange={handleInputChange}
          disabled={sending}
        />
        <button 
          type="submit" 
          className="send-btn btn-primary"
          disabled={!inputText.trim() || sending}
        >
          {sending ? (
            <div className="spinner btn-spinner"></div>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          )}
        </button>
      </form>

      {/* Group Info Modal */}
      {showGroupInfo && activeConversation.type === 'group' && (
        <GroupInfoModal onClose={() => setShowGroupInfo(false)} />
      )}

      <style jsx>{`
        .chat-panel-container {
          display: flex;
          flex-direction: column;
          height: 100%;
          width: 100%;
          position: relative;
        }

        .chat-header {
          height: var(--header-height);
          padding: 0 1.5rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid var(--border-light);
          z-index: 10;
          border-radius: 0;
          border-left: none;
          border-right: none;
          border-top: none;
        }

        .back-btn {
          margin-right: 0.75rem;
          color: var(--text-secondary);
          display: flex;
          align-items: center;
        }

        .chat-header-info {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          min-width: 0;
        }

        .header-clickable {
          cursor: pointer;
          padding: 0.25rem 0.5rem;
          border-radius: 10px;
          transition: var(--transition-fast);
        }

        .header-clickable:hover {
          background: rgba(255, 255, 255, 0.04);
        }

        .avatar {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-display);
          font-weight: 600;
          font-size: 0.9rem;
          background: var(--primary-gradient);
          color: white;
        }

        .header-text {
          display: flex;
          flex-direction: column;
          min-width: 0;
        }

        .chat-title {
          font-size: 1rem;
          font-weight: 600;
          color: var(--text-primary);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .chat-subtitle {
          font-size: 0.78rem;
          color: var(--text-secondary);
        }

        .info-btn {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid var(--border-light);
          color: var(--text-secondary);
          transition: var(--transition-fast);
        }

        .info-btn:hover {
          color: var(--text-primary);
          background: rgba(255, 255, 255, 0.08);
          border-color: var(--border-medium);
        }

        .messages-viewport {
          flex: 1;
          overflow-y: auto;
          position: relative;
        }

        .messages-flow-padding {
          padding: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .history-paginator {
          text-align: center;
          font-size: 0.75rem;
          color: var(--text-muted);
          margin-bottom: 0.5rem;
        }

        .empty-chat-state {
          padding: 4rem 1.5rem;
          text-align: center;
          color: var(--text-secondary);
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .empty-chat-state .sub {
          font-size: 0.8rem;
          color: var(--text-muted);
        }

        .message-row {
          display: flex;
          flex-direction: column;
          max-width: 75%;
          position: relative;
        }

        .sender-label {
          font-size: 0.72rem;
          font-weight: 600;
          color: var(--accent);
          margin-bottom: 0.25rem;
          margin-left: 0.75rem;
        }

        .bubble-wrapper {
          display: flex;
        }

        .msg-bubble {
          border-radius: 16px;
          padding: 0.65rem 0.9rem;
          position: relative;
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
          font-size: 0.92rem;
          line-height: 1.45;
          word-break: break-word;
        }

        .msg-sent {
          align-self: flex-end;
        }

        .msg-sent .bubble-wrapper {
          justify-content: flex-end;
        }

        .msg-sent .msg-bubble {
          background: var(--primary-gradient);
          color: white;
          border-bottom-right-radius: 4px;
          box-shadow: 0 4px 12px rgba(99, 102, 241, 0.15);
        }

        .msg-received {
          align-self: flex-start;
        }

        .msg-received .bubble-wrapper {
          justify-content: flex-start;
        }

        .msg-received .msg-bubble {
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid var(--border-light);
          color: var(--text-primary);
          border-bottom-left-radius: 4px;
        }

        .msg-time {
          font-size: 0.68rem;
          align-self: flex-end;
          opacity: 0.6;
        }

        .msg-sent .msg-time {
          color: rgba(255, 255, 255, 0.8);
        }

        .msg-received .msg-time {
          color: var(--text-muted);
        }

        .scroll-down-btn {
          position: absolute;
          bottom: 95px;
          right: 25px;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: var(--primary);
          color: white;
          box-shadow: 0 4px 15px rgba(99, 102, 241, 0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 10;
          animation: fadeIn 0.2s;
          border: none;
        }

        .scroll-down-btn:hover {
          background: var(--primary-hover);
          transform: scale(1.05);
          transition: transform var(--transition-fast);
        }

        .input-form {
          padding: 1rem 1.5rem;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          border-top: 1px solid var(--border-light);
          border-radius: 0;
          border-bottom: none;
          border-left: none;
          border-right: none;
        }

        .chat-input {
          flex: 1;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid var(--border-light);
          border-radius: 12px;
          padding: 0.75rem 1rem;
          font-size: 0.9rem;
          color: var(--text-primary);
          transition: var(--transition-fast);
        }

        .chat-input:focus {
          border-color: var(--primary);
          background: rgba(255, 255, 255, 0.05);
        }

        .send-btn {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          padding: 0;
          flex-shrink: 0;
        }

        .loader-center {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          gap: 1rem;
          color: var(--text-secondary);
          font-size: 0.9rem;
        }

        /* Micro spinner */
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

        @media (max-width: 768px) {
          .mobile-only {
            display: flex !important;
          }
          .chat-header {
            padding: 0 1rem;
          }
          .input-form {
            padding: 0.75rem 1rem;
          }
          .message-row {
            max-width: 85%;
          }
        }

        @media (min-width: 769px) {
          .mobile-only {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};

export default ChatPanel;
