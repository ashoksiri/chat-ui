export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface User {
  id: number
  username: string
  email: string
  full_name: string
  avatar_url?: string
  is_online: boolean
  last_seen: string
}

export interface ChatRoom {
  id: string
  participants: User[]
  last_message?: Message
  unread_count: number
  other_participant?: User
  created_at: string
  updated_at: string
}

export interface Message {
  id: string
  content: string
  sender: User
  created_at: string
  updated_at: string
  is_read: boolean
  read_at?: string
  message_type: 'text' | 'file' | 'image' | 'system'
  attachments: MessageAttachment[]
}

export interface MessageAttachment {
  id: string
  original_filename: string
  file_type: string
  file_size: number
  file_url: string
  is_image: boolean
  uploaded_at: string
}

class ApiClient {
  private token: string | null = null

  constructor() {
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('chat_token')
    }
  }

  setToken(token: string) {
    this.token = token
    if (typeof window !== 'undefined') {
      localStorage.setItem('chat_token', token)
    }
  }

  clearToken() {
    this.token = null
    if (typeof window !== 'undefined') {
      localStorage.removeItem('chat_token')
    }
  }

  private async request<T = any>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url =  endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}/api${endpoint}`
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers as Record<string, string>,
    }

    if (this.token) {
      headers.Authorization = `Token ${this.token}`
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        credentials: 'include',
      })

      const data = await response.json()

      if (!response.ok) {
        return {
          success: false,
          error: data.detail || data.error || 'An error occurred',
        }
      }

      return {
        success: true,
        data,
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      }
    }
  }

  // Auth endpoints
  async login(email: string, password: string): Promise<ApiResponse<{ user: User; token: string }>> {
    return this.request('/auth/login/', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  }

  async register(userData: {
    email: string
    username: string
    password: string
    password_confirm: string
    first_name?: string
    last_name?: string
  }): Promise<ApiResponse<{ user: User; token: string }>> {
    return this.request('/auth/register/', {
      method: 'POST',
      body: JSON.stringify(userData),
    })
  }

  async logout(): Promise<ApiResponse> {
    return this.request('/auth/logout/', {
      method: 'POST',
    })
  }

  async getProfile(): Promise<ApiResponse<User>> {
    return this.request('/auth/profile/')
  }

  // Chat endpoints
  async getChatRooms(): Promise<ApiResponse<{ results: ChatRoom[] }>> {
    return this.request('/chat/rooms/')
  }

  async createChatRoom(participantId: number): Promise<ApiResponse<{ room: ChatRoom; created: boolean }>> {
    return this.request('/chat/rooms/create/', {
      method: 'POST',
      body: JSON.stringify({ participant_id: participantId }),
    })
  }

  async getChatRoom(roomId: string): Promise<ApiResponse<ChatRoom>> {
    return this.request(`/chat/rooms/${roomId}/`)
  }

  async getMessages(roomId: string, nextUrl?: string, page = 1): Promise<ApiResponse<{ results: Message[]; next?: string; previous?: string }>> {
    return this.request(nextUrl || `/chat/rooms/${roomId}/messages/?page=${page}`)
  }

  async markMessagesRead(roomId: string): Promise<ApiResponse> {
    return this.request(`/chat/rooms/${roomId}/read/`, {
      method: 'POST',
    })
  }

  async uploadFile(roomId: string, file: File[], message?: string): Promise<ApiResponse<{ message: Message; attachment: MessageAttachment }>> {
    const formData = new FormData()
    for (const f of file) {
      formData.append("file", f);
    }
    if (message) formData.append('content', message)

    const headers: HeadersInit = {}
    if (this.token) {
      headers.Authorization = `Token ${this.token}`
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/chat/rooms/${roomId}/upload/`, {
        method: 'POST',
        headers,
        body: formData,
        credentials: 'include',
      })

      const data = await response.json()

      if (!response.ok) {
        return {
          success: false,
          error: data.detail || data.error || 'Upload failed',
        }
      }

      return {
        success: true,
        data,
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed',
      }
    }
  }

  async searchUsers(query: string): Promise<ApiResponse<User[]>> {
    return this.request(`/auth/users/search/?q=${encodeURIComponent(query)}`)
  }

  async deleteMessage(messageId: string): Promise<ApiResponse> {
    return this.request(`/chat/messages/${messageId}/delete/`, {
      method: 'DELETE',
    })
  }
}

export const apiClient = new ApiClient()