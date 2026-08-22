'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiService, Conversation, Message } from '@/services/api';
import { socketManager } from '@/services/socket';
import { useAuth } from './auth-context';

interface ChatContextType {
  conversations: Conversation[];
  activeConversation: Conversation | null;
  messages: Record<string, Message[]>;
  hasMoreMessages: Record<string, boolean>;
  loadingConversations: boolean;
  loadingMessages: boolean;
  drafts: Record<string, string>;
  
  selectConversation: (conversation: Conversation | null) => void;
  fetchConversations: () => Promise<void>;
  loadMoreMessages: (conversationId: string) => Promise<void>;
  sendMessage: (text: string) => Promise<void>;
  setDraft: (conversationId: string, draftText: string) => void;
  createGroup: (name: string, participantIds: string[]) => Promise<Conversation>;
  startDirectChat: (userId: string) => Promise<Conversation>;
  
  // Group actions
  renameGroup: (conversationId: string, name: string) => Promise<void>;
  addMembers: (conversationId: string, userIds: string[]) => Promise<void>;
  removeMember: (conversationId: string, userId: string) => Promise<void>;
  promoteMember: (conversationId: string, userId: string) => Promise<void>;
  leaveGroup: (conversationId: string) => Promise<void>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

interface SocketMessagePayload {
  id?: string;
  _id?: string;
  conversation: string;
  sender: string;
  text: string;
  createdAt: string | number;
}

// Helper to normalize message structure from Socket.io format to REST format
const normalizeMessage = (msg: SocketMessagePayload): Message => {
  return {
    _id: msg._id || msg.id || '',
    conversation: msg.conversation,
    sender: msg.sender,
    text: msg.text,
    createdAt: typeof msg.createdAt === 'number'
      ? new Date(msg.createdAt).toISOString()
      : msg.createdAt,
  };
};

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [hasMoreMessages, setHasMoreMessages] = useState<Record<string, boolean>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  
  const [loadingConversations, setLoadingConversations] = useState<boolean>(false);
  const [loadingMessages, setLoadingMessages] = useState<boolean>(false);

  // Fetch all conversations
  const fetchConversations = useCallback(async () => {
    if (!user) return;
    setLoadingConversations(true);
    try {
      const data = await apiService.listConversations();
      // Sort conversations by updatedAt (newest first)
      const sorted = [...data].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
      setConversations(sorted);
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
    } finally {
      setLoadingConversations(false);
    }
  }, [user]);

  // Load message history (initial page or paginated)
  const loadMessages = useCallback(async (conversationId: string, isInitial = false) => {
    if (isInitial) {
      setLoadingMessages(true);
    }
    try {
      const existing = messages[conversationId] || [];
      const cursor = isInitial || existing.length === 0 ? undefined : existing[existing.length - 1]._id;
      
      const response = await apiService.getMessageHistory(conversationId, 20, cursor);
      const fetchedNormalized = response.messages.map(normalizeMessage);

      setMessages((prev) => {
        const current = prev[conversationId] || [];
        if (isInitial) {
          return { ...prev, [conversationId]: fetchedNormalized };
        }
        
        // De-duplicate messages
        const merged = [...current];
        fetchedNormalized.forEach((newMsg) => {
          if (!merged.some((m) => m._id === newMsg._id)) {
            merged.push(newMsg);
          }
        });
        
        // Keep sorted descending (newest first for pagination cursor logic)
        merged.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return { ...prev, [conversationId]: merged };
      });

      setHasMoreMessages((prev) => ({
        ...prev,
        [conversationId]: response.hasMore,
      }));
    } catch (error) {
      console.error(`Failed to load messages for conversation ${conversationId}:`, error);
    } finally {
      if (isInitial) {
        setLoadingMessages(false);
      }
    }
  }, [messages]);

  // Paginate older history
  const loadMoreMessages = useCallback(async (conversationId: string) => {
    await loadMessages(conversationId, false);
  }, [loadMessages]);

