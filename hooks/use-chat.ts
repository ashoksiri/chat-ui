"use client";

import { create } from "zustand";
import { apiClient, ChatRoom, Message, User } from "@/lib/api";

interface ChatState {
  rooms: ChatRoom[];
  currentRoom: ChatRoom | null;
  messages: Message[];
  loading: boolean;
  messagesLoading: boolean;
  typingUsers: Set<number>;
  onlineUsers: Set<number>;

  // Actions
  setRooms: (rooms: ChatRoom[]) => void;
  setCurrentRoom: (room: ChatRoom | null) => void;
  setMessages: (messages: Message[]) => void;
  addMessage: (message: Message) => void;
  updateMessage: (messageId: string, updates: Partial<Message>) => void;
  removeMessage: (messageId: string) => void;
  setLoading: (loading: boolean) => void;
  setMessagesLoading: (loading: boolean) => void;
  setTypingUser: (userId: number, isTyping: boolean) => void;
  setUserOnline: (userId: number, isOnline: boolean) => void;

  // API actions
  fetchRooms: () => Promise<void>;
  fetchMessages: (roomId: string) => Promise<void>;
  createRoom: (participantId: number) => Promise<ChatRoom | null>;
  markMessagesRead: (roomId: string) => Promise<void>;
  searchUsers: (query: string) => Promise<User[]>;
}

export const useChat = create<ChatState>((set, get) => ({
  rooms: [],
  currentRoom: null,
  messages: [],
  loading: false,
  messagesLoading: false,
  typingUsers: new Set(),
  onlineUsers: new Set(),

  setRooms: (rooms) => set({ rooms }),
  setCurrentRoom: (room) => set({ currentRoom: room, messages: [] }),
  setMessages: (messages) => set({ messages }),

  addMessage: (message) =>
    set((state) => ({
      messages: [...state.messages, message],
    })),

  updateMessage: (messageId, updates) =>
    set((state) => ({
      messages: state.messages.map((msg) =>
        msg.id === messageId ? { ...msg, ...updates } : msg
      ),
    })),

  removeMessage: (messageId) =>
    set((state) => ({
      messages: state.messages.filter((msg) => msg.id !== messageId),
    })),

  setLoading: (loading) => set({ loading }),
  setMessagesLoading: (loading) => set({ messagesLoading: loading }),

  setTypingUser: (userId, isTyping) =>
    set((state) => {
      const newTypingUsers = new Set(state.typingUsers);
      if (isTyping) {
        newTypingUsers.add(userId);
      } else {
        newTypingUsers.delete(userId);
      }
      return { typingUsers: newTypingUsers };
    }),

  setUserOnline: (userId, isOnline) =>
    set((state) => {
      const newOnlineUsers = new Set(state.onlineUsers);
      if (isOnline) {
        newOnlineUsers.add(userId);
      } else {
        newOnlineUsers.delete(userId);
      }
      return { onlineUsers: newOnlineUsers };
    }),

  fetchRooms: async () => {
    set({ loading: true });
    try {
      const response = await apiClient.getChatRooms();
      if (response.success && response.data) {
        set({ rooms: response.data.results || [] });
      }
    } catch (error) {
      console.error("Error fetching rooms:", error);
    } finally {
      set({ loading: false });
    }
  },

  fetchMessages: async (roomId) => {
    set({ messagesLoading: true });
    try {
      let allMessages: Message[] = [];
      let nextUrl: string | null = null;

      // 1️⃣ first call
      const response = await apiClient.getMessages(roomId);
      if (response.success && response.data) {
        allMessages = [...(response.data.results || [])];
        nextUrl = response.data.next || null;
      }

      // 2️⃣ fetch recursively while next is available
      while (nextUrl) {
        const res = await apiClient.getMessages(roomId, nextUrl);
        // 👆 You may need to modify apiClient.getMessages to accept a URL for next page
        if (res.success && res.data) {
          allMessages = [...allMessages, ...(res.data.results || [])];
          nextUrl = res.data.next || null;
        } else {
          nextUrl = null;
        }
      }

      // 3️⃣ update state
      set({ messages: allMessages });
    } catch (error) {
      console.error("Error fetching messages:", error);
    } finally {
      set({ messagesLoading: false });
    }
  },

  createRoom: async (participantId) => {
    try {
      const response = await apiClient.createChatRoom(participantId);
      if (response.success && response.data) {
        const { room, created } = response.data;

        if (created) {
          // Add new room to the list
          set((state) => ({ rooms: [room, ...state.rooms] }));
        }

        return room;
      }
    } catch (error) {
      console.error("Error creating room:", error);
    }
    return null;
  },

  markMessagesRead: async (roomId) => {
    try {
      await apiClient.markMessagesRead(roomId);
      // Update local state to mark messages as read
      set((state) => ({
        messages: state.messages.map((msg) => ({ ...msg, is_read: true })),
      }));
    } catch (error) {
      console.error("Error marking messages as read:", error);
    }
  },

  searchUsers: async (query) => {
    try {
      const response = await apiClient.searchUsers(query);
      if (response.success && response.data) {
        return (response.data as any).results;
      }
    } catch (error) {
      console.error("Error searching users:", error);
    }
    return [];
  },
}));
