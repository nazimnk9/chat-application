'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { useChat } from '@/contexts/chat-context';
import { apiService, User } from '@/services/api';

interface GroupInfoModalProps {
  onClose: () => void;
}

const GroupInfoModal: React.FC<GroupInfoModalProps> = ({ onClose }) => {
  const { user } = useAuth();
  const {
    activeConversation,
    renameGroup,
    addMembers,
    removeMember,
    promoteMember,
    leaveGroup
  } = useChat();

  const [isEditingName, setIsEditingName] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const conv = activeConversation;
  const isAdmin = conv?.admins?.includes(user?._id || '') || false;
  
  useEffect(() => {
    if (conv) {
      Promise.resolve().then(() => {
        setNewGroupName(conv.name || '');
      });
    }
  }, [conv]);

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (val.trim().length < 2) {
      setSearchResults([]);
    }
  };

  // Search users who are NOT currently in the group
  useEffect(() => {
    if (!conv || searchQuery.trim().length < 2) {
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setSearching(true);
      try {
        const results = await apiService.searchUsers(searchQuery);
        // Exclude users already in the group
        const filtered = results.filter(
          (u) => !conv.participants.some((p) => p._id === u._id)
        );
        setSearchResults(filtered);
      } catch (err) {
        console.error('Failed to search users:', err);
      } finally {
        setSearching(false);
      }
    }, 450);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, conv]);

  const handleRename = async () => {
    if (!conv) return;
    if (!newGroupName.trim() || newGroupName.trim() === conv.name || loading) {
      setIsEditingName(false);
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      await renameGroup(conv._id, newGroupName.trim());
      setIsEditingName(false);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to rename group.';
      console.error('Rename group error:', err);
      setErrorMsg(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleAddMember = async (targetUser: User) => {
    if (!conv) return;
    setLoading(true);
    setErrorMsg('');
    setSearchQuery('');
    setSearchResults([]);
    try {
      await addMembers(conv._id, [targetUser._id]);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to add member.';
      console.error('Add member error:', err);
      setErrorMsg(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleKickMember = async (targetUserId: string) => {
    if (!conv) return;
    if (!window.confirm('Are you sure you want to remove this member?')) return;
    
    setLoading(true);
    setErrorMsg('');
    try {
      await removeMember(conv._id, targetUserId);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to remove member.';
      console.error('Remove member error:', err);
      setErrorMsg(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handlePromoteAdmin = async (targetUserId: string) => {
    if (!conv) return;
    if (!window.confirm('Promote this member to admin? This cannot be undone.')) return;
    
    setLoading(true);
    setErrorMsg('');
    try {
      await promoteMember(conv._id, targetUserId);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to promote member.';
      console.error('Promote admin error:', err);
      setErrorMsg(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleLeaveGroup = async () => {
    if (!conv) return;
    if (!window.confirm('Are you sure you want to leave this group chat?')) return;
    
    setLoading(true);
    setErrorMsg('');
    try {
      await leaveGroup(conv._id);
      onClose();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to leave group.';
      console.error('Leave group error:', err);
      setErrorMsg(errorMessage);
      setLoading(false);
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

  if (!conv || conv.type !== 'group') return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content glass glow-hover" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Group Details</h2>
          <button className="close-btn" onClick={onClose} title="Close">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {errorMsg && <div className="error-banner">{errorMsg}</div>}

        {/* Group Name editing */}
        <div className="name-section">
          {isEditingName && isAdmin ? (
            <div className="edit-name-wrapper">
              <input
                type="text"
                className="input-field edit-name-input"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                disabled={loading}
                autoFocus
              />
              <button 
                className="btn-primary name-save-btn" 
                onClick={handleRename}
                disabled={loading || !newGroupName.trim()}
              >
                Save
              </button>
              <button 
                className="btn-secondary" 
                onClick={() => {
                  setNewGroupName(conv.name || '');
                  setIsEditingName(false);
                }}
                disabled={loading}
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="display-name-wrapper">
              <h3 className="group-title">{conv.name}</h3>
              {isAdmin && (
                <button 
                  className="edit-pencil-btn" 
                  onClick={() => setIsEditingName(true)}
                  title="Rename Group"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4z" />
                  </svg>
                </button>
              )}
            </div>
          )}
          <span className="members-count">{conv.participants.length} participants</span>
        </div>

        {/* Add members section (Admins only) */}
        {isAdmin && (
          <div className="add-member-section">
            <h4 className="section-title">Add New Member</h4>
            <div className="search-input-wrapper">
              <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                className="input-field member-search-input"
                placeholder="Search users to add..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                disabled={loading}
              />
            </div>
            
            {/* Search results dropdown */}
            {searchQuery.trim().length >= 2 && (
              <div className="results-dropdown scrollbar">
                {searching ? (
                  <div className="loading-dropdown">Searching users...</div>
                ) : searchResults.length > 0 ? (
                  searchResults.map((u) => (
                    <div 
                      key={u._id} 
                      className="result-row"
                      onClick={() => handleAddMember(u)}
                    >
                      <div className="avatar avatar-tiny">{getInitials(u.name)}</div>
                      <div className="result-info">
                        <div className="result-name">{u.name}</div>
                        <div className="result-phone">{u.phone}</div>
                      </div>
                      <button className="add-btn btn-primary" disabled={loading}>
                        Add
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="no-results-dropdown">No matching users found.</div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Participants list */}
        <div className="participants-section">
          <h4 className="section-title text-header">Group Members</h4>
          <div className="participants-list scrollbar">
            {conv.participants.map((p) => {
              const isMemberAdmin = conv.admins?.includes(p._id) || false;
              const isMe = p._id === user?._id;
              
              return (
                <div key={p._id} className="participant-row">
                  <div className="avatar avatar-tiny">{getInitials(p.name)}</div>
                  <div className="participant-details">
                    <span className="p-name">
                      {p.name} {isMe && '(You)'}
                    </span>
                    <span className="p-phone">{p.phone}</span>
                  </div>
                  
                  <div className="row-actions">
                    {isMemberAdmin && (
                      <span className="badge badge-admin">Admin</span>
                    )}
                    
                    {/* Action buttons (Only shown to Group Admins, targeting other members) */}
                    {isAdmin && !isMe && (
                      <div className="admin-actions-menu">
                        {!isMemberAdmin && (
                          <button 
                            className="menu-action-btn promote-btn"
                            onClick={() => handlePromoteAdmin(p._id)}
                            disabled={loading}
                            title="Promote to Admin"
                          >
                            Promote
                          </button>
                        )}
                        <button 
                          className="menu-action-btn kick-btn"
                          onClick={() => handleKickMember(p._id)}
                          disabled={loading}
                          title="Remove from group"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Actions */}
        <div className="modal-footer">
          <button 
            type="button" 
            className="leave-btn btn-secondary" 
            onClick={handleLeaveGroup}
            disabled={loading}
          >
            Leave Group
          </button>
        </div>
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

        .name-section {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.25rem;
          padding-bottom: 1.5rem;
          border-bottom: 1px solid var(--border-light);
          margin-bottom: 1.25rem;
        }

        .display-name-wrapper {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .group-title {
          font-size: 1.2rem;
          font-weight: 700;
          color: var(--text-primary);
          text-align: center;
        }

        .edit-pencil-btn {
          color: var(--text-secondary);
          transition: var(--transition-fast);
          display: flex;
          align-items: center;
        }

        .edit-pencil-btn:hover {
          color: var(--primary);
        }

        .edit-name-wrapper {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          width: 100%;
        }

        .edit-name-input {
          flex: 1;
        }

        .name-save-btn {
          padding: 0.75rem 1rem !important;
        }

        .members-count {
          font-size: 0.8rem;
          color: var(--text-secondary);
        }

        .section-title {
          font-size: 0.75rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--text-muted);
          margin-bottom: 0.5rem;
        }

        .text-header {
          margin-top: 1.25rem;
        }

        .add-member-section {
          position: relative;
          margin-bottom: 1.25rem;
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

        .member-search-input {
          padding-left: 2.25rem !important;
          font-size: 0.85rem !important;
        }

        .results-dropdown {
          position: absolute;
          top: 100%;
          left: 0;
          width: 100%;
          max-height: 150px;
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
          padding: 0.5rem 0.75rem;
          cursor: pointer;
          transition: var(--transition-fast);
        }

        .result-row:hover {
          background: rgba(255, 255, 255, 0.04);
        }

        .result-info {
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .result-name {
          font-size: 0.82rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        .result-phone {
          font-size: 0.7rem;
          color: var(--text-secondary);
        }

        .add-btn {
          padding: 0.35rem 0.75rem !important;
          font-size: 0.75rem !important;
          border-radius: 8px !important;
          box-shadow: none !important;
        }

        .loading-dropdown, .no-results-dropdown {
          padding: 0.5rem;
          font-size: 0.78rem;
          color: var(--text-secondary);
          text-align: center;
        }

        .participants-list {
          max-height: 200px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 2px;
          padding: 0.25rem;
          border: 1px solid var(--border-light);
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.01);
        }

        .participant-row {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.5rem;
          border-radius: 8px;
          transition: var(--transition-fast);
        }

        .participant-row:hover {
          background: rgba(255, 255, 255, 0.03);
        }

        .avatar-tiny {
          width: 28px;
          height: 28px;
          font-size: 0.75rem;
          border-radius: 6px;
        }

        .participant-details {
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .p-name {
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        .p-phone {
          font-size: 0.7rem;
          color: var(--text-muted);
        }

        .row-actions {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .admin-actions-menu {
          display: flex;
          gap: 0.25rem;
        }

        .menu-action-btn {
          font-size: 0.7rem;
          font-weight: 600;
          padding: 0.25rem 0.5rem;
          border-radius: 6px;
          transition: var(--transition-fast);
        }

        .promote-btn {
          background: rgba(99, 102, 241, 0.1);
          color: var(--primary);
          border: 1px solid rgba(99, 102, 241, 0.2);
        }

        .promote-btn:hover {
          background: var(--primary);
          color: white;
        }

        .kick-btn {
          background: rgba(239, 68, 68, 0.1);
          color: var(--error);
          border: 1px solid rgba(239, 68, 68, 0.2);
        }

        .kick-btn:hover {
          background: var(--error);
          color: white;
        }

        .modal-footer {
          margin-top: 1.5rem;
          display: flex;
          justify-content: flex-end;
          padding-top: 1rem;
          border-top: 1px solid var(--border-light);
        }

        .leave-btn {
          font-size: 0.85rem !important;
          color: var(--error) !important;
          border-color: rgba(239, 68, 68, 0.2) !important;
        }

        .leave-btn:hover {
          background: rgba(239, 68, 68, 0.1) !important;
        }

        .error-banner {
          background: rgba(239, 68, 68, 0.1);
          border: 1px solid rgba(239, 68, 68, 0.2);
          color: var(--error);
          padding: 0.65rem 0.75rem;
          border-radius: 8px;
          font-size: 0.8rem;
          margin-bottom: 1rem;
        }
      `}</style>
    </div>
  );
};

export default GroupInfoModal;
