'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { useChat } from '@/contexts/chat-context';
import { apiService, User, Conversation } from '@/services/api';
import GroupModal from './group-modal';

const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();
  const { 
    conversations, 
    activeConversation, 
    selectConversation, 
    startDirectChat 
  } = useChat();

  const [searchQuery, setSearchQuery] = useState('');
  const [globalSearchResults, setGlobalSearchResults] = useState<User[]>([]);
  const [searchingGlobal, setSearchingGlobal] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (val.trim().length < 2) {
      setGlobalSearchResults([]);
    }
  };

  // Debounced search for global users
  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setSearchingGlobal(true);
      try {
        const results = await apiService.searchUsers(searchQuery);
        // Filter out ourselves
        const filtered = results.filter((u) => u._id !== user?._id);
        setGlobalSearchResults(filtered);
      } catch (error) {
        console.error('Error searching users:', error);
      } finally {
        setSearchingGlobal(false);
      }
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, user]);

  // Filter local conversations matching search query
  const filteredLocalConversations = conversations.filter((c) => {
    if (c.type === 'group') {
      return c.name?.toLowerCase().includes(searchQuery.toLowerCase());
    } else {
      const otherUser = c.participant || c.participants.find((p) => p._id !== user?._id);
      return (
        otherUser?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        otherUser?.phone?.includes(searchQuery) ||
        false
      );
    }
  });

  const handleStartChat = async (targetUser: User) => {
    try {
      const chat = await startDirectChat(targetUser._id);
      selectConversation(chat);
      setSearchQuery('');
      setGlobalSearchResults([]);
    } catch (err) {
      console.error('Failed to start direct conversation:', err);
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

  const formatTime = (isoString?: string) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    const now = new Date();
    
    // Check if today
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    
    // Check if yesterday
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    }
    
    // Otherwise show date
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const getChatName = (c: Conversation) => {
    if (c.type === 'group') return c.name || 'Unnamed Group';
    const otherUser = c.participant || c.participants.find((p) => p._id !== user?._id);
    return otherUser?.name || 'Unknown User';
  };



  return (
    <div className="sidebar-container glass">
      {/* Header section */}
      <div className="sidebar-header">
        <div className="user-profile">
          <div className="avatar avatar-self">
            {user ? getInitials(user.name) : '??'}
          </div>
          <div className="user-info">
            <div className="user-name">{user?.name}</div>
            <div className="user-phone">{user?.phone}</div>
          </div>
        </div>
        
        <div className="header-actions">
          <button 
            className="action-btn" 
            title="Create Group Chat"
            onClick={() => setShowGroupModal(true)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </button>
          
          <button 
            className="action-btn logout-btn" 
            title="Log Out"
            onClick={logout}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Search area */}
      <div className="sidebar-search">
        <div className="search-wrapper">
          <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            className="search-input"
            placeholder="Search chats or find new users..."
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
          {searchQuery && (
            <button className="clear-btn" onClick={() => handleSearchChange('')}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Main lists */}
      <div className="sidebar-lists-scroll scrollbar">
        {/* Global Search Results */}
        {searchQuery.trim().length >= 2 && (
          <div className="list-section">
            <h3 className="section-title">Global User Search</h3>
            {searchingGlobal ? (
              <div className="search-loader">Searching users...</div>
            ) : globalSearchResults.length > 0 ? (
              <div className="search-results">
                {globalSearchResults.map((u) => (
                  <div 
                    key={u._id} 
                    className="search-item"
                    onClick={() => handleStartChat(u)}
                  >
                    <div className="avatar">{getInitials(u.name)}</div>
                    <div className="search-item-details">
                      <div className="item-name">{u.name}</div>
                      <div className="item-sub">{u.phone}</div>
                    </div>
                    <svg className="item-start-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  </div>
                ))}
              </div>
            ) : (
              <div className="no-results-msg">No users found with matching details.</div>
            )}
          </div>
        )}

        {/* Conversations List */}
        <div className="list-section">
          <h3 className="section-title">
            {searchQuery ? 'Matching Conversations' : 'Recent Chats'}
          </h3>
          
          {filteredLocalConversations.length > 0 ? (
            <div className="chats-list">
              {filteredLocalConversations.map((c) => {
                const isActive = activeConversation?._id === c._id;
                const isGroup = c.type === 'group';
                
                let lastMsgSender = '';
                if (c.lastMessage?.sender) {
                  lastMsgSender = c.lastMessage.sender === user?._id ? 'You: ' : '';
                }
                
                return (
                  <div
                    key={c._id}
                    className={`chat-item-row ${isActive ? 'chat-item-active' : ''}`}
                    onClick={() => selectConversation(c)}
                  >
                    <div className={`avatar ${isGroup ? 'avatar-group' : 'avatar-direct'}`}>
                      {isGroup ? (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                          <circle cx="9" cy="7" r="4" />
                          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                        </svg>
                      ) : (
                        getInitials(getChatName(c))
                      )}
                    </div>
                    
                    <div className="chat-item-info">
                      <div className="chat-item-top">
                        <span className="chat-item-title">{getChatName(c)}</span>
                        <span className="chat-item-time">{formatTime(c.lastMessage?.createdAt || c.updatedAt)}</span>
                      </div>
                      <div className="chat-item-bottom">
                        <span className="chat-item-preview">
                          {c.lastMessage?.text ? (
                            `${lastMsgSender}${c.lastMessage.text}`
                          ) : (
                            <span className="no-message-text">No messages yet</span>
                          )}
                        </span>
                        {isGroup && (
                          <span className="chat-item-type-badge">Group</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-chats-container">
              {searchQuery ? (
                <div className="no-results-msg">No conversations match your search.</div>
              ) : (
                <div className="no-chats-msg">
                  <p>No active conversations yet.</p>
                  <p className="no-chats-sub">Search for other users by name or phone above to start chatting!</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Group Modal Component */}
      {showGroupModal && (
        <GroupModal onClose={() => setShowGroupModal(false)} />
      )}

      <style jsx>{`
        .sidebar-container {
          display: flex;
          flex-direction: column;
          height: 100%;
          border-radius: 0;
          border-left: none;
          border-top: none;
          border-bottom: none;
        }

        .sidebar-header {
          padding: 1.25rem 1rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid var(--border-light);
          background: rgba(10, 14, 23, 0.4);
        }

        .user-profile {
          display: flex;
          align-items: center;
          gap: 0.75rem;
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
          box-shadow: 0 0 10px rgba(99, 102, 241, 0.2);
        }

        .avatar-group {
          background: var(--accent-gradient);
        }

        .user-info {
          display: flex;
          flex-direction: column;
        }

        .user-name {
          font-size: 0.95rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        .user-phone {
          font-size: 0.75rem;
          color: var(--text-secondary);
        }

        .header-actions {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .action-btn {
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

        .action-btn:hover {
          color: var(--text-primary);
          background: rgba(255, 255, 255, 0.08);
          border-color: var(--border-medium);
        }

        .logout-btn:hover {
          color: var(--error);
          background: rgba(239, 68, 68, 0.1);
          border-color: rgba(239, 68, 68, 0.2);
        }

        .sidebar-search {
          padding: 1rem;
          border-bottom: 1px solid var(--border-light);
        }

        .search-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }

        .search-icon {
          position: absolute;
          left: 12px;
          color: var(--text-muted);
          pointer-events: none;
        }

        .search-input {
          width: 100%;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid var(--border-light);
          border-radius: 12px;
          padding: 0.65rem 2rem 0.65rem 2.25rem;
          font-size: 0.85rem;
          color: var(--text-primary);
          transition: var(--transition-fast);
        }

        .search-input:focus {
          border-color: var(--primary);
          background: rgba(255, 255, 255, 0.05);
        }

        .clear-btn {
          position: absolute;
          right: 12px;
          color: var(--text-muted);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .clear-btn:hover {
          color: var(--text-primary);
        }

        .sidebar-lists-scroll {
          flex: 1;
          overflow-y: auto;
          padding: 1rem 0;
        }

        .list-section {
          margin-bottom: 1.5rem;
          display: flex;
          flex-direction: column;
        }

        .section-title {
          font-size: 0.75rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--text-muted);
          padding: 0 1.25rem;
          margin-bottom: 0.75rem;
        }

        .search-results {
          display: flex;
          flex-direction: column;
          gap: 2px;
          padding: 0 0.5rem;
        }

        .search-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.6rem 0.75rem;
          border-radius: 12px;
          cursor: pointer;
          transition: var(--transition-fast);
        }

        .search-item:hover {
          background: rgba(255, 255, 255, 0.04);
        }

        .search-item-details {
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .item-name {
          font-size: 0.88rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        .item-sub {
          font-size: 0.75rem;
          color: var(--text-secondary);
        }

        .item-start-icon {
          color: var(--text-muted);
          opacity: 0;
          transition: var(--transition-fast);
        }

        .search-item:hover .item-start-icon {
          opacity: 1;
          color: var(--primary);
        }

        .search-loader, .no-results-msg {
          padding: 0.75rem 1.25rem;
          font-size: 0.85rem;
          color: var(--text-secondary);
        }

        .chats-list {
          display: flex;
          flex-direction: column;
        }

        .chat-item-row {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.85rem 1.25rem;
          cursor: pointer;
          transition: var(--transition-fast);
          border-left: 3px solid transparent;
          border-bottom: 1px solid rgba(255, 255, 255, 0.01);
        }

        .chat-item-row:hover {
          background: rgba(255, 255, 255, 0.02);
        }

        .chat-item-active {
          background: rgba(99, 102, 241, 0.08) !important;
          border-left-color: var(--primary);
        }

        .chat-item-info {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
          min-width: 0; /* Important for flex text truncation */
        }

        .chat-item-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
        }

        .chat-item-title {
          font-size: 0.92rem;
          font-weight: 600;
          color: var(--text-primary);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .chat-item-time {
          font-size: 0.75rem;
          color: var(--text-muted);
          flex-shrink: 0;
        }

        .chat-item-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
        }

        .chat-item-preview {
          font-size: 0.82rem;
          color: var(--text-secondary);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          flex: 1;
        }

        .no-message-text {
          font-style: italic;
          color: var(--text-muted);
        }

        .chat-item-type-badge {
          font-size: 0.65rem;
          font-weight: 600;
          padding: 0.1rem 0.35rem;
          border-radius: 4px;
          background: rgba(6, 182, 212, 0.1);
          color: var(--accent);
          border: 1px solid rgba(6, 182, 212, 0.2);
          text-transform: uppercase;
        }

        .empty-chats-container {
          padding: 2rem 1.25rem;
          text-align: center;
        }

        .no-chats-msg {
          font-size: 0.88rem;
          color: var(--text-secondary);
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .no-chats-sub {
          font-size: 0.75rem;
          color: var(--text-muted);
        }
      `}</style>
    </div>
  );
};

export default Sidebar;
