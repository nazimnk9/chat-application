import { io, Socket } from 'socket.io-client';
import { Conversation } from './api';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'https://frontend-task-chatapp.onrender.com';

type MessageNewCallback = (message: {
  id: string;
  conversation: string;
  sender: string;
  text: string;
  createdAt: number; // Socket.io sends timestamp, REST sends ISO
}) => void;

type ConversationUpdatedCallback = (conversation: Conversation) => void;

class SocketManager {
  private socket: Socket | null = null;
  private messageListeners = new Set<MessageNewCallback>();
  private conversationListeners = new Set<ConversationUpdatedCallback>();

  connect(token: string) {
    if (this.socket) {
      if (this.socket.connected && (this.socket.auth as { token?: string })?.token === token) {
        // Already connected with the same token
        return;
      }
      // Disconnect existing socket first
      this.disconnect();
    }

    this.socket = io(SOCKET_URL, {
      auth: { token },
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    this.socket.on('connect', () => {
      console.log('Socket connected, ID:', this.socket?.id);
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error.message);
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Socket disconnected. Reason:', reason);
    });

    // Server-to-client event listener registrations
    this.socket.on('message:new', (payload) => {
      this.messageListeners.forEach((callback) => callback(payload));
    });

    this.socket.on('conversation:updated', (payload) => {
      this.conversationListeners.forEach((callback) => callback(payload));
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.off('connect');
      this.socket.off('connect_error');
      this.socket.off('disconnect');
      this.socket.off('message:new');
      this.socket.off('conversation:updated');
      this.socket.disconnect();
      this.socket = null;
    }
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  // Subscribe/Unsubscribe listeners
  subscribeToMessages(callback: MessageNewCallback) {
    this.messageListeners.add(callback);
    return () => {
      this.messageListeners.delete(callback);
    };
  }

  subscribeToConversations(callback: ConversationUpdatedCallback) {
    this.conversationListeners.add(callback);
    return () => {
      this.conversationListeners.delete(callback);
    };
  }

  // Optional: Emit message:send over websocket
  emitMessageSend(conversationId: string, text: string): Promise<boolean> {
    return new Promise((resolve) => {
      if (!this.socket || !this.socket.connected) {
        resolve(false);
        return;
      }

      this.socket.emit('message:send', { conversationId, text }, (ack: { ok?: boolean }) => {
        resolve(ack?.ok || false);
      });
    });
  }
}

export const socketManager = new SocketManager();
