'use client'

import { useState, useEffect } from 'react'
import { ChatSidebar } from './chat-sidebar'
import { ChatWindow } from './chat-window'
import { useChat } from '@/hooks/use-chat'
import { useAuth } from '@/hooks/use-auth'
import { ChatRoom } from '@/lib/api'

export function ChatLayout() {
  const [selectedRoom, setSelectedRoom] = useState<ChatRoom | null>(null)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const { fetchRooms } = useChat()
  const { user } = useAuth()

  useEffect(() => {
    if (user) {
      fetchRooms()
    }
  }, [user, fetchRooms])

  const handleRoomSelect = (room: ChatRoom) => {
    setSelectedRoom(room)
    setIsMobileMenuOpen(false) // Close mobile menu when room is selected
  }

  return (
    <div className="flex h-screen bg-background">
      {/* Mobile menu overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed inset-y-0 left-0 z-50 w-80 transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <ChatSidebar 
          selectedRoom={selectedRoom}
          onRoomSelect={handleRoomSelect}
          onClose={() => setIsMobileMenuOpen(false)}
        />
      </div>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        <ChatWindow 
          room={selectedRoom}
          onMenuToggle={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        />
      </div>
    </div>
  )
}