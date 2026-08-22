'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { useChat } from '@/contexts/chat-context';
import { apiService, User } from '@/services/api';

interface GroupModalProps {
  onClose: () => void;
}

const GroupModal: React.FC<GroupModalProps> = ({ onClose }) => {
  const { user } = useAuth();
  const { createGroup, selectConversation } = useChat();

  const [groupName, setGroupName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (val.trim().length < 2) {
      setSearchResults([]);
    }
  };

  // Search users based on query
  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setSearching(true);
      try {
        const results = await apiService.searchUsers(searchQuery);
        // Exclude current user and already selected users
        const filtered = results.filter(
          (u) => u._id !== user?._id && !selectedUsers.some((su) => su._id === u._id)
        );
        setSearchResults(filtered);
      } catch (err) {
        console.error('Failed to search users:', err);
      } finally {
        setSearching(false);
      }
    }, 450);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, selectedUsers, user]);

  const toggleSelectUser = (u: User) => {
    if (selectedUsers.some((su) => su._id === u._id)) {
      // Remove
      setSelectedUsers(selectedUsers.filter((su) => su._id !== u._id));
    } else {
      // Add
      setSelectedUsers([...selectedUsers, u]);
      setSearchQuery('');
      setSearchResults([]);
    }
    setErrorMsg('');
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) {
      setErrorMsg('Group name is required.');
      return;
    }

    // A group must have at least 3 members (ourselves + at least 2 others)
    if (selectedUsers.length < 2) {
      setErrorMsg('Please select at least 2 participants (min 3 members total).');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const ids = selectedUsers.map((su) => su._id);
      const group = await createGroup(groupName.trim(), ids);
      selectConversation(group);
      onClose();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create group. Please check requirements.';
      console.error('Group creation error:', err);
      setErrorMsg(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content glass glow-hover" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Create New Group</h2>
          <button className="close-btn" onClick={onClose} title="Close">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="group-form">
          {errorMsg && <div className="error-banner">{errorMsg}</div>}

          {/* Group Name input */}
          <div className="form-group">
            <label htmlFor="groupName">Group Name</label>
            <input
              type="text"
              id="groupName"
              className="input-field"
              placeholder="e.g. Project Development Team"
              value={groupName}
              onChange={(e) => {
                setGroupName(e.target.value);
                setErrorMsg('');
              }}
              disabled={loading}
              autoComplete="off"
            />
          </div>

          {/* Selected participants tags */}
          <div className="form-group">
            <label>Participants ({selectedUsers.length} selected)</label>
            {selectedUsers.length > 0 ? (
              <div className="selected-tags">
                {selectedUsers.map((su) => (
                  <div key={su._id} className="user-tag">
                    <span className="tag-name">{su.name}</span>
                    <button 
                      type="button" 
                      className="tag-remove" 
                      onClick={() => toggleSelectUser(su)}
                      disabled={loading}
                      title="Remove participant"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="no-tags-tip">No participants added yet. Add at least 2 participants besides yourself.</div>
            )}
          </div>

          {/* Search participant */}
          <div className="form-group search-group">
            <label htmlFor="userSearch">Search Users to Add</label>
            <div className="search-input-wrapper">
              <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                id="userSearch"
                className="input-field search-input"
                placeholder="Type name or phone number..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                disabled={loading}
                autoComplete="off"
              />
            </div>

            {/* Dropdown search results */}
            {searchQuery.trim().length >= 2 && (
              <div className="results-dropdown scrollbar">
                {searching ? (
                  <div className="loading-dropdown">Searching users...</div>
                ) : searchResults.length > 0 ? (
                  searchResults.map((u) => (
                    <div 
                      key={u._id} 
                      className="result-row"
                      onClick={() => toggleSelectUser(u)}
                    >
                      <div className="avatar">{getInitials(u.name)}</div>
                      <div className="result-info">
                        <div className="result-name">{u.name}</div>
                        <div className="result-phone">{u.phone}</div>
                      </div>
                      <div className="add-badge">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <line x1="12" y1="5" x2="12" y2="19" />
                          <line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                        Add
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="no-results-dropdown">No matching users found.</div>
                )}
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="form-actions">
            <button 
              type="button" 
              className="btn-secondary" 
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn-primary" 
              disabled={loading || !groupName.trim() || selectedUsers.length < 2}
            >
              {loading ? 'Creating Group...' : 'Create Group'}
            </button>
          </div>
        </form>
      </div>

      <style jsx>{`
        .modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 1.5rem;
        }

        h2 {
          font-size: 1.3rem;
          color: var(--text-primary);
        }

        .close-btn {
          color: var(--text-secondary);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: var(--transition-fast);
        }

        .close-btn:hover {
          color: var(--text-primary);
        }

        .group-form {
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
          font-size: 0.82rem;
          font-weight: 600;
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 0.02em;
        }

        .selected-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          padding: 0.5rem;
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid var(--border-light);
          border-radius: 12px;
          min-height: 48px;
          align-items: center;
        }

        .user-tag {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          background: var(--primary-glow);
          border: 1px solid rgba(99, 102, 241, 0.3);
          border-radius: 8px;
          padding: 0.25rem 0.5rem;
        }

        .tag-name {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        .tag-remove {
          color: var(--text-secondary);
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.05);
          width: 16px;
          height: 16px;
          transition: var(--transition-fast);
        }

        .tag-remove:hover {
          color: var(--error);
          background: rgba(239, 68, 68, 0.1);
        }

        .no-tags-tip {
          font-size: 0.78rem;
          color: var(--text-muted);
          font-style: italic;
          padding: 0.25rem;
        }

        .search-group {
          position: relative;
        }

        .search-input-wrapper {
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
          padding-left: 2.25rem !important;
        }

        .results-dropdown {
          position: absolute;
          top: 100%;
          left: 0;
          width: 100%;
          max-height: 180px;
          background: #111827;
          border: 1px solid var(--border-medium);
          border-radius: 12px;
          margin-top: 4px;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.5);
          z-index: 50;
          overflow-y: auto;
        }

        .result-row {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.6rem 0.75rem;
          cursor: pointer;
          transition: var(--transition-fast);
        }

        .result-row:hover {
          background: rgba(255, 255, 255, 0.04);
        }

        .avatar {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--accent-gradient);
          color: white;
          font-size: 0.78rem;
          font-weight: 600;
          font-family: var(--font-display);
        }

        .result-info {
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .result-name {
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        .result-phone {
          font-size: 0.72rem;
          color: var(--text-secondary);
        }

        .add-badge {
          font-size: 0.72rem;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 0.25rem;
          padding: 0.25rem 0.5rem;
          border-radius: 6px;
          background: rgba(255, 255, 255, 0.05);
          color: var(--text-secondary);
        }

        .result-row:hover .add-badge {
          background: var(--primary-glow);
          color: var(--primary);
          border: 1px solid rgba(99, 102, 241, 0.2);
        }

        .loading-dropdown, .no-results-dropdown {
          padding: 0.75rem;
          font-size: 0.8rem;
          color: var(--text-secondary);
          text-align: center;
        }

        .form-actions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 0.75rem;
          margin-top: 1rem;
        }

        .error-banner {
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.2);
          color: var(--error);
          padding: 0.75rem 1rem;
          border-radius: 12px;
          font-size: 0.85rem;
          line-height: 1.4;
        }
      `}</style>
    </div>
  );
};

export default GroupModal;
