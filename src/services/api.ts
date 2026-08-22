export interface User {
  _id: string;
  name: string;
  phone: string;
  createdAt?: string;
}

export interface Message {
  _id: string;
  conversation: string;
  sender: string;
  text: string;
  createdAt: string; // ISO string in REST, normalized in context
}

export interface Conversation {
  _id: string;
  type: 'direct' | 'group';
  name?: string;
  createdBy?: string;
  admins?: string[];
  participants: User[];
  lastMessage?: {
    text?: string;
    sender?: string;
    createdAt?: string;
  };
  updatedAt: string;
  participant?: User; // Dynamically added or resolved for 1-to-1 chats
}

export interface APIErrorDetails {
  path: string;
  message: string;
}

export interface APIErrorResponse {
  error: {
    message: string;
    code: string;
    details?: APIErrorDetails[];
  };
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://frontend-task-chatapp.onrender.com/api';
const ROOT_URL = API_BASE_URL.replace(/\/api$/, '');

let authToken: string | null = null;

// On client-side, restore from localStorage if available
if (typeof window !== 'undefined') {
  authToken = localStorage.getItem('chat_auth_token');
}

export const apiService = {
  getAuthToken(): string | null {
    return authToken;
  },

  setAuthToken(token: string | null) {
    authToken = token;
    if (typeof window !== 'undefined') {
      if (token) {
        localStorage.setItem('chat_auth_token', token);
      } else {
        localStorage.removeItem('chat_auth_token');
      }
    }
  },

  async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers = new Headers(options.headers);
    
    if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }
    
    if (authToken) {
      headers.set('Authorization', `Bearer ${authToken}`);
    }

    const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`;
    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      let errorData: APIErrorResponse | null = null;
      try {
        errorData = await response.json() as APIErrorResponse;
      } catch {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const errorMessage = errorData?.error?.message || `Request failed with status ${response.status}`;
      
      class APIRequestError extends Error {
        status: number;
        code?: string;
        details?: APIErrorDetails[];

        constructor(message: string, status: number, code?: string, details?: APIErrorDetails[]) {
          super(message);
          this.status = status;
          this.code = code;
          this.details = details;
          Object.setPrototypeOf(this, APIRequestError.prototype);
        }
      }

      throw new APIRequestError(
        errorMessage,
        response.status,
        errorData?.error?.code,
        errorData?.error?.details
      );
    }

    // Handled for void/empty responses
    if (response.status === 204) {
      return {} as T;
    }

    return response.json() as Promise<T>;
  },

  // Auth endpoints
  async login(phone: string, name: string): Promise<{ token: string; user: User }> {
    return this.request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phone, name }),
    });
  },

  async getCurrentUser(): Promise<User> {
    return this.request<User>('/auth/me', {
      method: 'GET',
    });
  },

  // User search
  async searchUsers(query: string): Promise<User[]> {
    const encodedQuery = encodeURIComponent(query);
    return this.request<User[]>(`/users/search?q=${encodedQuery}`, {
      method: 'GET',
    });
  },

  // Conversations
  async listConversations(): Promise<Conversation[]> {
    const res = await this.request<{ conversations: Conversation[] }>('/conversations', {
      method: 'GET',
    });
    return res.conversations || [];
  },

  async startDirectConversation(userId: string): Promise<Conversation> {
    return this.request<Conversation>('/conversations', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
  },

  // Messages
  async getMessageHistory(
    conversationId: string,
    limit = 20,
    before?: string
  ): Promise<{ messages: Message[]; hasMore: boolean }> {
    let path = `/conversations/${conversationId}/messages?limit=${limit}`;
    if (before) {
      path += `&before=${encodeURIComponent(before)}`;
    }
    return this.request<{ messages: Message[]; hasMore: boolean }>(path, {
      method: 'GET',
    });
  },

  async sendMessage(conversationId: string, text: string): Promise<Message> {
    return this.request<Message>('/messages', {
      method: 'POST',
      body: JSON.stringify({ conversationId, text }),
    });
  },

  // Groups
  async createGroupConversation(name: string, participantIds: string[]): Promise<Conversation> {
    return this.request<Conversation>('/conversations/group', {
      method: 'POST',
      body: JSON.stringify({ name, participantIds }),
    });
  },

  async addGroupParticipants(conversationId: string, userIds: string[]): Promise<Conversation> {
    return this.request<Conversation>(`/conversations/${conversationId}/participants`, {
      method: 'POST',
      body: JSON.stringify({ userIds }),
    });
  },

  async removeGroupParticipant(conversationId: string, userId: string): Promise<Conversation> {
    return this.request<Conversation>(`/conversations/${conversationId}/participants/${userId}`, {
      method: 'DELETE',
    });
  },

  async promoteGroupParticipant(conversationId: string, userId: string): Promise<Conversation> {
    return this.request<Conversation>(`/conversations/${conversationId}/admins`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
  },

  async renameGroup(conversationId: string, name: string): Promise<Conversation> {
    return this.request<Conversation>(`/conversations/${conversationId}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    });
  },

  // System Health
  async checkHealth(): Promise<{ status: string }> {
    // Health is exposed at root URL path, bypassing /api prefix
    const rootHealthUrl = `${ROOT_URL}/health`;
    return this.request<{ status: string }>(rootHealthUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
  },
};