  // Select a conversation
  const selectConversation = useCallback((conv: Conversation | null) => {
    setActiveConversation(conv);
    if (conv) {
      const conversationId = conv._id;
      // Load initial message history if not already cached
      if (!messages[conversationId]) {
        loadMessages(conversationId, true);
      }
    }
  }, [messages, loadMessages]);

  // Cache message input draft per conversation
  const setDraft = useCallback((conversationId: string, draftText: string) => {
    setDrafts((prev) => ({
      ...prev,
      [conversationId]: draftText,
    }));
  }, []);

  // Send a message
  const sendMessage = useCallback(async (text: string) => {
    if (!activeConversation) return;
    const conversationId = activeConversation._id;

    try {
      // Send message via REST
      const createdMessage = await apiService.sendMessage(conversationId, text);
      const normalized = normalizeMessage(createdMessage);

      // Instantly inject into UI state (REST Response)
      setMessages((prev) => {
        const list = prev[conversationId] || [];
        // Ensure no duplicate
        if (list.some((m) => m._id === normalized._id)) {
          return prev;
        }
        const updatedList = [normalized, ...list];
        return { ...prev, [conversationId]: updatedList };
      });

      // Clear draft for this conversation
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[conversationId];
        return next;
      });

      // Update conversations list (move this conversation to top, set lastMessage)
      setConversations((prev) => {
        return prev.map((c) => {
          if (c._id === conversationId) {
            return {
              ...c,
              lastMessage: {
                text: normalized.text,
                sender: normalized.sender,
                createdAt: normalized.createdAt,
              },
              updatedAt: normalized.createdAt,
            };
          }
          return c;
        }).sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
      });
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  }, [activeConversation]);

  // Create a group chat
  const createGroup = useCallback(async (name: string, participantIds: string[]) => {
    try {
      const newGroup = await apiService.createGroupConversation(name, participantIds);
      setConversations((prev) => [newGroup, ...prev]);
      return newGroup;
    } catch (error) {
      console.error('Failed to create group:', error);
      throw error;
    }
  }, []);

  // Start a direct chat
  const startDirectChat = useCallback(async (userId: string) => {
    try {
      const newDirect = await apiService.startDirectConversation(userId);
      setConversations((prev) => {
        // If it already exists in the sidebar, don't duplicate
        if (prev.some((c) => c._id === newDirect._id)) {
          return prev;
        }
        return [newDirect, ...prev];
      });
      return newDirect;
    } catch (error) {
      console.error('Failed to start direct conversation:', error);
      throw error;
    }
  }, []);

  // Group Admin actions wrapper
  const renameGroup = useCallback(async (conversationId: string, name: string) => {
    const updated = await apiService.renameGroup(conversationId, name);
    // Update local state
    setConversations((prev) => prev.map((c) => (c._id === conversationId ? { ...c, name: updated.name, updatedAt: updated.updatedAt } : c)));
    if (activeConversation?._id === conversationId) {
      setActiveConversation((prev) => prev ? { ...prev, name: updated.name } : null);
    }
  }, [activeConversation]);

  const addMembers = useCallback(async (conversationId: string, userIds: string[]) => {
    const updated = await apiService.addGroupParticipants(conversationId, userIds);
    setConversations((prev) => prev.map((c) => (c._id === conversationId ? { ...c, participants: updated.participants, updatedAt: updated.updatedAt } : c)));
    if (activeConversation?._id === conversationId) {
      setActiveConversation((prev) => prev ? { ...prev, participants: updated.participants } : null);
    }
  }, [activeConversation]);

  const removeMember = useCallback(async (conversationId: string, userId: string) => {
    const updated = await apiService.removeGroupParticipant(conversationId, userId);
    setConversations((prev) => prev.map((c) => (c._id === conversationId ? { ...c, participants: updated.participants, updatedAt: updated.updatedAt } : c)));
    if (activeConversation?._id === conversationId) {
      setActiveConversation((prev) => prev ? { ...prev, participants: updated.participants } : null);
    }
  }, [activeConversation]);

  const promoteMember = useCallback(async (conversationId: string, userId: string) => {
    const updated = await apiService.promoteGroupParticipant(conversationId, userId);
    setConversations((prev) => prev.map((c) => (c._id === conversationId ? { ...c, admins: updated.admins, updatedAt: updated.updatedAt } : c)));
    if (activeConversation?._id === conversationId) {
      setActiveConversation((prev) => prev ? { ...prev, admins: updated.admins } : null);
    }
  }, [activeConversation]);

  const leaveGroup = useCallback(async (conversationId: string) => {
    if (!user) return;
    await apiService.removeGroupParticipant(conversationId, user._id);
    
    // Remove group from local sidebar and deselect
    setConversations((prev) => prev.filter((c) => c._id !== conversationId));
    if (activeConversation?._id === conversationId) {
      setActiveConversation(null);
    }
  }, [activeConversation, user]);

  // Sync real-time WebSocket events with Context state
  useEffect(() => {
    if (!user) return;

    // Load initial list deferred to avoid triggering synchronous render effects
    Promise.resolve().then(() => {
      fetchConversations();
    });

    // 1. Listen for new messages
    const unsubscribeMessages = socketManager.subscribeToMessages((socketMsg) => {
      const normalized = normalizeMessage(socketMsg);
      const conversationId = normalized.conversation;

      // Append message to cached list (avoiding duplicate checks)
      setMessages((prev) => {
        const list = prev[conversationId] || [];
        if (list.some((m) => m._id === normalized._id)) {
          return prev;
        }
        return { ...prev, [conversationId]: [normalized, ...list] };
      });

      // Update conversations sidebar item & move to top
      setConversations((prev) => {
        return prev.map((c) => {
          if (c._id === conversationId) {
            return {
              ...c,
              lastMessage: {
                text: normalized.text,
                sender: normalized.sender,
                createdAt: normalized.createdAt,
              },
              updatedAt: normalized.createdAt,
            };
          }
          return c;
        }).sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
      });
    });

    // 2. Listen for conversation updates (e.g. group rename, members added, leaves)
    const unsubscribeConversations = socketManager.subscribeToConversations((updatedConv) => {
      if (!updatedConv) return;
      const conversationId = updatedConv._id;

      // Check if user is still a participant of this conversation
      const isParticipant = updatedConv.participants?.some((p) => p._id === user._id);

      if (!isParticipant && updatedConv.type === 'group') {
        // User was kicked/removed from group. Remove it.
        setConversations((prev) => prev.filter((c) => c._id !== conversationId));
        if (activeConversation?._id === conversationId) {
          setActiveConversation(null);
        }
        return;
      }

      setConversations((prev) => {
        const exists = prev.some((c) => c._id === conversationId);
        if (!exists) {
          // If a new group conversation was created, add it
          return [updatedConv, ...prev].sort(
            (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
          );
        }
        return prev.map((c) => (c._id === conversationId ? { ...c, ...updatedConv } : c)).sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
      });

      // Update details on the active screen if it is the current conversation
      if (activeConversation?._id === conversationId) {
        setActiveConversation((prev) => (prev ? { ...prev, ...updatedConv } : null));
      }
    });

    return () => {
      unsubscribeMessages();
      unsubscribeConversations();
    };
  }, [user, fetchConversations, activeConversation]);

  return (
    <ChatContext.Provider
      value={{
        conversations,
        activeConversation,
        messages,
        hasMoreMessages,
        loadingConversations,
        loadingMessages,
        drafts,
        
        selectConversation,
        fetchConversations,
        loadMoreMessages,
        sendMessage,
        setDraft,
        createGroup,
        startDirectChat,
        
        renameGroup,
        addMembers,
        removeMember,
        promoteMember,
        leaveGroup,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};
